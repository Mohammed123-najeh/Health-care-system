<?php

namespace App\Http\Controllers;

use App\Models\DoctorVisit;
use App\Services\OpenAIService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\Http;

class DoctorVisitController extends Controller
{
    /**
     * Upload audio file and save doctor visit record
     */
    public function uploadAudio(Request $request)
    {
        try {
            $validator = Validator::make($request->all(), [
                'audio' => 'required|file|mimes:mp3,wav,m4a,ogg,mp4,audio/mpeg,audio/m4a,audio/wav,audio/ogg|max:25600', // 25MB max
                'visit_date' => 'nullable|date',
                'doctor_name' => 'nullable|string|max:255',
                'clinic_name' => 'nullable|string|max:255',
            ]);

            if ($validator->fails()) {
                Log::error('Doctor visit audio validation failed', [
                    'errors' => $validator->errors()->toArray(),
                    'file_info' => $request->hasFile('audio') ? [
                        'name' => $request->file('audio')->getClientOriginalName(),
                        'mime' => $request->file('audio')->getMimeType(),
                        'size' => $request->file('audio')->getSize(),
                    ] : 'No file uploaded',
                ]);
                
                return response()->json([
                    'status' => 'error',
                    'message' => 'Validation failed',
                    'errors' => $validator->errors(),
                ], 422);
            }

            // Upload audio to S3
            $file = $request->file('audio');
            $path = $file->store('doctor-visits/' . $request->user()->id, 's3');
            $url = Storage::disk('s3')->url($path);

            // Create doctor visit record
            $visit = DoctorVisit::create([
                'user_id' => $request->user()->id,
                'audio_url' => $url,
                'status' => 'recording',
                'visit_date' => $request->input('visit_date') ?: now()->toDateString(),
                'doctor_name' => $request->input('doctor_name'),
                'clinic_name' => $request->input('clinic_name'),
                'recorded_at' => now(),
            ]);

            return response()->json([
                'status' => 'success',
                'message' => 'Audio uploaded successfully',
                'data' => [
                    'visit_id' => $visit->id,
                    'audio_url' => $url,
                ],
            ]);

        } catch (\Exception $e) {
            Log::error('Doctor visit audio upload failed: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to upload audio: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Transcribe audio using OpenAI gpt-4o-transcribe-diarize
     */
    public function transcribeAudio(Request $request, $visitId)
    {
        try {
            $visit = DoctorVisit::where('user_id', $request->user()->id)
                ->where('id', $visitId)
                ->firstOrFail();

            if (!$visit->audio_url) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'No audio file found for this visit',
                ], 404);
            }

            // Update status
            $visit->update(['status' => 'transcribing']);

            // Transcribe using OpenAI
            $openAIService = new OpenAIService();
            $transcriptionResult = $openAIService->transcribeWithDiarization($visit->audio_url);

            // Save transcription
            $visit->update([
                'transcript' => $transcriptionResult['transcript'],
                'transcript_with_diarization' => [
                    'segments' => $transcriptionResult['diarized_segments'],
                    'words' => $transcriptionResult['words'],
                    'language' => $transcriptionResult['language'],
                    'duration' => $transcriptionResult['duration'],
                ],
                'status' => 'transcribed',
                'transcribed_at' => now(),
            ]);

            return response()->json([
                'status' => 'success',
                'message' => 'Audio transcribed successfully',
                'data' => [
                    'transcript' => $transcriptionResult['transcript'],
                    'diarized_segments' => $transcriptionResult['diarized_segments'],
                ],
            ]);

        } catch (\Exception $e) {
            Log::error('Transcription failed: ' . $e->getMessage());
            
            $visit = DoctorVisit::find($visitId);
            if ($visit) {
                $visit->update(['status' => 'recording']); // Revert status
            }

            return response()->json([
                'status' => 'error',
                'message' => 'Transcription failed: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Analyze transcript using MedGemma
     */
    public function analyzeTranscript(Request $request, $visitId)
    {
        try {
            $visit = DoctorVisit::where('user_id', $request->user()->id)
                ->where('id', $visitId)
                ->firstOrFail();

            if (!$visit->transcript) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'No transcript found. Please transcribe the audio first.',
                ], 400);
            }

            // Get language preference (e.g. from app settings: ar, ar-SA -> Arabic response)
            $language = $request->input('language', 'en');
            $isArabic = ($language === 'ar' || (is_string($language) && str_starts_with($language, 'ar-')));

            // Update status
            $visit->update(['status' => 'analyzing']);

            // Build prompt for MedGemma
            $transcript = $visit->transcript;
            
            if ($isArabic) {
                $systemPrompt = "أنت ميدجما (MedGemma)، مساعد طبي ذكي ومحترف. مهمتك هي تحليل محادثة زيارة طبية بين المريض والطبيب وإنشاء تقرير شامل يوضح:\n\n1. ملخص بسيط للزيارة بكلمات يفهمها المريض غير الطبي\n2. التشخيص الذي ذكره الطبيب\n3. خطة العلاج والوصفات الطبية\n4. أي أدوية تم ذكرها (مع التفاصيل)\n5. النقاط المهمة التي يجب على المريض تذكرها\n\nأجب في صيغة JSON فقط بهذه البنية. يجب أن تكون جميع القيم (summary, diagnosis, treatment, أسماء الأدوية، الجرعات، النقاط المهمة، إلخ) باللغة العربية فقط:\n{\n  \"summary\": \"ملخص بسيط للزيارة\",\n  \"diagnosis\": \"التشخيص\",\n  \"treatment\": \"خطة العلاج\",\n  \"medications_mentioned\": [\n    {\"name\": \"اسم الدواء\", \"dosage\": \"الجرعة\", \"frequency\": \"العدد\", \"duration\": \"المدة\", \"purpose\": \"الغرض\"}\n  ],\n  \"important_points\": [\"النقطة الأولى\", \"النقطة الثانية\"]\n}";
                
                $userPrompt = "يرجى تحليل المحادثة التالية بين المريض والطبيب:\n\n" . $transcript;
            } else {
                $systemPrompt = "You are MedGemma, a smart and professional medical assistant. Your task is to analyze a doctor-patient visit conversation and create a comprehensive report showing:\n\n1. A simple summary of the visit in non-medical terms the patient can understand\n2. The diagnosis mentioned by the doctor\n3. The treatment plan and prescriptions\n4. Any medications mentioned (with details)\n5. Important points the patient should remember\n\nRespond in JSON format only with this structure:\n{\n  \"summary\": \"Simple summary of visit\",\n  \"diagnosis\": \"Diagnosis\",\n  \"treatment\": \"Treatment plan\",\n  \"medications_mentioned\": [\n    {\"name\": \"Medication name\", \"dosage\": \"Dosage\", \"frequency\": \"Frequency\", \"duration\": \"Duration\", \"purpose\": \"Purpose\"}\n  ],\n  \"important_points\": [\"Point 1\", \"Point 2\"]\n}";
                
                $userPrompt = "Please analyze the following conversation between patient and doctor:\n\n" . $transcript;
            }

            // Call MedGemma via Ollama
            $ollamaUrl = env('OLLAMA_API_URL', 'http://127.0.0.1:11434/api/chat');
            $textModel = env('OLLAMA_TEXT_MODEL', 'hf.co/unsloth/medgemma-4b-it-GGUF:Q4_K_M');

            $messages = [
                [
                    'role' => 'system',
                    'content' => $systemPrompt
                ],
                [
                    'role' => 'user',
                    'content' => $userPrompt
                ]
            ];

            Log::info('Calling MedGemma for transcript analysis', [
                'visit_id' => $visitId,
                'model' => $textModel,
                'language' => $language
            ]);

            $response = Http::timeout(300)
                ->post($ollamaUrl, [
                    'model' => $textModel,
                    'messages' => $messages,
                    'stream' => false,
                    'options' => [
                        'temperature' => 0.7,
                        'top_p' => 0.9,
                        'num_predict' => 4096,
                    ]
                ]);

            if (!$response->successful()) {
                $errorBody = $response->body();
                $errorData = json_decode($errorBody, true);
                $errorMessage = $errorData['error'] ?? $errorBody;
                
                // Check for CUDA/memory errors
                if (strpos($errorMessage, 'CUDA') !== false || 
                    strpos($errorMessage, 'unable to allocate') !== false ||
                    strpos($errorMessage, 'llama runner') !== false) {
                    throw new \Exception('MedGemma service unavailable: Ollama model failed to load (insufficient memory or CUDA error). Please check Ollama service and try again later.');
                }
                
                throw new \Exception('MedGemma API request failed: ' . $errorMessage);
            }

            $responseData = $response->json();
            $rawResponse = $responseData['message']['content'] ?? '';

            if (empty($rawResponse)) {
                throw new \Exception('Empty response from MedGemma');
            }

            // Extract JSON from response
            $jsonStart = strpos($rawResponse, '{');
            $jsonEnd = strrpos($rawResponse, '}');

            if ($jsonStart !== false && $jsonEnd !== false) {
                $jsonString = substr($rawResponse, $jsonStart, $jsonEnd - $jsonStart + 1);
                $analysis = json_decode($jsonString, true);

                if ($analysis && json_last_error() === JSON_ERROR_NONE) {
                    // Save analysis
                    $visit->update([
                        'analysis_result' => $analysis,
                        'summary' => $analysis['summary'] ?? null,
                        'diagnosis' => $analysis['diagnosis'] ?? null,
                        'treatment' => $analysis['treatment'] ?? null,
                        'medications_mentioned' => $analysis['medications_mentioned'] ?? [],
                        'important_points' => $analysis['important_points'] ?? [],
                        'status' => 'completed',
                        'analyzed_at' => now(),
                    ]);

                    return response()->json([
                        'status' => 'success',
                        'message' => 'Analysis completed successfully',
                        'data' => $analysis,
                    ]);
                }
            }

            throw new \Exception('Failed to parse MedGemma response');

        } catch (\Exception $e) {
            Log::error('MedGemma analysis failed: ' . $e->getMessage());
            
            $visit = DoctorVisit::find($visitId);
            if ($visit) {
                $visit->update(['status' => 'transcribed']); // Revert status to allow retry
            }

            // Provide user-friendly error message
            $errorMessage = $e->getMessage();
            $userMessage = $errorMessage;
            
            // Check for specific error types
            if (strpos($errorMessage, 'CUDA') !== false || 
                strpos($errorMessage, 'unable to allocate') !== false ||
                strpos($errorMessage, 'llama runner') !== false) {
                $userMessage = 'MedGemma service is temporarily unavailable due to memory constraints. Please try again in a moment. If the problem persists, check that Ollama is running and has enough memory.';
            } elseif (strpos($errorMessage, 'timeout') !== false) {
                $userMessage = 'Analysis timed out. The conversation may be too long. Please try again.';
            }

            return response()->json([
                'status' => 'error',
                'message' => 'Analysis failed: ' . $userMessage,
            ], 500);
        }
    }

    /**
     * Save visit for later (skip analysis)
     */
    public function saveForLater(Request $request, $visitId)
    {
        try {
            $visit = DoctorVisit::where('user_id', $request->user()->id)
                ->where('id', $visitId)
                ->firstOrFail();

            $visit->update(['status' => 'saved']);

            return response()->json([
                'status' => 'success',
                'message' => 'Visit saved successfully',
            ]);

        } catch (\Exception $e) {
            Log::error('Failed to save visit: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to save visit',
            ], 500);
        }
    }

    /**
     * Get all doctor visits for user
     */
    public function index(Request $request)
    {
        try {
            $visits = DoctorVisit::where('user_id', $request->user()->id)
                ->orderBy('visit_date', 'desc')
                ->orderBy('created_at', 'desc')
                ->get();

            return response()->json([
                'status' => 'success',
                'data' => $visits,
            ]);

        } catch (\Exception $e) {
            Log::error('Failed to fetch visits: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to fetch visits',
            ], 500);
        }
    }

    /**
     * Get single doctor visit
     */
    public function show(Request $request, $visitId)
    {
        try {
            $visit = DoctorVisit::where('user_id', $request->user()->id)
                ->where('id', $visitId)
                ->firstOrFail();

            return response()->json([
                'status' => 'success',
                'data' => $visit,
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Visit not found',
            ], 404);
        }
    }

    /**
     * Delete doctor visit
     */
    public function destroy(Request $request, $visitId)
    {
        try {
            $visit = DoctorVisit::where('user_id', $request->user()->id)
                ->where('id', $visitId)
                ->firstOrFail();

            // Delete audio file from S3 if exists (non-blocking - continue even if this fails)
            if ($visit->audio_url) {
                try {
                    // Extract S3 path from URL (similar to LabReportController approach)
                    $audioUrl = $visit->audio_url;
                    $bucket = config('filesystems.disks.s3.bucket');
                    $region = config('filesystems.disks.s3.region');
                    
                    // Try to extract path using bucket URL pattern
                    if ($bucket && $region) {
                        $baseUrl = "https://{$bucket}.s3.{$region}.amazonaws.com/";
                        if (strpos($audioUrl, $baseUrl) === 0) {
                            $s3Path = str_replace($baseUrl, '', $audioUrl);
                        } else {
                            // Fallback: extract path from URL
                            $parsed = parse_url($audioUrl);
                            $s3Path = ltrim($parsed['path'] ?? '', '/');
                        }
                    } else {
                        // Fallback: extract path from URL
                        $parsed = parse_url($audioUrl);
                        $s3Path = ltrim($parsed['path'] ?? '', '/');
                    }
                    
                    if (!empty($s3Path)) {
                        Storage::disk('s3')->delete($s3Path);
                        Log::info('Audio file deleted from S3', ['path' => $s3Path, 'url' => $audioUrl]);
                    } else {
                        Log::warning('Could not extract S3 path from audio URL', ['url' => $audioUrl]);
                    }
                } catch (\Exception $e) {
                    // Log warning but continue - audio deletion failure shouldn't block visit deletion
                    Log::warning('Failed to delete audio file (continuing with visit deletion): ' . $e->getMessage(), [
                        'visit_id' => $visitId,
                        'audio_url' => $visit->audio_url,
                        'error' => $e->getTraceAsString()
                    ]);
                }
            }

            // Delete database record
            $visit->delete();

            Log::info('Doctor visit deleted successfully', [
                'visit_id' => $visitId,
                'user_id' => $request->user()->id
            ]);

            return response()->json([
                'status' => 'success',
                'message' => 'Visit deleted successfully',
            ]);

        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            Log::warning('Visit not found for deletion', [
                'visit_id' => $visitId,
                'user_id' => $request->user()->id
            ]);
            return response()->json([
                'status' => 'error',
                'message' => 'Visit not found',
            ], 404);
        } catch (\Exception $e) {
            Log::error('Failed to delete visit: ' . $e->getMessage(), [
                'visit_id' => $visitId,
                'user_id' => $request->user()->id,
                'trace' => $e->getTraceAsString()
            ]);
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to delete visit: ' . $e->getMessage(),
            ], 500);
        }
    }
}
