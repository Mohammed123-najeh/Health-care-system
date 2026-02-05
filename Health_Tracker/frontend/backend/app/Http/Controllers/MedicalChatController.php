<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\Storage;
use App\Services\GeminiService;
use Illuminate\Support\Str;

class MedicalChatController extends Controller
{
    private $geminiService;

    public function __construct(GeminiService $geminiService)
    {
        $this->geminiService = $geminiService;
    }

    /**
     * Conduct a medical interview/conversation with Dr. Gemini
     */
    public function chat(Request $request)
    {
        try {
            // Handle both JSON and FormData requests (for image uploads)
            $isFormData = $request->hasFile('image');
            
            $validatorRules = [
                'message' => 'required|string|max:2000',
                'conversation_history' => 'sometimes', // Can be JSON string or array
            ];

            if ($isFormData) {
                $validatorRules['image'] = 'required|file|mimes:jpg,jpeg,png|max:10240'; // 10MB max
            }

            $validator = Validator::make($request->all(), $validatorRules);

            if ($validator->fails()) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Validation failed',
                    'errors' => $validator->errors(),
                ], 422);
            }

            $userMessage = $request->input('message');
            $conversationHistoryInput = $request->input('conversation_history', []);
            
            // Parse conversation_history if it's a JSON string
            if (is_string($conversationHistoryInput)) {
                $conversationHistory = json_decode($conversationHistoryInput, true) ?? [];
            } else {
                $conversationHistory = is_array($conversationHistoryInput) ? $conversationHistoryInput : [];
            }

            // Validate conversation history structure after parsing
            if (!empty($conversationHistory) && !is_array($conversationHistory)) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Invalid conversation history format',
                ], 422);
            }

            // Validate each message in conversation history
            foreach ($conversationHistory as $msg) {
                if (!isset($msg['role']) || !in_array($msg['role'], ['user', 'assistant'])) {
                    return response()->json([
                        'status' => 'error',
                        'message' => 'Invalid role in conversation history',
                    ], 422);
                }
                if (!isset($msg['content']) || !is_string($msg['content'])) {
                    return response()->json([
                        'status' => 'error',
                        'message' => 'Invalid content in conversation history',
                    ], 422);
                }
            }

            $imageUrl = null;

            // Handle image upload if provided
            if ($request->hasFile('image')) {
                try {
                    $file = $request->file('image');
                    $user = $request->user();
                    
                    // Upload to S3
                    $filename = Str::uuid() . '.' . $file->getClientOriginalExtension();
                    $path = 'medical-chat/' . $user->id . '/' . $filename;
                    
                    $uploaded = Storage::disk('s3')->put($path, file_get_contents($file));
                    
                    if ($uploaded) {
                        $bucket = config('filesystems.disks.s3.bucket');
                        $region = config('filesystems.disks.s3.region');
                        $imageUrl = "https://{$bucket}.s3.{$region}.amazonaws.com/{$path}";
                        
                        Log::info('Medical chat image uploaded', [
                            'user_id' => $user->id,
                            'image_url' => $imageUrl
                        ]);
                    }
                } catch (\Exception $e) {
                    Log::error('Failed to upload medical chat image: ' . $e->getMessage());
                    // Continue without image if upload fails
                }
            }

            // Get patient context if provided (for doctor-patient analysis)
            $patientContext = $request->input('patient_context');
            
            Log::info('Medical chat request', [
                'user_id' => $request->user()->id,
                'message_length' => strlen($userMessage),
                'history_count' => count($conversationHistory),
                'has_image' => !empty($imageUrl),
                'has_patient_context' => !empty($patientContext),
                'patient_context_length' => $patientContext ? strlen($patientContext) : 0
            ]);

            // Conduct medical interview with Gemini (pass image URL and patient context if available)
            $response = $this->geminiService->conductMedicalInterview($userMessage, $conversationHistory, $imageUrl, $patientContext);

            // If emergency detected, add additional warning
            if ($response['is_emergency']) {
                Log::warning('Emergency situation detected in medical chat', [
                    'user_id' => $request->user()->id,
                    'message' => substr($userMessage, 0, 100)
                ]);

                $response['doctor_reply'] = "🚨 EMERGENCY: " . $response['doctor_reply'] . "\n\n⚠️ Please call emergency services (911) immediately. This is a life-threatening situation and requires immediate medical attention.";
                $response['suggested_actions'] = ['Call 911 now', 'I\'ve called 911', 'Going to emergency room', 'I need help'];
            }

            return response()->json([
                'status' => 'success',
                'data' => $response,
            ]);

        } catch (\Illuminate\Validation\ValidationException $e) {
            throw $e;
        } catch (\Exception $e) {
            Log::error('Medical chat failed', [
                'error_message' => $e->getMessage(),
                'error_trace' => $e->getTraceAsString(),
                'file' => $e->getFile(),
                'line' => $e->getLine()
            ]);
            
            // Include error details in response for debugging (remove in production)
            $errorMessage = 'I apologize, but I\'m experiencing technical difficulties. ';
            if (config('app.debug')) {
                $errorMessage .= 'Error: ' . substr($e->getMessage(), 0, 200);
            } else {
                $errorMessage .= 'Please try again, or if this is an emergency, call emergency services immediately.';
            }
            
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to process your request. Please try again.',
                'error' => config('app.debug') ? $e->getMessage() : null,
                'data' => [
                    'doctor_reply' => $errorMessage,
                    'suggested_actions' => ['Try again', 'Restart conversation', 'Contact my doctor', 'This is an emergency'],
                    'is_emergency' => false,
                    'analysis_stage' => 'Error'
                ]
            ], 500);
        }
    }

    /**
     * Start a new medical interview session
     */
    public function startSession(Request $request)
    {
        try {
            // Get patient context if provided (for doctor-patient analysis)
            $patientContext = $request->input('patient_context');
            $audience = $request->input('audience', 'patient'); // 'patient' or 'clinician'
            
            // Different greeting based on audience
            if ($audience === 'clinician') {
                $greetingMessage = "Hello! I'm Dr. Gemini, your AI medical diagnosis assistant. I'm here to help you analyze patient data and provide clinical insights.\n\n";
                
                if (!empty($patientContext)) {
                    $greetingMessage .= "I have analyzed all available patient data including lab reports, medications, and visit history. I'm ready to answer questions about this patient's health status, provide summaries, suggest differential diagnoses, and help with treatment planning.\n\n";
                    $greetingMessage .= "You can ask me questions like:\n";
                    $greetingMessage .= "- 'Tell me a summary about this patient'\n";
                    $greetingMessage .= "- 'What are the key findings from the lab reports?'\n";
                    $greetingMessage .= "- 'Are there any concerning trends in the patient's health?'\n";
                    $greetingMessage .= "- 'What medications is the patient currently taking?'\n";
                    $greetingMessage .= "- 'Suggest a treatment plan based on the patient's data'\n\n";
                    $greetingMessage .= "How can I assist you with this patient?";
                } else {
                    $greetingMessage .= "What would you like to discuss today?";
                }
            } else {
                $greetingMessage = "Hello! I'm Dr. Gemini, your AI medical assistant. I'm here to help you understand your symptoms and provide guidance. Please remember, I provide preliminary information only - always consult with a healthcare professional for a proper diagnosis.\n\nWhat brings you here today? How can I help you?";
            }

            $response = $this->geminiService->conductMedicalInterview(
                "Start conversation",
                [],
                null, // No image
                $patientContext // Pass patient context
            );

            // Override with greeting for initial session
            $response['doctor_reply'] = $greetingMessage;
            
            if ($audience === 'clinician' && !empty($patientContext)) {
                $response['suggested_actions'] = [
                    'Tell me a summary about this patient',
                    'What are the key findings?',
                    'Are there any concerns?',
                    'Suggest treatment options'
                ];
            } else {
                $response['suggested_actions'] = [
                    'I have some symptoms',
                    'I have a question about my health',
                    'I need health advice',
                    'I\'m not feeling well'
                ];
            }
            
            $response['is_emergency'] = false;
            $response['analysis_stage'] = 'Initial Greeting';

            return response()->json([
                'status' => 'success',
                'data' => $response,
            ]);

        } catch (\Exception $e) {
            Log::error('Failed to start medical chat session: ' . $e->getMessage());
            
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to start session. Please try again.',
            ], 500);
        }
    }
}

