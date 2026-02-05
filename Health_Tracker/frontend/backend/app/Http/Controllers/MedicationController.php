<?php

namespace App\Http\Controllers;

use App\Jobs\AnalyzePrescriptionJob;
use App\Models\Medication;
use App\Models\MedicationLog;
use App\Models\MedicationAnalysis;
use App\Services\GrokService;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Auth;

class MedicationController extends Controller
{
    /**
     * Get all medications for the authenticated user.
     */
    public function index(Request $request)
    {
        $query = $request->user()->medications();

        // Filter by active status if provided
        if ($request->has('active')) {
            $query->where('active', $request->boolean('active'));
        }

        $medications = $query->orderBy('created_at', 'desc')->get();

        // Add today's pending count for each medication
        $today = Carbon::today();
        $medications->each(function ($medication) use ($today) {
            $medication->pending_today = $medication->logs()
                ->forDate($today)
                ->pending()
                ->count();
        });

        return response()->json([
            'status' => 'success',
            'data' => $medications,
        ]);
    }

    /**
     * Create a new medication.
     */
    public function store(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'name' => 'required|string|max:255',
            'dose' => 'required|string|max:255',
            'unit' => 'required|string|max:255',
            'purpose' => 'required|string',
            'notes' => 'nullable|string',
            'start_date' => 'required|date',
            'end_date' => 'nullable|date|after_or_equal:start_date',
            'times_per_day' => 'required|array|min:1',
            'times_per_day.*' => 'required|date_format:H:i',
            'notifications_enabled' => 'sometimes|boolean',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validation failed',
                'errors' => $validator->errors(),
            ], 422);
        }

        $medication = $request->user()->medications()->create($validator->validated());

        return response()->json([
            'status' => 'success',
            'message' => 'Medication created successfully',
            'data' => $medication,
        ], 201);
    }

    /**
     * Get a specific medication.
     */
    public function show(Request $request, $id)
    {
        $medication = $request->user()->medications()->findOrFail($id);

        return response()->json([
            'status' => 'success',
            'data' => $medication,
        ]);
    }

    /**
     * Update a medication.
     */
    public function update(Request $request, $id)
    {
        $medication = $request->user()->medications()->findOrFail($id);

        $validator = Validator::make($request->all(), [
            'name' => 'sometimes|required|string|max:255',
            'dose' => 'sometimes|required|string|max:255',
            'unit' => 'sometimes|required|string|max:255',
            'purpose' => 'sometimes|required|string',
            'notes' => 'nullable|string',
            'start_date' => 'sometimes|required|date',
            'end_date' => 'nullable|date|after_or_equal:start_date',
            'times_per_day' => 'sometimes|required|array|min:1',
            'times_per_day.*' => 'required|date_format:H:i',
            'active' => 'sometimes|boolean',
            'notifications_enabled' => 'sometimes|boolean',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validation failed',
                'errors' => $validator->errors(),
            ], 422);
        }

        $medication->update($validator->validated());

        return response()->json([
            'status' => 'success',
            'message' => 'Medication updated successfully',
            'data' => $medication,
        ]);
    }

    /**
     * Delete a medication.
     */
    public function destroy(Request $request, $id)
    {
        $medication = $request->user()->medications()->findOrFail($id);
        $medication->delete();

        return response()->json([
            'status' => 'success',
            'message' => 'Medication deleted successfully',
        ]);
    }

    /**
     * Get weekly schedule for a medication.
     */
    public function schedule(Request $request, $id)
    {
        $medication = $request->user()->medications()->findOrFail($id);

        // Get week_start from query parameter
        $weekStartParam = $request->input('week_start') ?? $request->query('week_start');

        $validator = Validator::make(['week_start' => $weekStartParam], [
            'week_start' => 'required|date',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validation failed',
                'errors' => $validator->errors(),
            ], 422);
        }

        // Use the medication's date range instead of full week
        $medStartDate = Carbon::parse($medication->start_date);
        $medEndDate = $medication->end_date ? Carbon::parse($medication->end_date) : Carbon::now()->addYears(1);
        
        // Get the requested week start
        $requestedStart = Carbon::parse($weekStartParam);
        
        // Start from the later of: medication start date or requested week start
        $scheduleStart = $medStartDate->gt($requestedStart) ? $medStartDate : $requestedStart;
        
        // End at the earlier of: medication end date or requested week start + 6 days
        $requestedEnd = $requestedStart->copy()->addDays(6);
        $scheduleEnd = $medEndDate->lt($requestedEnd) ? $medEndDate : $requestedEnd;

        // Generate schedule for the date range
        $schedule = [];
        $currentDate = $scheduleStart->copy();

        while ($currentDate->lte($scheduleEnd)) {
            $dateString = $currentDate->format('Y-m-d');
            $daySchedule = [
                'date' => $dateString,
                'day_name' => $currentDate->format('l'),
                'is_active' => $medication->isActiveOnDate($currentDate),
                'times' => [],
            ];

            if ($daySchedule['is_active']) {
                foreach ($medication->times_per_day as $time) {
                    // Get or create log for this date/time
                    $log = $medication->logs()
                        ->where('scheduled_date', $dateString)
                        ->where('scheduled_time', $time)
                        ->first();

                    if (!$log) {
                        // Create log entry for this scheduled time
                        $log = $medication->logs()->create([
                            'user_id' => $request->user()->id,
                            'scheduled_date' => $dateString,
                            'scheduled_time' => $time,
                            'status' => 'pending',
                        ]);
                    }

                    // Update missed status if past grace period (1 hour after) and not taken
                    // Allow marking: 1 hour early to 1 hour late (2-hour window)
                    $scheduledDateTime = Carbon::parse($dateString . ' ' . $time);
                    $gracePeriodEnd = $scheduledDateTime->copy()->addHour(); // 1 hour late allowed
                    
                    if ($log->status === 'pending' && Carbon::now()->gt($gracePeriodEnd)) {
                        $log->update(['status' => 'missed']);
                    }

                    $daySchedule['times'][] = [
                        'time' => $time,
                        'status' => $log->status,
                        'taken_at' => $log->taken_at ? $log->taken_at->toISOString() : null,
                        'log_id' => $log->id,
                    ];
                }
            }

            $schedule[] = $daySchedule;
            $currentDate->addDay();
        }

        return response()->json([
            'status' => 'success',
            'data' => [
                'medication' => $medication,
                'schedule' => $schedule,
                'schedule_start' => $scheduleStart->format('Y-m-d'),
                'schedule_end' => $scheduleEnd->format('Y-m-d'),
            ],
        ]);
    }

    /**
     * Mark a medication as taken.
     */
    public function markTaken(Request $request, $id)
    {
        $medication = $request->user()->medications()->findOrFail($id);

        $validator = Validator::make($request->all(), [
            'scheduled_date' => 'required|date',
            'scheduled_time' => 'required|date_format:H:i',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validation failed',
                'errors' => $validator->errors(),
            ], 422);
        }

        $log = $medication->logs()
            ->where('scheduled_date', $request->scheduled_date)
            ->where('scheduled_time', $request->scheduled_time)
            ->first();

        if (!$log) {
            // Create the log if it doesn't exist
            $log = $medication->logs()->create([
                'user_id' => $request->user()->id,
                'scheduled_date' => $request->scheduled_date,
                'scheduled_time' => $request->scheduled_time,
                'status' => 'taken',
                'taken_at' => Carbon::now(),
            ]);
        } else {
            // Update existing log
            $log->update([
                'status' => 'taken',
                'taken_at' => Carbon::now(),
            ]);
        }

        return response()->json([
            'status' => 'success',
            'message' => 'Medication marked as taken',
            'data' => $log,
        ]);
    }

    /**
     * Get today's medications.
     */
    public function upcoming(Request $request)
    {
        $today = Carbon::today();
        $medications = $request->user()->medications()
            ->active()
            ->forDateRange($today, $today)
            ->get();

        $upcoming = [];
        foreach ($medications as $medication) {
            foreach ($medication->times_per_day as $time) {
                $log = $medication->logs()
                    ->forDate($today)
                    ->where('scheduled_time', $time)
                    ->first();

                if (!$log) {
                    $log = $medication->logs()->create([
                        'user_id' => $request->user()->id,
                        'scheduled_date' => $today->format('Y-m-d'),
                        'scheduled_time' => $time,
                        'status' => 'pending',
                    ]);
                }

                $upcoming[] = [
                    'medication' => $medication,
                    'scheduled_time' => $time,
                    'status' => $log->status,
                    'taken_at' => $log->taken_at,
                    'log_id' => $log->id,
                ];
            }
        }

        // Sort by scheduled_time
        usort($upcoming, function ($a, $b) {
            return strcmp($a['scheduled_time'], $b['scheduled_time']);
        });

        return response()->json([
            'status' => 'success',
            'data' => $upcoming,
        ]);
    }

    /**
     * Upload and analyze prescription image
     */
    public function uploadPrescription(Request $request)
    {
        try {
            // Validate file upload
            $validator = Validator::make($request->all(), [
                'prescription' => 'required|file|mimes:jpg,jpeg,png,pdf,webp|max:10240', // 10MB max, added webp for web support
                'language' => 'nullable|string|in:en,ar', // Accept language preference
            ]);

            if ($validator->fails()) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Validation failed',
                    'errors' => $validator->errors(),
                ], 422);
            }

            // Get language preference (default to English)
            $language = $request->input('language', 'en');
            $isArabic = ($language === 'ar');
            
            Log::info('Prescription upload request', [
                'user_id' => $request->user()->id,
                'language' => $language,
                'is_arabic' => $isArabic
            ]);

            // Upload to S3
            $file = $request->file('prescription');
            $path = $file->store('prescriptions/' . $request->user()->id, 's3');
            // Get S3 URL
            $bucket = config('filesystems.disks.s3.bucket');
            $region = config('filesystems.disks.s3.region');
            $url = "https://{$bucket}.s3.{$region}.amazonaws.com/{$path}";

            Log::info('Prescription uploaded to S3: ' . $url);

            // Process synchronously (no queue - immediate analysis)
            Log::info('Processing prescription analysis synchronously', [
                'user_id' => $request->user()->id,
                'image_url' => $url,
                'language' => $language
            ]);
            
            set_time_limit(600); // 10 minutes
            
            try {
                $grokService = new \App\Services\GrokService();
                $analysis = $grokService->analyzePrescription($url, $language);
                
                if ($analysis) {
                    // Save analysis to database
                    $medicationAnalysis = \App\Models\MedicationAnalysis::create([
                        'user_id' => $request->user()->id,
                        'image_url' => $url,
                        'summary' => $analysis['summary'] ?? null,
                        'analysis' => $analysis,
                        'medications' => $analysis['medications'] ?? null,
                        'recommendations' => $analysis['recommendations'] ?? null,
                    ]);
                    
                    Log::info('Prescription analysis completed successfully', [
                        'user_id' => $request->user()->id,
                        'analysis_id' => $medicationAnalysis->id,
                        'medications_count' => count($analysis['medications'] ?? [])
                    ]);
                    
                    return response()->json([
                        'status' => 'success',
                        'message' => 'Prescription analyzed successfully',
                        'data' => [
                            'analysis' => $analysis,
                            'prescription_url' => $url,
                        ],
                    ]);
                } else {
                    throw new \Exception('Analysis returned null');
                }
            } catch (\Exception $e) {
                Log::error('Prescription analysis failed', [
                    'user_id' => $request->user()->id,
                    'error' => $e->getMessage(),
                    'trace' => $e->getTraceAsString()
                ]);
                
                return response()->json([
                    'status' => 'error',
                    'message' => 'Analysis failed: ' . $e->getMessage(),
                ], 500);
            }

        } catch (\Illuminate\Validation\ValidationException $e) {
            // Re-throw validation exceptions to preserve the error format
            throw $e;
        } catch (\Exception $e) {
            Log::error('Prescription upload failed: ' . $e->getMessage() . ' | Trace: ' . $e->getTraceAsString());
            return response()->json([
                'status' => 'error',
                'message' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Chat about medication analysis
     */
    public function chat(Request $request)
    {
        try {
            $validator = Validator::make($request->all(), [
                'question' => 'required|string',
                'analysis_context' => 'required|array',
                'language' => 'nullable|string|in:en,ar', // Accept language preference
            ]);

            if ($validator->fails()) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Validation failed',
                    'errors' => $validator->errors(),
                ], 422);
            }

            $question = $request->input('question');
            $analysisContext = $request->input('analysis_context');
            $language = $request->input('language', 'en');

            // Use Grok to answer the question with medication context
            $grokService = new GrokService();
            $answer = $grokService->answerQuestion($question, $analysisContext, $language);

            return response()->json([
                'status' => 'success',
                'data' => [
                    'answer' => $answer,
                ],
            ]);
        } catch (\Exception $e) {
            Log::error('Medication chat failed: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Get analysis history for the authenticated user
     */
    public function history(Request $request)
    {
        try {
            $analyses = MedicationAnalysis::where('user_id', $request->user()->id)
                ->orderBy('created_at', 'desc')
                ->get();

            return response()->json([
                'status' => 'success',
                'data' => $analyses,
            ]);

        } catch (\Exception $e) {
            Log::error('Failed to fetch analysis history: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to fetch history.',
            ], 500);
        }
    }

    /**
     * Get a signed URL for viewing prescription image
     */
    public function getPrescriptionSignedUrl(Request $request, $id): JsonResponse
    {
        try {
            $user = Auth::user();
            $analysis = MedicationAnalysis::where('user_id', $user->id)->findOrFail($id);

            if (!$analysis->image_url) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'No image URL found for this prescription'
                ], 404);
            }

            // Extract S3 path from the URL
            // Handle formats like:
            // - https://bucket.s3.region.amazonaws.com/prescriptions/user/file.jpg
            // - https://s3.region.amazonaws.com/bucket/prescriptions/user/file.jpg
            $parsedUrl = parse_url($analysis->image_url);
            $hostname = $parsedUrl['host'] ?? '';
            $urlPath = ltrim($parsedUrl['path'] ?? '', '/');
            
            Log::info('Parsing S3 URL for prescription', [
                'original_url' => $analysis->image_url,
                'hostname' => $hostname,
                'url_path' => $urlPath
            ]);
            
            // If hostname contains bucket name (bucket.s3.region.amazonaws.com), path is just the path part
            if (strpos($hostname, '.s3.') !== false || strpos($hostname, '.s3.amazonaws.com') !== false) {
                // Format: bucket.s3.region.amazonaws.com/prescriptions/user/file.jpg
                // Path is already correct - just the path part after domain
                $path = $urlPath;
            } else {
                // Format: s3.region.amazonaws.com/bucket/prescriptions/user/file.jpg
                // Need to remove bucket name from path
                $pathSegments = explode('/', $urlPath);
                $bucketName = config('filesystems.disks.s3.bucket');
                
                // Remove bucket name if it's the first segment
                if (count($pathSegments) > 0 && $pathSegments[0] === $bucketName) {
                    array_shift($pathSegments);
                }
                $path = implode('/', $pathSegments);
            }
            
            Log::info('Extracted S3 path for prescription', [
                'original_url' => $analysis->image_url,
                'extracted_path' => $path,
                'hostname' => $hostname
            ]);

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

            Log::info('Generated signed URL for prescription: ' . $id);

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
                'message' => 'Prescription analysis not found'
            ], 404);

        } catch (\Exception $e) {
            Log::error('Failed to generate signed URL for prescription: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to generate signed URL: ' . $e->getMessage()
            ], 500);
        }
    }
}

