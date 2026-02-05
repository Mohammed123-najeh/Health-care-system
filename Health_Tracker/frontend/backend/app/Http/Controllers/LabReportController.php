<?php

namespace App\Http\Controllers;

use App\Models\LabReport;
use App\Services\OpenAIService;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use Carbon\Carbon;

class LabReportController extends Controller
{
    private $openaiService;

    public function __construct(OpenAIService $openaiService)
    {
        $this->openaiService = $openaiService;
    }

    /**
     * Upload a lab report file to S3 and create database record
     */
    public function upload(Request $request): JsonResponse
    {
        $startTime = microtime(true);
        
        try {
            // Step 1: Validation
            $validationStart = microtime(true);
            $request->validate([
                'file' => 'required|file|mimes:pdf,jpg,jpeg,png|max:10240', // 10MB max
            ]);
            $validationTime = round((microtime(true) - $validationStart) * 1000, 2);
            Log::info("⏱️ TIMING - Validation: {$validationTime}ms");

            $user = Auth::user();
            $file = $request->file('file');
            $fileSize = round($file->getSize() / 1024 / 1024, 2); // MB
            Log::info("📁 File size: {$fileSize}MB");

            // Step 2: Generate filename
            $filename = Str::uuid() . '.' . $file->getClientOriginalExtension();
            $directory = 'lab-reports/' . $user->id;

            // Step 3: Upload to S3 using storeAs (more reliable than put with file_get_contents)
            $s3Start = microtime(true);
            try {
                // Use storeAs which handles the file stream properly
                $path = $file->storeAs($directory, $filename, 's3');
                
                if (!$path) {
                    throw new \Exception('Failed to store file on S3');
                }
            } catch (\Exception $uploadException) {
                Log::error('S3 upload exception: ' . $uploadException->getMessage());
                
                // Fallback: try using putFile instead
                try {
                    $path = Storage::disk('s3')->putFile($directory, $file);
                    if (!$path) {
                        throw new \Exception('Fallback upload also failed');
                    }
                } catch (\Exception $fallbackException) {
                    Log::error('S3 fallback upload failed: ' . $fallbackException->getMessage());
                    return response()->json([
                        'status' => 'error',
                        'message' => 'Failed to upload file to storage: ' . $uploadException->getMessage()
                    ], 500);
                }
            }
            $s3Time = round((microtime(true) - $s3Start) * 1000, 2);
            Log::info("⏱️ TIMING - S3 Upload: {$s3Time}ms ({$fileSize}MB)");

            // Step 4: Get S3 URL
            $bucket = config('filesystems.disks.s3.bucket');
            $region = config('filesystems.disks.s3.region');
            $fileUrl = "https://{$bucket}.s3.{$region}.amazonaws.com/{$path}";

            // Step 5: Create database record
            $dbStart = microtime(true);
            $labReport = LabReport::create([
                'user_id' => $user->id,
                'original_file_url' => $fileUrl,
                'file_type' => $file->getClientOriginalExtension(),
                'file_size' => $file->getSize(),
                'status' => 'pending',
            ]);
            $dbTime = round((microtime(true) - $dbStart) * 1000, 2);
            Log::info("⏱️ TIMING - Database Save: {$dbTime}ms");

            $totalTime = round((microtime(true) - $startTime) * 1000, 2);
            Log::info("⏱️ TIMING - TOTAL UPLOAD: {$totalTime}ms | Validation: {$validationTime}ms | S3: {$s3Time}ms | DB: {$dbTime}ms");

            Log::info('Lab report uploaded successfully', [
                'user_id' => $user->id,
                'report_id' => $labReport->id,
                'file_url' => $fileUrl,
                'timing' => [
                    'total' => $totalTime,
                    'validation' => $validationTime,
                    's3_upload' => $s3Time,
                    'db_save' => $dbTime,
                ]
            ]);

            return response()->json([
                'status' => 'success',
                'message' => 'File uploaded successfully',
                'data' => [
                    'id' => $labReport->id,
                    'file_url' => $fileUrl,
                    'file_type' => $labReport->file_type,
                    'file_size' => $labReport->file_size_formatted,
                    'status' => $labReport->status,
                    'created_at' => $labReport->created_at->toISOString(),
                ]
            ], 201);

        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validation failed',
                'errors' => $e->errors()
            ], 422);

        } catch (\Exception $e) {
            Log::error('Lab report upload failed: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to upload lab report: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Analyze a lab report using OpenAI (Background Job)
     */
    public function analyze(Request $request, $id): JsonResponse
    {
        try {
            $user = Auth::user();
            $labReport = LabReport::where('user_id', $user->id)->findOrFail($id);

            // Handle different statuses
            if ($labReport->status === 'analyzing') {
                return response()->json([
                    'status' => 'processing',
                    'message' => 'Report is currently being analyzed. Please wait for the analysis to complete.',
                    'data' => [
                        'id' => $labReport->id,
                        'status' => 'analyzing',
                        'message' => 'Analysis is in progress. Check back in a few moments.',
                    ]
                ], 200); // Return 200 (OK) since this is not an error, just informational
            }

            if ($labReport->status === 'completed') {
                return response()->json([
                    'status' => 'success',
                    'message' => 'Report has already been analyzed.',
                    'data' => [
                        'id' => $labReport->id,
                        'status' => 'completed',
                        'structured_analysis' => $labReport->structured_analysis,
                        'analysis_result' => $labReport->analysis_result,
                        'simplified_summary' => $labReport->simplified_summary,
                        'recommendations' => $labReport->recommendations,
                        'analyzed_at' => $labReport->analyzed_at?->toISOString(),
                    ]
                ], 200);
            }

            if ($labReport->status === 'failed') {
                // Allow re-analysis if previous attempt failed
                Log::info('Re-attempting analysis for previously failed report', [
                    'report_id' => $labReport->id,
                    'previous_error' => $labReport->error_message ?? 'Unknown error'
                ]);
                // Continue to dispatch new job below
            } else if ($labReport->status !== 'pending') {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Report is in an invalid state for analysis',
                    'data' => [
                        'current_status' => $labReport->status
                    ]
                ], 400);
            }

            // Update status to analyzing
            $labReport->update(['status' => 'analyzing']);

            // Get language preference
            $outputLanguage = $request->input('language', 'en');

            // Process synchronously (no queue - immediate analysis)
            Log::info('Processing lab report analysis synchronously', [
                'user_id' => $user->id,
                'report_id' => $labReport->id,
                'language' => $outputLanguage
            ]);
            
            set_time_limit(720); // 12 minutes
            
            try {
                $structuredAnalysis = $this->openaiService->analyzeMedicalReportWithAssistant(
                    $labReport->original_file_url,
                    $outputLanguage
                );
                
                if ($structuredAnalysis) {
                    $parsedReportDate = null;
                    if (!empty($structuredAnalysis['report_date'])) {
                        $parsedReportDate = $this->parseReportDate($structuredAnalysis['report_date']);
                    }
                    
                    $labReport->update([
                        'structured_analysis' => $structuredAnalysis,
                        'report_date' => $parsedReportDate,
                        'document_type' => $structuredAnalysis['document_type'] ?? null,
                        'patient_friendly_summary' => $structuredAnalysis['patient_friendly_summary'] ?? null,
                        'analysis_result' => $structuredAnalysis,
                        'simplified_summary' => $structuredAnalysis['patient_friendly_summary'] ?? null,
                        'recommendations' => $structuredAnalysis['next_to_discuss'] ?? null,
                        'status' => 'completed',
                        'analyzed_at' => now(),
                    ]);
                    
                    Log::info('Lab report analysis completed successfully', [
                        'user_id' => $user->id,
                        'report_id' => $labReport->id
                    ]);
                    
                    return response()->json([
                        'status' => 'success',
                        'message' => 'Analysis completed successfully',
                        'data' => [
                            'id' => $labReport->id,
                            'status' => 'completed',
                            'structured_analysis' => $labReport->structured_analysis,
                        ]
                    ]);
                } else {
                    $labReport->update(['status' => 'failed']);
                    return response()->json([
                        'status' => 'error',
                        'message' => 'Analysis failed'
                    ], 500);
                }
            } catch (\Exception $e) {
                $labReport->update([
                    'status' => 'failed',
                    'error_message' => $e->getMessage()
                ]);
                Log::error('Lab report analysis failed: ' . $e->getMessage());
                return response()->json([
                    'status' => 'error',
                    'message' => 'Analysis failed: ' . $e->getMessage()
                ], 500);
            }
        } catch (\Exception $e) {
            Log::error('Lab report analysis request failed', [
                'report_id' => $id,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);

            // Update status to failed if report exists
            try {
                $labReport = LabReport::find($id);
                if ($labReport) {
                    $labReport->update(['status' => 'failed']);
                }
            } catch (\Exception $updateException) {
                // Ignore update errors
            }

            return response()->json([
                'status' => 'error',
                'message' => 'Failed to start analysis: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Legacy synchronous analyze method (kept for backward compatibility if needed)
     * This method is now replaced by the background job approach above
     */
    private function analyzeSync(Request $request, $id): JsonResponse
    {
        // Increase execution time limit for PDF processing (can take up to 10+ minutes)
        set_time_limit(720); // 12 minutes
        
        $analyzeStartTime = microtime(true);
        
        try {
            $user = Auth::user();
            $labReport = LabReport::where('user_id', $user->id)->findOrFail($id);

            if ($labReport->status !== 'pending') {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Report is already being analyzed or has been analyzed'
                ], 400);
            }

            // Update status to analyzing
            $dbStart = microtime(true);
            $labReport->update(['status' => 'analyzing']);
            $dbTime = round((microtime(true) - $dbStart) * 1000, 2);
            Log::info("⏱️ TIMING - Update status to analyzing: {$dbTime}ms");

            // Use the new Assistant API for analysis (language: 'ar' = Arabic output for summary & simple_explanation)
            $outputLanguage = $request->input('language', 'en');
            $aiStart = microtime(true);
            Log::info("🤖 Starting OpenAI analysis...", ['output_language' => $outputLanguage]);
            $structuredAnalysis = $this->openaiService->analyzeMedicalReportWithAssistant(
                $labReport->original_file_url,
                $outputLanguage
            );
            $aiTime = round((microtime(true) - $aiStart) * 1000, 2);
            $aiSeconds = round($aiTime / 1000, 2);
            Log::info("⏱️ TIMING - OpenAI Analysis: {$aiTime}ms ({$aiSeconds} seconds)");

            if ($structuredAnalysis) {
                // Update with structured analysis results
                $updateStart = microtime(true);
                
                // Parse report_date to handle various formats (DD/MM/YYYY, MM/DD/YYYY, YYYY-MM-DD, etc.)
                $parsedReportDate = null;
                if (!empty($structuredAnalysis['report_date'])) {
                    $parsedReportDate = $this->parseReportDate($structuredAnalysis['report_date']);
                }
                
                $labReport->update([
                    'structured_analysis' => $structuredAnalysis,
                    'report_date' => $parsedReportDate,
                    'document_type' => $structuredAnalysis['document_type'],
                    'patient_friendly_summary' => $structuredAnalysis['patient_friendly_summary'],
                    'analysis_result' => $structuredAnalysis, // Keep for backward compatibility
                    'simplified_summary' => $structuredAnalysis['patient_friendly_summary'],
                    'recommendations' => $structuredAnalysis['next_to_discuss'],
                    'status' => 'completed',
                    'analyzed_at' => now(),
                ]);
                $updateTime = round((microtime(true) - $updateStart) * 1000, 2);
                Log::info("⏱️ TIMING - Database Update: {$updateTime}ms");

                $totalAnalyzeTime = round((microtime(true) - $analyzeStartTime) * 1000, 2);
                $totalSeconds = round($totalAnalyzeTime / 1000, 2);
                $totalDbTime = $dbTime + $updateTime;
                Log::info("⏱️ TIMING - TOTAL ANALYSIS: {$totalAnalyzeTime}ms ({$totalSeconds} seconds) | OpenAI: {$aiTime}ms | DB Updates: {$totalDbTime}ms");

                Log::info('Lab report analysis completed with Assistant API', [
                    'user_id' => $user->id,
                    'report_id' => $labReport->id,
                    'labs_count' => count($structuredAnalysis['extracted_labs'] ?? []),
                    'key_findings_count' => count($structuredAnalysis['key_findings'] ?? []),
                    'timing' => [
                        'total_seconds' => $totalSeconds,
                        'openai_api' => $aiTime,
                        'database' => $totalDbTime,
                    ]
                ]);

                return response()->json([
                    'status' => 'success',
                    'message' => 'Analysis completed successfully',
                    'data' => [
                        'id' => $labReport->id,
                        'status' => $labReport->status,
                        'structured_analysis' => $labReport->structured_analysis,
                        'analysis_result' => $labReport->analysis_result,
                        'simplified_summary' => $labReport->simplified_summary,
                        'recommendations' => $labReport->recommendations,
                        'analyzed_at' => $labReport->analyzed_at->toISOString(),
                    ]
                ]);
            } else {
                // Analysis failed
                $labReport->update(['status' => 'failed']);

                Log::error('Lab report analysis returned null result', [
                    'report_id' => $labReport->id,
                    'user_id' => $user->id
                ]);

                return response()->json([
                    'status' => 'error',
                    'message' => 'Failed to analyze the lab report. Please check your OpenAI API configuration or try again later.'
                ], 500);
            }

        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Lab report not found'
            ], 404);

        } catch (\GuzzleHttp\Exception\ClientException $e) {
            Log::error('OpenAI API error during analysis: ' . $e->getMessage());
            $labReport->update(['status' => 'failed']);
            
            return response()->json([
                'status' => 'error',
                'message' => 'OpenAI API error. Please check your API key configuration and try again.'
            ], 500);
            
        } catch (\Exception $e) {
            Log::error('Lab report analysis failed: ' . $e->getMessage(), [
                'trace' => $e->getTraceAsString()
            ]);
            
            // Update status to failed
            try {
                $labReport->update(['status' => 'failed']);
            } catch (\Exception $updateError) {
                // Ignore update errors
            }
            
            return response()->json([
                'status' => 'error',
                'message' => 'Analysis failed: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get all lab reports for the authenticated user
     */
    public function getUserReports(Request $request): JsonResponse
    {
        try {
            $user = Auth::user();
            $perPage = $request->get('per_page', 10);
            $status = $request->get('status');

            $query = LabReport::where('user_id', $user->id)->orderBy('created_at', 'desc');

            if ($status) {
                $query->where('status', $status);
            }

            $reports = $query->paginate($perPage);

            return response()->json([
                'status' => 'success',
                'data' => [
                    'reports' => $reports->items(),
                    'pagination' => [
                        'current_page' => $reports->currentPage(),
                        'last_page' => $reports->lastPage(),
                        'per_page' => $reports->perPage(),
                        'total' => $reports->total(),
                    ]
                ]
            ]);

        } catch (\Exception $e) {
            Log::error('Failed to fetch user reports: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to fetch reports'
            ], 500);
        }
    }

    /**
     * Get a specific lab report
     */
    public function getReport(Request $request, $id): JsonResponse
    {
        try {
            $user = Auth::user();
            $labReport = LabReport::where('user_id', $user->id)->findOrFail($id);

            return response()->json([
                'status' => 'success',
                'data' => [
                    'id' => $labReport->id,
                    'original_file_url' => $labReport->original_file_url,
                    'file_type' => $labReport->file_type,
                    'file_size' => $labReport->file_size_formatted,
                    'status' => $labReport->status,
                    'status_text' => $labReport->status_text,
                    'analysis_result' => $labReport->analysis_result,
                    'simplified_summary' => $labReport->simplified_summary,
                    'recommendations' => $labReport->recommendations,
                    'structured_analysis' => $labReport->structured_analysis,
                    'report_date' => $labReport->report_date ? Carbon::parse($labReport->report_date)->toDateString() : null,
                    'document_type' => $labReport->document_type,
                    'patient_friendly_summary' => $labReport->patient_friendly_summary,
                    'analyzed_at' => $labReport->analyzed_at?->toISOString(),
                    'created_at' => $labReport->created_at->toISOString(),
                    'updated_at' => $labReport->updated_at->toISOString(),
                ]
            ]);

        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Lab report not found'
            ], 404);

        } catch (\Exception $e) {
            Log::error('Failed to fetch lab report: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to fetch report'
            ], 500);
        }
    }

    /**
     * Delete a lab report
     */
    public function delete(Request $request, $id): JsonResponse
    {
        try {
            $user = Auth::user();
            $labReport = LabReport::where('user_id', $user->id)->findOrFail($id);

            // Delete file from S3
            $bucket = config('filesystems.disks.s3.bucket');
            $region = config('filesystems.disks.s3.region');
            $baseUrl = "https://{$bucket}.s3.{$region}.amazonaws.com/";
            $path = str_replace($baseUrl, '', $labReport->original_file_url);
            Storage::disk('s3')->delete($path);

            // Delete database record
            $labReport->delete();

            Log::info('Lab report deleted successfully', [
                'user_id' => $user->id,
                'report_id' => $id
            ]);

            return response()->json([
                'status' => 'success',
                'message' => 'Lab report deleted successfully'
            ]);

        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Lab report not found'
            ], 404);

        } catch (\Exception $e) {
            Log::error('Failed to delete lab report: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to delete report'
            ], 500);
        }
    }

    /**
     * Parse report date from various formats
     * Handles: DD/MM/YYYY, MM/DD/YYYY, YYYY-MM-DD, YYYY/MM/DD, etc.
     *
     * @param string|null $dateString
     * @return string|null Date in YYYY-MM-DD format or null if parsing fails
     */
    private function parseReportDate(?string $dateString): ?string
    {
        if (empty($dateString)) {
            return null;
        }

        try {
            // Remove any extra whitespace
            $dateString = trim($dateString);
            
            // Try different date formats
            $formats = [
                'd/m/Y',      // 14/01/2026 (DD/MM/YYYY)
                'm/d/Y',      // 01/14/2026 (MM/DD/YYYY)
                'Y-m-d',      // 2026-01-14 (ISO format)
                'Y/m/d',      // 2026/01/14
                'd-m-Y',      // 14-01-2026
                'm-d-Y',      // 01-14-2026
                'd.m.Y',      // 14.01.2026
                'Y-m-d H:i:s', // 2026-01-14 12:00:00
            ];

            foreach ($formats as $format) {
                try {
                    $date = Carbon::createFromFormat($format, $dateString);
                    if ($date) {
                        Log::info('Successfully parsed report date', [
                            'original' => $dateString,
                            'parsed' => $date->toDateString(),
                            'format_used' => $format
                        ]);
                        return $date->toDateString();
                    }
                } catch (\Exception $e) {
                    // Continue to next format
                    continue;
                }
            }

            // If all formats fail, try Carbon's flexible parser
            try {
                $date = Carbon::parse($dateString);
                Log::info('Successfully parsed report date using flexible parser', [
                    'original' => $dateString,
                    'parsed' => $date->toDateString()
                ]);
                return $date->toDateString();
            } catch (\Exception $e) {
                Log::warning('Failed to parse report date', [
                    'date_string' => $dateString,
                    'error' => $e->getMessage()
                ]);
                return null;
            }

        } catch (\Exception $e) {
            Log::error('Error parsing report date', [
                'date_string' => $dateString,
                'error' => $e->getMessage()
            ]);
            return null;
        }
    }

    /**
     * Get report statistics for dashboard
     */
    public function getStats(Request $request): JsonResponse
    {
        try {
            $user = Auth::user();

            $stats = [
                'total_reports' => LabReport::where('user_id', $user->id)->count(),
                'completed_reports' => LabReport::where('user_id', $user->id)->where('status', 'completed')->count(),
                'pending_reports' => LabReport::where('user_id', $user->id)->where('status', 'pending')->count(),
                'analyzing_reports' => LabReport::where('user_id', $user->id)->where('status', 'analyzing')->count(),
                'failed_reports' => LabReport::where('user_id', $user->id)->where('status', 'failed')->count(),
                'latest_report' => LabReport::where('user_id', $user->id)->orderBy('created_at', 'desc')->first(),
            ];

            return response()->json([
                'status' => 'success',
                'data' => $stats
            ]);

        } catch (\Exception $e) {
            Log::error('Failed to fetch report stats: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to fetch statistics'
            ], 500);
        }
    }

    /**
     * Get a signed URL for viewing the original file
     */
    public function getSignedUrl(Request $request, $id): JsonResponse
    {
        try {
            $user = Auth::user();
            $labReport = LabReport::where('user_id', $user->id)->findOrFail($id);

            // Extract S3 path from the URL
            $parsedUrl = parse_url($labReport->original_file_url);
            $path = ltrim($parsedUrl['path'], '/');

            // Get AWS credentials and region from config
            $config = [
                'region' => config('filesystems.disks.s3.region'),
                'version' => 'latest',
                'credentials' => [
                    'key' => config('filesystems.disks.s3.key'),
                    'secret' => config('filesystems.disks.s3.secret'),
                ],
            ];

            // Create S3 client
            $s3Client = new \Aws\S3\S3Client($config);
            $bucket = config('filesystems.disks.s3.bucket');

            // Create a command for getting the object
            $command = $s3Client->getCommand('GetObject', [
                'Bucket' => $bucket,
                'Key' => $path
            ]);

            // Create a pre-signed URL valid for 1 hour
            $presignedRequest = $s3Client->createPresignedRequest($command, '+1 hour');
            $signedUrl = (string) $presignedRequest->getUri();

            Log::info('Generated signed URL for report: ' . $id);

            return response()->json([
                'status' => 'success',
                'data' => [
                    'signed_url' => $signedUrl,
                    'expires_at' => now()->addHour()->toISOString()
                ]
            ]);

        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Lab report not found'
            ], 404);

        } catch (\Exception $e) {
            Log::error('Failed to generate signed URL: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to generate signed URL: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Chat about a lab report using MedGemma
     * 
     * @param Request $request
     * @param int $id Report ID
     * @return JsonResponse
     */
    public function chat(Request $request, $id): JsonResponse
    {
        try {
            $request->validate([
                'question' => 'required|string',
                'lab_context' => 'nullable|array', // Optional: specific lab value context
                'language' => 'nullable|string|in:en,ar,es,fr,de,zh,hi,pt,ru,ja', // Optional: user's preferred language
            ]);

            $user = Auth::user();
            $labReport = LabReport::where('user_id', $user->id)->findOrFail($id);
            $question = $request->input('question');
            $labContext = $request->input('lab_context');
            $language = $request->input('language', 'en'); // Default to English

            // Get report context
            $reportContext = $this->buildReportContext($labReport, $labContext);

            // Call MedGemma via Ollama
            $aiDoctorController = new \App\Http\Controllers\AiDoctorController();
            $response = $aiDoctorController->chatAboutReport($question, $reportContext, $language);

            return response()->json([
                'status' => 'success',
                'data' => [
                    'answer' => $response['answer'] ?? $response['doctor_reply'] ?? 'I apologize, but I could not generate a response.',
                    'suggested_actions' => $response['suggested_actions'] ?? [],
                ]
            ]);

        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Lab report not found'
            ], 404);
        } catch (\Exception $e) {
            Log::error('Report chat failed: ' . $e->getMessage(), [
                'report_id' => $id,
                'trace' => $e->getTraceAsString()
            ]);
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to get response. Please try again.'
            ], 500);
        }
    }

    /**
     * Build context string from lab report for MedGemma
     * 
     * @param LabReport $labReport
     * @param array|null $labContext Optional specific lab value context
     * @return string
     */
    private function buildReportContext(LabReport $labReport, ?array $labContext = null): string
    {
        $context = "LAB REPORT ANALYSIS CONTEXT:\n\n";
        
        // Report metadata
        $context .= "Report Date: " . ($labReport->report_date ?? 'Not specified') . "\n";
        $context .= "Document Type: " . ($labReport->document_type ?? 'Lab Report') . "\n\n";
        
        // Patient-friendly summary
        if ($labReport->patient_friendly_summary) {
            $context .= "SUMMARY:\n" . $labReport->patient_friendly_summary . "\n\n";
        }
        
        // If specific lab context is provided, focus on that
        if ($labContext && isset($labContext['name'])) {
            $context .= "USER IS ASKING ABOUT THIS SPECIFIC LAB VALUE:\n";
            $context .= "Name: " . ($labContext['name'] ?? $labContext['simple_name'] ?? 'Unknown') . "\n";
            $context .= "Value: " . ($labContext['value'] ?? 'N/A') . " " . ($labContext['unit'] ?? '') . "\n";
            $context .= "Reference Range: " . ($labContext['reference_range'] ?? 'N/A') . "\n";
            $context .= "Status: " . ($labContext['flag'] ?? 'unknown') . "\n";
            if (!empty($labContext['simple_explanation'])) {
                $context .= "Explanation: " . $labContext['simple_explanation'] . "\n";
            }
            $context .= "\n";
        }
        
        // Key findings
        if ($labReport->structured_analysis && isset($labReport->structured_analysis['key_findings'])) {
            $context .= "KEY FINDINGS:\n";
            foreach ($labReport->structured_analysis['key_findings'] as $finding) {
                $context .= "- " . ($finding['finding'] ?? $finding) . "\n";
            }
            $context .= "\n";
        }
        
        // Lab values summary
        if ($labReport->structured_analysis && isset($labReport->structured_analysis['extracted_labs'])) {
            $context .= "LAB VALUES:\n";
            $abnormalCount = 0;
            $normalCount = 0;
            
            foreach ($labReport->structured_analysis['extracted_labs'] as $lab) {
                $status = $lab['flag'] ?? 'unknown';
                if ($status === 'high' || $status === 'low') {
                    $abnormalCount++;
                    $context .= "- " . ($lab['simple_name'] ?? $lab['name'] ?? 'Unknown') . ": " . 
                               ($lab['value'] ?? 'N/A') . " " . ($lab['unit'] ?? '') . 
                               " (Status: " . ucfirst($status) . ")\n";
                } else {
                    $normalCount++;
                }
            }
            $context .= "\nTotal: " . count($labReport->structured_analysis['extracted_labs']) . 
                       " values (" . $normalCount . " normal, " . $abnormalCount . " abnormal)\n\n";
        }
        
        // Recommendations
        if ($labReport->recommendations) {
            $context .= "RECOMMENDATIONS:\n";
            $recommendations = is_array($labReport->recommendations) 
                ? $labReport->recommendations 
                : json_decode($labReport->recommendations, true) ?? [];
            
            foreach ($recommendations as $rec) {
                $context .= "- " . (is_string($rec) ? $rec : ($rec['recommendation'] ?? $rec)) . "\n";
            }
            $context .= "\n";
        }
        
        return $context;
    }

    /**
     * Generate overall health analysis from all user's reports using MedGemma
     * 
     * @param Request $request
     * @return JsonResponse
     */
    public function overallHealthAnalysis(Request $request): JsonResponse
    {
        try {
            set_time_limit(300); // 5 minutes for comprehensive analysis
            
            $user = Auth::user();
            $language = $request->input('language', 'en');
            
            // Get all completed reports for the user
            $reports = LabReport::where('user_id', $user->id)
                ->where('status', 'completed')
                ->whereNotNull('structured_analysis')
                ->orderBy('report_date', 'desc')
                ->orderBy('created_at', 'desc')
                ->get();

            if ($reports->isEmpty()) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'No completed reports found. Please upload and analyze at least one lab report first.',
                ], 400);
            }

            Log::info('Generating overall health analysis', [
                'user_id' => $user->id,
                'reports_count' => $reports->count(),
                'language' => $language
            ]);

            // Build comprehensive context from all reports
            $comprehensiveContext = $this->buildComprehensiveHealthContext($reports);

            // Create comprehensive prompt for MedGemma (ar or ar-XX)
            $isArabic = ($language === 'ar' || str_starts_with((string) $language, 'ar-'));
            
            if ($isArabic) {
                $systemPrompt = "أنت ميدجما (MedGemma)، مساعد طبي ذكي ومحترف. مهمتك هي تحليل جميع تقارير المختبر للمستخدم وإعطاء تقرير شامل عن صحته العامة.

مهم جداً: يجب أن تملأ جميع الحقول في JSON. لا تترك أي حقل فارغاً.

اطلب منك:
1. تحليل جميع تقارير المختبر المرفقة بعناية
2. تحديد الأنماط والاتجاهات في النتائج
3. تقديم تقييم شامل للصحة العامة (3-4 جمل على الأقل)
4. تحديد المجالات التي تحتاج إلى عناية خاصة (3-5 نقاط على الأقل)
5. تقديم توصيات صحية عملية ومفصلة (5-8 توصيات على الأقل)
6. اقتراح أطعمة يجب تجنبها بناءً على النتائج (3-5 أطعمة على الأقل)
7. اقتراح أطعمة مفيدة (5-8 أطعمة على الأقل)
8. إعطاء نصائح صحية عامة (5-8 نصائح على الأقل)
9. تحديد المخاوف الرئيسية (2-4 مخاوف)
10. ذكر الجوانب الإيجابية (2-4 نقاط)
11. اقتراح الخطوات التالية (3-5 خطوات)

أجب في شكل JSON منظم بالعربية بهذه البنية بالضبط. يجب أن تكون جميع الحقول مملوءة:
{
  \"overall_health_status\": \"تقييم شامل ومفصل للصحة العامة (3-4 جمل)\",
  \"health_score\": \"رقم من 0-100\",
  \"areas_to_care_about\": [\"نقطة 1\", \"نقطة 2\", \"نقطة 3\", \"نقطة 4\", \"نقطة 5\"],
  \"recommendations\": [\"توصية 1\", \"توصية 2\", \"توصية 3\", \"توصية 4\", \"توصية 5\", \"توصية 6\", \"توصية 7\"],
  \"foods_to_avoid\": [\"طعام 1\", \"طعام 2\", \"طعام 3\", \"طعام 4\", \"طعام 5\"],
  \"foods_to_eat\": [\"طعام 1\", \"طعام 2\", \"طعام 3\", \"طعام 4\", \"طعام 5\", \"طعام 6\", \"طعام 7\"],
  \"general_health_advice\": [\"نصيحة 1\", \"نصيحة 2\", \"نصيحة 3\", \"نصيحة 4\", \"نصيحة 5\", \"نصيحة 6\"],
  \"key_concerns\": [\"مخاوف 1\", \"مخاوف 2\", \"مخاوف 3\"],
  \"positive_aspects\": [\"نقطة 1\", \"نقطة 2\", \"نقطة 3\"],
  \"next_steps\": [\"خطوة 1\", \"خطوة 2\", \"خطوة 3\", \"خطوة 4\"]
}

تأكد من ملء جميع الحقول. لا تترك أي حقل فارغاً.";
                
                $userMessage = $comprehensiveContext . "\n\nيرجى تحليل جميع هذه التقارير بعناية وإعطاء تقرير صحي شامل بالعربية. تأكد من ملء جميع الحقول في JSON.";
            } else {
                $systemPrompt = "You are MedGemma, a smart and professional medical assistant. Your task is to analyze all of the user's lab reports and provide a comprehensive overall health report.

CRITICAL: You MUST fill ALL fields in the JSON. Do NOT leave any field empty.

Please:
1. Carefully analyze all attached lab reports
2. Identify patterns and trends in the results
3. Provide a comprehensive overall health assessment (at least 3-4 sentences)
4. Identify areas that need special attention (at least 3-5 points)
5. Provide practical and detailed health recommendations (at least 5-8 recommendations)
6. Suggest foods to avoid based on the results (at least 3-5 foods)
7. Suggest beneficial foods (at least 5-8 foods)
8. Give general health advice (at least 5-8 tips)
9. Identify key concerns (2-4 concerns)
10. Mention positive aspects (2-4 points)
11. Suggest next steps (3-5 steps)

Respond in structured JSON format in English with this EXACT structure. ALL fields must be filled:
{
  \"overall_health_status\": \"Comprehensive and detailed health assessment (3-4 sentences)\",
  \"health_score\": \"Number from 0-100\",
  \"areas_to_care_about\": [\"Point 1\", \"Point 2\", \"Point 3\", \"Point 4\", \"Point 5\"],
  \"recommendations\": [\"Recommendation 1\", \"Recommendation 2\", \"Recommendation 3\", \"Recommendation 4\", \"Recommendation 5\", \"Recommendation 6\", \"Recommendation 7\"],
  \"foods_to_avoid\": [\"Food 1\", \"Food 2\", \"Food 3\", \"Food 4\", \"Food 5\"],
  \"foods_to_eat\": [\"Food 1\", \"Food 2\", \"Food 3\", \"Food 4\", \"Food 5\", \"Food 6\", \"Food 7\"],
  \"general_health_advice\": [\"Advice 1\", \"Advice 2\", \"Advice 3\", \"Advice 4\", \"Advice 5\", \"Advice 6\"],
  \"key_concerns\": [\"Concern 1\", \"Concern 2\", \"Concern 3\"],
  \"positive_aspects\": [\"Point 1\", \"Point 2\", \"Point 3\"],
  \"next_steps\": [\"Step 1\", \"Step 2\", \"Step 3\", \"Step 4\"]
}

Make sure to fill ALL fields. Do NOT leave any field empty.";
                
                $userMessage = $comprehensiveContext . "\n\nPlease carefully analyze all these reports and provide a comprehensive health report in English. Make sure to fill ALL fields in the JSON.";
            }

            // Call MedGemma directly via Ollama with custom messages
            // We need to call Ollama directly to use our custom system prompt
            $ollamaUrl = env('OLLAMA_API_URL', 'http://127.0.0.1:11434/api/chat');
            $textModel = env('OLLAMA_TEXT_MODEL', 'hf.co/unsloth/medgemma-4b-it-GGUF:Q4_K_M');
            
            $messages = [
                [
                    'role' => 'system',
                    'content' => $systemPrompt
                ],
                [
                    'role' => 'user',
                    'content' => $userMessage
                ]
            ];

            Log::info('Calling Ollama for overall health analysis', [
                'model' => $textModel,
                'url' => $ollamaUrl,
                'context_length' => strlen($comprehensiveContext)
            ]);

            // Call Ollama API directly
            $response = \Illuminate\Support\Facades\Http::timeout(300)
                ->post($ollamaUrl, [
                    'model' => $textModel,
                    'messages' => $messages,
                    'stream' => false,
                    'options' => [
                        'temperature' => 0.7,
                        'top_p' => 0.9,
                        'num_predict' => 4096, // Increased for comprehensive analysis
                    ]
                ]);

            if (!$response->successful()) {
                throw new \Exception('Ollama API request failed: ' . $response->body());
            }

            $responseData = $response->json();
            $rawResponse = $responseData['message']['content'] ?? '';
            
            if (empty($rawResponse)) {
                throw new \Exception('Empty response from Ollama');
            }

            // Try to parse JSON from response
            $analysisData = $this->parseHealthAnalysisResponse($rawResponse, $isArabic);

            Log::info('Overall health analysis completed', [
                'user_id' => $user->id,
                'reports_count' => $reports->count()
            ]);

            return response()->json([
                'status' => 'success',
                'message' => 'Overall health analysis completed successfully',
                'data' => [
                    'analysis' => $analysisData,
                    'reports_analyzed' => $reports->count(),
                    'analysis_date' => now()->toISOString(),
                    'raw_response' => $rawResponse, // Include for debugging
                ]
            ]);

        } catch (\Exception $e) {
            Log::error('Overall health analysis failed: ' . $e->getMessage(), [
                'trace' => $e->getTraceAsString()
            ]);
            
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to generate health analysis: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Build comprehensive health context from all reports
     * 
     * @param \Illuminate\Database\Eloquent\Collection $reports
     * @return string
     */
    private function buildComprehensiveHealthContext($reports): string
    {
        $context = "COMPREHENSIVE HEALTH ANALYSIS - ALL LAB REPORTS\n";
        $context .= "=" . str_repeat("=", 60) . "\n\n";
        $context .= "Total Reports: " . $reports->count() . "\n";
        $context .= "Analysis Date: " . now()->toDateString() . "\n\n";

        $reportIndex = 1;
        foreach ($reports as $report) {
            $context .= "--- REPORT #{$reportIndex} ---\n";
            $context .= "Date: " . ($report->report_date ? $report->report_date->format('Y-m-d') : 'Not specified') . "\n";
            $context .= "Type: " . ($report->document_type ?? 'Lab Report') . "\n\n";

            // Key findings
            if ($report->structured_analysis && isset($report->structured_analysis['key_findings'])) {
                $context .= "KEY FINDINGS:\n";
                foreach ($report->structured_analysis['key_findings'] as $finding) {
                    $context .= "- " . (is_string($finding) ? $finding : ($finding['finding'] ?? json_encode($finding))) . "\n";
                }
                $context .= "\n";
            }

            // All lab values (not just abnormal ones for comprehensive view)
            if ($report->structured_analysis && isset($report->structured_analysis['extracted_labs'])) {
                $context .= "LAB VALUES:\n";
                foreach ($report->structured_analysis['extracted_labs'] as $lab) {
                    $name = $lab['simple_name'] ?? $lab['name'] ?? 'Unknown';
                    $value = $lab['value'] ?? 'N/A';
                    $unit = $lab['unit'] ?? '';
                    $flag = $lab['flag'] ?? 'normal';
                    $reference = $lab['reference_range'] ?? 'N/A';
                    
                    $context .= "- {$name}: {$value} {$unit} (Reference: {$reference}, Status: {$flag})\n";
                }
                $context .= "\n";
            }

            // Recommendations from this report
            if ($report->structured_analysis && isset($report->structured_analysis['recommendations'])) {
                $recommendations = $report->structured_analysis['recommendations'];
                if (is_array($recommendations) && !empty($recommendations)) {
                    $context .= "RECOMMENDATIONS:\n";
                    foreach ($recommendations as $rec) {
                        $context .= "- " . (is_string($rec) ? $rec : ($rec['recommendation'] ?? json_encode($rec))) . "\n";
                    }
                    $context .= "\n";
                }
            }

            // Patient-friendly summary
            if ($report->patient_friendly_summary) {
                $context .= "SUMMARY: " . $report->patient_friendly_summary . "\n\n";
            }

            $context .= "\n";
            $reportIndex++;
        }

        $context .= "\n" . str_repeat("=", 70) . "\n";
        $context .= "END OF REPORTS DATA\n";
        $context .= str_repeat("=", 70) . "\n\n";
        $context .= "Based on all the above reports, please provide a comprehensive overall health analysis.";

        return $context;
    }

    /**
     * Parse health analysis response from MedGemma
     * Attempts to extract JSON from the response and ensure all fields are populated
     * 
     * @param string $response
     * @param bool $isArabic
     * @return array
     */
    private function parseHealthAnalysisResponse(string $response, bool $isArabic = false): array
    {
        $defaultData = [
            'overall_health_status' => '',
            'health_score' => null,
            'areas_to_care_about' => [],
            'recommendations' => [],
            'foods_to_avoid' => [],
            'foods_to_eat' => [],
            'general_health_advice' => [],
            'key_concerns' => [],
            'positive_aspects' => [],
            'next_steps' => [],
        ];

        // Try to extract JSON from response
        $jsonStart = strpos($response, '{');
        $jsonEnd = strrpos($response, '}');

        if ($jsonStart !== false && $jsonEnd !== false) {
            $jsonString = substr($response, $jsonStart, $jsonEnd - $jsonStart + 1);
            
            // Try to clean up common JSON issues
            $jsonString = preg_replace('/,\s*}/', '}', $jsonString); // Remove trailing commas
            $jsonString = preg_replace('/,\s*]/', ']', $jsonString); // Remove trailing commas in arrays
            
            $parsed = json_decode($jsonString, true);

            if ($parsed && json_last_error() === JSON_ERROR_NONE) {
                // Merge with defaults to ensure all fields exist
                $result = array_merge($defaultData, $parsed);
                
                // Ensure arrays are actually arrays
                foreach (['areas_to_care_about', 'recommendations', 'foods_to_avoid', 'foods_to_eat', 
                         'general_health_advice', 'key_concerns', 'positive_aspects', 'next_steps'] as $field) {
                    if (!is_array($result[$field])) {
                        // Try to convert string to array
                        if (is_string($result[$field]) && !empty($result[$field])) {
                            $result[$field] = [$result[$field]];
                        } else {
                            $result[$field] = [];
                        }
                    }
                }
                
                // If overall_health_status is empty but we have raw response, use it
                if (empty($result['overall_health_status']) && !empty($response)) {
                    // Extract first meaningful sentence from response
                    $lines = explode("\n", $response);
                    foreach ($lines as $line) {
                        $line = trim($line);
                        if (!empty($line) && !preg_match('/^[{\[]/', $line)) {
                            $result['overall_health_status'] = substr($line, 0, 200);
                            break;
                        }
                    }
                }
                
                // Generate fallback recommendations if empty
                if (empty($result['recommendations'])) {
                    $result['recommendations'] = [
                        'Continue regular health monitoring',
                        'Follow up with your healthcare provider',
                        'Maintain a balanced diet',
                    ];
                }
                
                // Generate fallback health advice if empty
                if (empty($result['general_health_advice'])) {
                    $result['general_health_advice'] = [
                        'Stay hydrated and drink plenty of water',
                        'Get regular exercise',
                        'Maintain a healthy sleep schedule',
                        'Manage stress levels',
                        'Schedule regular check-ups with your doctor',
                    ];
                }
                
                $result['raw_response'] = $response;
                return $result;
            }
        }

        // If JSON parsing failed, try to extract meaningful information from text
        $fallback = $defaultData;
        $fallback['overall_health_status'] = $response;
        $fallback['raw_response'] = $response;
        
        // Try to extract lists from text response
        $lines = explode("\n", $response);
        $currentSection = null;
        
        foreach ($lines as $line) {
            $line = trim($line);
            if (empty($line)) continue;
            
            // Detect sections
            if (stripos($line, 'recommendation') !== false || stripos($line, 'توصية') !== false) {
                $currentSection = 'recommendations';
            } elseif (stripos($line, 'food') !== false || stripos($line, 'طعام') !== false) {
                if (stripos($line, 'avoid') !== false || stripos($line, 'تجنب') !== false) {
                    $currentSection = 'foods_to_avoid';
                } else {
                    $currentSection = 'foods_to_eat';
                }
            } elseif (stripos($line, 'advice') !== false || stripos($line, 'نصيحة') !== false) {
                $currentSection = 'general_health_advice';
            }
            
            // Extract bullet points
            if (preg_match('/^[-•*]\s*(.+)$/', $line, $matches) || preg_match('/^\d+\.\s*(.+)$/', $line, $matches)) {
                $item = trim($matches[1]);
                if (!empty($item) && $currentSection && isset($fallback[$currentSection])) {
                    $fallback[$currentSection][] = $item;
                }
            }
        }
        
        return $fallback;
    }
}
