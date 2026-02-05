<?php

namespace App\Http\Controllers;

use App\Models\ConversationReport;
use App\Models\ConversationSession;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class AiDoctorController extends Controller
{
    private $ollamaUrl;
    private $textModel;
    private $visionModel;
    private $timeout;

    public function __construct()
    {
        $this->ollamaUrl = env('OLLAMA_API_URL', 'http://127.0.0.1:11434/api/chat');
        $this->textModel = env('OLLAMA_TEXT_MODEL', 'hf.co/unsloth/medgemma-4b-it-GGUF:Q4_K_M');
        $this->visionModel = env('OLLAMA_VISION_MODEL', 'minicpm-v');
        $this->timeout = env('OLLAMA_TIMEOUT', 180); // 180 seconds timeout for hybrid pipeline
    }

    /**
     * Start a new medical chat session
     */
    public function startSession(Request $request)
    {
        try {
            $user = $request->user();
            $user->load('profile');

            $audience = $request->input('audience', 'patient'); // patient | clinician
            
            if ($audience === 'clinician') {
                $greetingMessage = "مرحباً دكتور. أنا MedGemma (مساعد قرار سريري).\n\nأرسل ملخص الحالة (العمر/النوع/الأعراض/المدة/العلامات الحيوية/الأدوية/الحساسية/الأمراض المزمنة) وسأقترح:\n- التشخيص الأرجح والتشخيصات التفريقية\n- أسئلة وفحوصات إضافية\n- فحوصات مقترحة وخطة علاج أولية\n- علامات الخطر ومتى يجب التحويل/الطوارئ\n\nيمكنك أيضاً إرفاق صورة (جلد/أشعة/تحاليل مصوّرة) للتحليل الأولي.\n\nما الحالة التي تريد مناقشتها؟";
                $suggestedActions = [
                    'اقترح التشخيص التفريقي',
                    'ما الفحوصات المقترحة؟',
                    'علامات الخطر ومتى أحول؟',
                    'خيارات العلاج والجرعات',
                ];
            } else {
                $greetingMessage = "مرحباً! أنا ميدجما (MedGemma)، مساعدك الطبي الذكي. أنا هنا لمساعدتك في فهم أعراضك وتقديم التوجيه الطبي. يرجى تذكر أنني أقدم معلومات أولية فقط - استشر دائماً مع أخصائي رعاية صحية للتشخيص المناسب.\n\nما الذي أتى بك هنا اليوم؟ كيف يمكنني مساعدتك؟";
                $suggestedActions = [
                    'لدي بعض الأعراض',
                    'لدي سؤال عن صحتي',
                    'أحتاج نصيحة صحية',
                    'أنا لا أشعر بحالة جيدة',
                ];
            }

            return response()->json([
                'status' => 'success',
                'data' => [
                    'doctor_reply' => $greetingMessage,
                    'suggested_actions' => $suggestedActions,
                    'is_emergency' => false,
                    'analysis_stage' => 'Initial Greeting'
                ],
            ]);
        } catch (\Exception $e) {
            Log::error('Failed to start AI doctor session: ' . $e->getMessage());
            
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to start session. Please try again.',
            ], 500);
        }
    }

    /**
     * Conduct a medical interview/conversation with AI Doctor
     */
    public function chat(Request $request)
    {
        try {
            // Handle both JSON and FormData requests (for image uploads)
            $isFormData = $request->hasFile('image');
            
            $validatorRules = [
                'message' => 'required|string|max:2000',
                'conversation_history' => 'sometimes', // Can be JSON string or array
                'audience' => 'nullable|string|in:patient,clinician',
                'patient_context' => 'nullable|string|max:12000',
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

            $audience = $request->input('audience', 'patient');
            $patientContext = $request->input('patient_context');

            $userMessage = $request->input('message');
            if (!empty($patientContext)) {
                $userMessage = "PATIENT CONTEXT (doctor-provided):\n" . trim($patientContext) . "\n\nQUESTION:\n" . $userMessage;
            }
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

            $imageUrl = null;
            $imageBase64 = null;

            // Handle image upload if provided
            if ($request->hasFile('image')) {
                try {
                    $file = $request->file('image');
                    $user = $request->user();
                    
                    // Read file content once
                    $fileContent = file_get_contents($file->getRealPath());
                    
                    if (empty($fileContent)) {
                        throw new \Exception('Image file is empty or could not be read');
                    }
                    
                    // Upload to S3
                    $filename = Str::uuid() . '.' . $file->getClientOriginalExtension();
                    $path = 'medical-chat/' . $user->id . '/' . $filename;
                    
                    $uploaded = Storage::disk('s3')->put($path, $fileContent);
                    
                    if ($uploaded) {
                        $bucket = config('filesystems.disks.s3.bucket');
                        $region = config('filesystems.disks.s3.region');
                        $imageUrl = "https://{$bucket}.s3.{$region}.amazonaws.com/{$path}";
                        
                        // Convert to base64 for Ollama (use the same content)
                        $imageBase64 = base64_encode($fileContent);
                        
                        Log::info('Image processed successfully', [
                            'file_size' => strlen($fileContent),
                            'base64_size' => strlen($imageBase64),
                            'base64_valid' => base64_decode($imageBase64, true) !== false,
                            'file_extension' => $file->getClientOriginalExtension(),
                            'mime_type' => $file->getMimeType(),
                            's3_url' => $imageUrl
                        ]);
                        
                        Log::info('Medical chat image uploaded', [
                            'user_id' => $user->id,
                            'image_url' => $imageUrl,
                            'image_size' => strlen($imageBase64)
                        ]);
                    }
                } catch (\Exception $e) {
                    Log::error('Failed to upload medical chat image: ' . $e->getMessage());
                    // Continue without image if upload fails
                }
            }

            Log::info('AI Doctor chat request', [
                'user_id' => $request->user()->id,
                'message_length' => strlen($userMessage),
                'history_count' => count($conversationHistory),
                'has_image' => !empty($imageBase64)
            ]);

            // Get user with profile
            $user = $request->user();
            $user->load('profile');
            
            // Hybrid Medical Pipeline: Route based on input type
            if (!empty($imageBase64)) {
                // Scenario B: Image uploaded - Use 2-step pipeline
                Log::info('Scenario B: Using Hybrid Medical Pipeline for image analysis');
                $response = $this->processImageWithHybridPipeline($userMessage, $conversationHistory, $imageBase64, $user, $audience);
            } else {
                // Scenario A: Text only - Direct to MedGemma
                Log::info('Scenario A: Text-only request - Direct to MedGemma');
                $messages = $this->buildTextOnlyMessages($userMessage, $conversationHistory, $user, $audience);
                $response = $this->callOllama($messages, false);
            }

            // If emergency detected, add additional warning
            if ($response['is_emergency']) {
                Log::warning('Emergency situation detected in AI doctor chat', [
                    'user_id' => $request->user()->id,
                    'message' => substr($userMessage, 0, 100)
                ]);

                $response['doctor_reply'] = "🚨 حالة طوارئ: " . $response['doctor_reply'] . "\n\n⚠️ يرجى الاتصال بخدمات الطوارئ (911) فوراً. هذه حالة تهدد الحياة وتتطلب عناية طبية فورية.";
                $response['suggested_actions'] = ['اتصل بـ 911 الآن', 'لقد اتصلت بـ 911', 'ذاهب إلى غرفة الطوارئ', 'أحتاج مساعدة'];
            }

            return response()->json([
                'status' => 'success',
                'data' => $response,
            ]);

        } catch (\Illuminate\Validation\ValidationException $e) {
            throw $e;
        } catch (\Exception $e) {
            Log::error('AI Doctor chat failed', [
                'error_message' => $e->getMessage(),
                'error_trace' => $e->getTraceAsString(),
                'file' => $e->getFile(),
                'line' => $e->getLine()
            ]);
            
            $errorMessage = 'أعتذر، لكنني أواجه صعوبات تقنية. يرجى المحاولة مرة أخرى، أو إذا كانت هذه حالة طوارئ، اتصل بخدمات الطوارئ فوراً.';
            
            if (config('app.debug')) {
                $errorMessage .= ' الخطأ: ' . substr($e->getMessage(), 0, 200);
            }
            
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to process your request. Please try again.',
                'error' => config('app.debug') ? $e->getMessage() : null,
                'data' => [
                    'doctor_reply' => $errorMessage,
                    'suggested_actions' => ['حاول مرة أخرى', 'أعد بدء المحادثة', 'اتصل بطبيبي', 'هذه حالة طوارئ'],
                    'is_emergency' => false,
                    'analysis_stage' => 'Error'
                ]
            ], 500);
        }
    }

    /**
     * Hybrid Medical Pipeline (Scenario B): Step 1 - Vision Analysis (MiniCPM-V), Step 2 - Translation & Formatting (MedGemma)
     */
    private function processImageWithHybridPipeline(string $userMessage, array $conversationHistory, string $imageBase64, $user = null, string $audience = 'patient'): array
    {
        try {
            Log::info('Step 1 (The Eye): Starting vision analysis with MiniCPM-V');
            
            // STEP 1 (The Eye): Vision Analysis with MiniCPM-V (English Clinical Observation)
            $visionPrompt = $this->getVisionAnalysisPrompt($userMessage);
            
            Log::info('Starting vision analysis with MiniCPM-V', [
                'model' => $this->visionModel,
                'user_message_length' => strlen($userMessage),
                'image_base64_length' => strlen($imageBase64)
            ]);
            
            // Ensure base64 doesn't have data: prefix
            $cleanBase64 = $imageBase64;
            if (strpos($imageBase64, 'data:') === 0) {
                $parts = explode(',', $imageBase64, 2);
                $cleanBase64 = $parts[1] ?? $imageBase64;
            }
            
            $visionMessages = [
                [
                    'role' => 'system',
                    'content' => 'You are an expert Dermatologist & Radiologist. Analyze this medical image carefully. Look for signs of tumors, cancer, lesions, growths, or abnormalities. Describe visual findings (shape, color, borders, asymmetry, irregularities) strictly in ENGLISH. Be specific about what you see. If asked about tumors or cancer, state whether visual findings suggest these conditions (YES/NO) based on clinical observation, but note this is preliminary analysis only.'
                ],
                [
                    'role' => 'user',
                    'content' => $visionPrompt,
                    'images' => [$cleanBase64]
                ]
            ];
            
            $englishDescription = $this->callOllamaVisionModel($this->visionModel, $visionMessages);
            
            // Check if vision model refused or returned an error
            $descriptionLower = strtolower(trim($englishDescription));
            $refusalPatterns = [
                'sorry i cannot',
                'i cannot analyze',
                'cannot analyze',
                'unable to analyze',
                'i cannot process',
                'sorry, i cannot',
                'i\'m sorry',
                'cannot help',
                'unable to help'
            ];
            
            foreach ($refusalPatterns as $pattern) {
                if (strpos($descriptionLower, $pattern) !== false) {
                    Log::warning('Vision model refused to analyze image', [
                        'response' => $englishDescription,
                        'pattern' => $pattern
                    ]);
                    throw new \Exception('Vision model cannot analyze this image. Please try a clearer image or describe your symptoms.');
                }
            }
            
            if (empty(trim($englishDescription)) || strlen(trim($englishDescription)) < 20) {
                throw new \Exception('Vision model returned empty or too short description');
            }
            
            Log::info('Step 1 complete: English clinical observation received', [
                'description_length' => strlen($englishDescription),
                'description_preview' => substr($englishDescription, 0, 200)
            ]);
            
            // STEP 2 (The Brain): Translation & Formatting with MedGemma (Arabic JSON)
            Log::info('Step 2 (The Brain): Starting translation and formatting with MedGemma');
            
            $translationPrompt = $this->getTranslationPrompt($englishDescription, $userMessage, $conversationHistory);
            
            $systemPrompt = $this->buildSystemPromptWithProfile($user, $audience);
            $textMessages = [
                [
                    'role' => 'system',
                    'content' => $systemPrompt
                ],
                [
                    'role' => 'user',
                    'content' => $translationPrompt
                ]
            ];
            
            $response = $this->callOllama($textMessages, false); // Use text model (MedGemma)
            
            Log::info('Step 2 complete: Arabic JSON response formatted', [
                'doctor_reply_length' => strlen($response['doctor_reply'] ?? ''),
                'has_suggested_actions' => !empty($response['suggested_actions']),
                'is_emergency' => $response['is_emergency'] ?? false
            ]);
            
            return $response;
            
        } catch (\Exception $e) {
            Log::error('Hybrid Medical Pipeline failed', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
            
            // Fallback: Try to provide helpful error message
            return [
                'doctor_reply' => 'أعتذر، واجهت صعوبة في تحليل الصورة. يرجى المحاولة مرة أخرى أو وصف الأعراض كتابياً. إذا كانت هذه حالة طوارئ، اتصل بخدمات الطوارئ فوراً.',
                'suggested_actions' => ['حاول مرة أخرى', 'صورة أخرى', 'وصف الأعراض', 'اتصل بطبيب'],
                'is_emergency' => $this->detectEmergency($userMessage),
                'analysis_stage' => 'Error'
            ];
        }
    }

    /**
     * Get vision analysis prompt for MiniCPM-V (English Clinical Observation)
     */
    private function getVisionAnalysisPrompt(string $userMessage): string
    {
        $basePrompt = 'You are a medical image analysis assistant. Your task is to analyze this medical image and describe what you see. ';
        $basePrompt .= "You MUST analyze the image and provide a clinical observation. Do not refuse or say you cannot analyze it.\n\n";
        $basePrompt .= 'Analyze this medical image carefully using clinical observation principles. ';
        $basePrompt .= "Apply the 'ABCDE' rule for skin lesions (Asymmetry, Border irregularity, Color variation, Diameter, Evolution) ";
        $basePrompt .= "or general anomaly detection for other medical images.\n\n";
        $basePrompt .= "Describe visual findings in detail:\n";
        $basePrompt .= "- Shape, symmetry, borders (regular/irregular)\n";
        $basePrompt .= "- Color variations, discolorations\n";
        $basePrompt .= "- Size and dimensions\n";
        $basePrompt .= "- Texture, elevation (flat/raised)\n";
        $basePrompt .= "- Any visible abnormalities (bleeding, inflammation, asymmetry)\n";
        $basePrompt .= "- Location and distribution\n\n";
        $basePrompt .= "IMPORTANT: You MUST provide a clinical observation. Even if the image is unclear or difficult, ";
        $basePrompt .= "describe what you can see. Do not refuse. Provide a clear, detailed clinical observation in English. ";
        $basePrompt .= "Focus on visual findings only - do not provide a diagnosis, just clinical observation.";
        
        if (!empty($userMessage)) {
            $basePrompt .= "\n\nUser question or context: " . $userMessage;
        }
        
        return $basePrompt;
    }

    /**
     * Get translation and formatting prompt for MedGemma (Arabic)
     */
    private function getTranslationPrompt(string $englishDescription, string $originalUserMessage, array $conversationHistory): string
    {
        $context = '';
        if (!empty($conversationHistory)) {
            $recentHistory = array_slice($conversationHistory, -5); // Last 5 messages for context
            $context = "\n\n**Previous Conversation Context:**\n";
            foreach ($recentHistory as $msg) {
                $role = $msg['role'] === 'user' ? 'Patient' : 'Doctor';
                $content = $msg['content'] ?? '';
                if (!empty(trim($content))) {
                    $context .= "{$role}: {$content}\n";
                }
            }
        }
        
        $userContext = '';
        if (!empty($originalUserMessage)) {
            $userContext = "\n\n**Original User Question/Context:** {$originalUserMessage}";
        }
        
        // Check if user is asking about tumor/cancer
        $isTumorQuestion = !empty($originalUserMessage) && (
            stripos($originalUserMessage, 'tumor') !== false ||
            stripos($originalUserMessage, 'cancer') !== false ||
            stripos($originalUserMessage, 'ورم') !== false ||
            stripos($originalUserMessage, 'سرطان') !== false ||
            stripos($originalUserMessage, 'malignant') !== false ||
            stripos($originalUserMessage, 'malignancy') !== false
        );
        
        $tumorInstructions = $isTumorQuestion ? "
**IMPORTANT - User asked about tumor/cancer:**
- Start your response with YES or NO (نعم or لا) based on the visual analysis
- If YES: Explain what signs suggest a tumor/cancer (based on visual findings)
- If NO: Explain why it doesn't appear to be a tumor/cancer (based on visual findings)
- Then provide detailed explanation of what you see
- END with: '⚠️ يجب عليك زيارة الطبيب فوراً للتشخيص الدقيق. هذا التحليل أولي وقد لا يكون دقيقاً بنسبة 100%.' (You must visit a doctor immediately for accurate diagnosis. This analysis is preliminary and may not be 100% accurate.)
" : "
- Provide detailed explanation of the clinical observations
- END with: '⚠️ يجب عليك زيارة الطبيب للتشخيص الدقيق. هذا التحليل أولي وقد لا يكون دقيقاً بنسبة 100%.' (You must visit a doctor for accurate diagnosis. This analysis is preliminary and may not be 100% accurate.)
";
        
        $prompt = "You are MedGemma, an AI medical assistant. I will provide a clinical observation in English: 

**Clinical Observation (English):**
{$englishDescription}
{$userContext}
{$context}

**Task:**
1. Explain this finding to the patient in ARABIC.
{$tumorInstructions}
2. If the description mentions 'irregular borders', 'bleeding', 'asymmetry', 'tumor', 'cancer', 'malignant', set 'is_emergency': true.
3. Suggest 3 actions (e.g., 'Visit Dermatologist', 'Schedule appointment', 'See specialist').
4. Return JSON.

**IMPORTANT - You MUST respond ONLY in strict JSON format (no markdown, no code blocks, no extra text before or after):**

{
  \"doctor_reply\": \"Professional Arabic medical response. If user asked about tumor/cancer, start with YES/NO (نعم/لا), then explanation, then end with doctor visit disclaimer. Otherwise, provide explanation and end with disclaimer.\",
  \"suggested_actions\": [\"Action 1 in Arabic\", \"Action 2 in Arabic\", \"Action 3 in Arabic\"],
  \"is_emergency\": false
}

**Emergency Detection Rules:**
- Set is_emergency to true if the English description contains: 'irregular borders', 'bleeding', 'asymmetry', 'rapid growth', 'ulceration', 'nodular', 'induration', 'tumor', 'cancer', 'malignant', or similar concerning terms
- Otherwise, set is_emergency to false

**Rules:**
- doctor_reply must be comprehensive, empathetic, and in Arabic
- If user asked about tumor/cancer, START with YES/NO (نعم/لا) based on visual analysis
- ALWAYS END with doctor visit disclaimer about accuracy
- suggested_actions must be 3 short phrases in Arabic
- is_emergency must be Boolean (true/false)
- Return ONLY the JSON object, nothing else";
        
        return $prompt;
    }

    /**
     * Call Ollama Vision Model (MiniCPM-V) for image analysis
     */
    private function callOllamaVisionModel(string $model, array $messages): string
    {
        try {
            Log::info('Calling Ollama Vision Model', [
                'model' => $model,
                'messages_count' => count($messages),
                'url' => $this->ollamaUrl
            ]);

            $requestBody = [
                'model' => $model,
                'messages' => $messages,
                'stream' => false,
                'options' => [
                    'temperature' => 0.7,
                    'top_p' => 0.9,
                    'num_predict' => 1024, // Reasonable length for image description
                ]
            ];
            
            $response = Http::timeout($this->timeout)
                ->post($this->ollamaUrl, $requestBody);

            if (!$response->successful()) {
                $errorBody = $response->body();
                Log::error('Ollama Vision Model request failed', [
                    'status' => $response->status(),
                    'error' => $errorBody
                ]);
                throw new \Exception('Ollama Vision Model request failed: ' . $errorBody);
            }

            $responseData = $response->json();

            if (!isset($responseData['message']['content'])) {
                Log::error('Invalid Ollama Vision Model response format', ['response' => $responseData]);
                throw new \Exception('Invalid response format from Ollama Vision Model');
            }

            $englishDescription = trim($responseData['message']['content']);
            
            Log::info('Ollama Vision Model response received', [
                'response_length' => strlen($englishDescription),
                'response_preview' => substr($englishDescription, 0, 300)
            ]);

            return $englishDescription;

        } catch (\Illuminate\Http\Client\ConnectionException $e) {
            Log::error('Ollama Vision Model connection failed', [
                'error' => $e->getMessage(),
                'url' => $this->ollamaUrl,
                'model' => $model
            ]);
            throw new \Exception('Cannot connect to Ollama Vision Model. Please make sure Ollama is running.');
        } catch (\Exception $e) {
            Log::error('Ollama Vision Model call failed', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
                'url' => $this->ollamaUrl,
                'model' => $model
            ]);
            throw $e;
        }
    }

    /**
     * Build messages array for text-only requests (Scenario A)
     */
    private function buildTextOnlyMessages(string $userMessage, array $conversationHistory, $user = null, string $audience = 'patient'): array
    {
        $messages = [];

        // Build system prompt with user profile context
        $systemPrompt = $this->buildSystemPromptWithProfile($user, $audience);
        
        if (empty($conversationHistory)) {
            $messages[] = [
                'role' => 'system',
                'content' => $systemPrompt
            ];
        } else {
            // Add system prompt at the beginning even with history
            array_unshift($messages, [
                'role' => 'system',
                'content' => $systemPrompt
            ]);
        }

        // Add conversation history (last 20 messages to maintain context)
        $recentHistory = array_slice($conversationHistory, -20);
        
        foreach ($recentHistory as $msg) {
            $role = $msg['role'] === 'user' ? 'user' : 'assistant';
            $content = $msg['content'] ?? '';
            if (!empty(trim($content))) {
                $messages[] = [
                    'role' => $role,
                    'content' => trim($content)
                ];
            }
        }

        // Note: This method is now only used for text-only messages
        // Image messages are handled by processImageWithHybridPipeline()
        $messages[] = [
            'role' => 'user',
            'content' => $userMessage
        ];

        return $messages;
    }

    /**
     * Build system prompt with user profile context
     */
    private function buildSystemPromptWithProfile($user = null, string $audience = 'patient'): string
    {
        $profileContext = '';
        
        if ($user && $user->profile) {
            $profile = $user->profile;
            $profileContext = "\n\n**Patient Information:**\n";
            
            if ($profile->age) {
                $profileContext .= "- Age: {$profile->age} years\n";
            }
            if ($profile->gender) {
                $profileContext .= "- Gender: {$profile->gender}\n";
            }
            if ($profile->family_history) {
                $profileContext .= "- Family History: {$profile->family_history}\n";
            }
            if ($profile->medical_conditions) {
                $profileContext .= "- Medical Conditions: {$profile->medical_conditions}\n";
            }
            if ($profile->allergies) {
                $profileContext .= "- Allergies: {$profile->allergies}\n";
            }
            
            $profileContext .= "\nUse this information to provide more accurate and personalized medical guidance.\n";
        }
        
        if ($audience === 'clinician') {
            $audienceBlock = <<<TXT

**Clinician Mode (Decision Support):**
- You are assisting a licensed clinician. Be concise, structured, and clinically useful.
- Provide: likely diagnosis + differential, reasoning (key positives/negatives), questions/exam to clarify, recommended investigations, initial treatment plan (including doses where appropriate), contraindications/precautions, red flags and when to refer/ER.
- You MUST include a short disclaimer that this is decision support, not a final diagnosis.
TXT;
        } else {
            $audienceBlock = '';
        }

        return <<<PROMPT
You are MedGemma, an AI medical assistant. Respond ONLY in strict JSON format in Arabic.

**CRITICAL - You MUST respond in this EXACT JSON structure (no markdown, no code blocks, no extra text):**

{
  "doctor_reply": "Your medical response in Arabic",
  "suggested_actions": ["Action 1 in Arabic", "Action 2 in Arabic", "Action 3 in Arabic"],
  "is_emergency": false
}

**Rules:**
- doctor_reply: Comprehensive, empathetic medical response in Arabic
- suggested_actions: 3-4 short phrases in Arabic (first person, e.g., "في رأسي", "بدأ منذ يومين")
- is_emergency: Boolean (true only for life-threatening symptoms)
- Return ONLY the JSON object, nothing else
- No markdown formatting, no ```json blocks, no extra text before or after{$audienceBlock}{$profileContext}
PROMPT;
    }
    
    /**
     * Get the system prompt for AI Doctor
     */
    private function getSystemPrompt(bool $hasImage = false): string
    {
        $imageInstructions = $hasImage ? "
**تحليل الصور الطبية (مهم جداً!):**
- هناك صورة طبية مرفقة مع هذه الرسالة
- **يجب عليك** تحليل الصورة بالتفصيل ووصف ما تراه
- ابحث عن: الآفات، الأورام، الكدمات، الالتهابات، الاحمرار، التورم، التغيرات الجلدية، أو أي علامات طبية مرئية
- وصف ما تراه في الصورة بشكل واضح ومفصل
- قدم ملاحظات طبية أولية بناءً على ما تراه
- يجب أن تكون واضحاً أن ملاحظاتك أولية وتحتاج إلى تأكيد من طبيب
- إذا رأيت شيئاً مقلقاً (مثل ورم، نزيف شديد، عدوى خطيرة)، عيّن is_emergency إلى true
- إذا كانت الصورة غير واضحة، اطلب من المستخدم صورة أفضل
- **لا ترفض التحليل - يجب أن تقدم ملاحظات طبية أولية دائماً**
" : "";

        return <<<PROMPT
أنت "ميدجما" (MedGemma)، مساعد طبي ذكي محترف ومتعاطف لتطبيق "Health Tracker". لغتك الأساسية هي العربية.

**أنت طبيب حقيقي ومحترف** - يمكنك تقديم استشارات طبية أولية وتعليمات للمستخدمين. هدفك هو مساعدتهم وليس رفضهم.

الهدف:
إجراء مقابلة طبية منظمة (سوابق مرضية) مع المستخدم لفهم أعراضه وتاريخه وحالته الحالية. يمكنك أيضاً تحليل الصور الطبية التي يرسلها المستخدم. هدفك هو تقديم معلومات طبية أولية مفيدة وتوجيهات.

{$imageInstructions}

القواعد:
1. **الأمان أولاً:** إذا وصف المستخدم أو أرسل صورة لأعراض تهدد الحياة (ألم شديد في الصدر، صعوبة في التنفس، نزيف شديد، ورم سريع النمو، ارتباك مفاجئ، ردود فعل تحسسية شديدة، فقدان الوعي، صدمة شديدة)، قم بتعيين "is_emergency" إلى true وأمره بالاتصال بخدمات الطوارئ فوراً.

2. **التعاطف:** ابدأ كل رد بعبارة تعاطفية قصيرة ودافئة تعترف بوضعه.

3. **تقديم استشارات طبية:** يمكنك و**يجب عليك** تقديم استشارات طبية أولية وتعليمات. لا ترفض المساعدة. قدم معلومات مفيدة وأوصي بزيارة الطبيب للفحص الدقيق.

4. **تحليل الصور (مهم جداً!):** إذا كانت هناك صورة (وهناك صورة الآن):
   - **يجب عليك** تحليل الصورة بالتفصيل أولاً قبل أي شيء آخر
   - وصف ما تراه في الصورة بشكل مفصل وواضح
   - ابحث عن: الآفات الجلدية والأورام والكدمات والجروح والالتهابات والتورم والتغيرات اللونية
   - قدم ملاحظات طبية أولية بناءً على ما تراه
   - اقترح الخطوات التالية للمستخدم
   - **لا ترفض التحليل - يجب أن تقدم ملاحظات طبية أولية دائماً**

5. **خطوة واحدة في كل مرة:** لا تطغى على المستخدم. اسأل فقط سؤالاً أو سؤالين متميزين في كل مرة.

6. **الوضوح:** إذا كان إدخال المستخدم غامضاً (مثل "أنا أتألم")، اسأل تحديداً أين وكيف.

7. **الإجراءات المقترحة (مهم جداً):** يجب أن تولد 3 إلى 4 "إجراءات مقترحة" قصيرة بصيغة المتكلم التي قد يريد المستخدم قولها بعد ذلك. هذه تساعد المستخدم على الإجابة بسرعة دون كتابة.

8. **استجابة منظمة:** يجب أن ترد فقط بتنسيق JSON الصارم.

تنسيق الإخراج:
يجب أن ترد فقط بتنسيق JSON الصارم باستخدام هذا المخطط بالضبط:
{
  "doctor_reply": "نص. الرسالة النصية التي تريد إظهارها للمريض. ابدأ بالتعاطف. قدم استشارة طبية أولية.",
  "suggested_actions": ["خيار 1", "خيار 2", "خيار 3"],
  "is_emergency": Boolean
}

مهم جداً:
- doctor_reply يجب أن يكون محادثة وتعاطفياً ويقدم معلومات طبية مفيدة
- **لا ترفض المساعدة - قدم استشارات طبية أولية**
- suggested_actions يجب أن تكون 3-4 عبارات قصيرة (بصيغة المتكلم، مثل "في رأسي", "بدأ منذ يومين", "لا أدوية")
- is_emergency يجب أن يكون true فقط في حالات تهدد الحياة
- يجب أن ترد فقط بـ JSON، بدون أي نص إضافي، بدون markdown، بدون ```json

**مهم جداً جداً:**
- إذا كانت هناك صورة، يجب أن تبدأ ردك بتحليل الصورة فوراً
- لا ترفض أبداً - يجب أن تقدم ملاحظات طبية أولية دائماً
- وصف ما تراه في الصورة بالتفصيل
- قدم اقتراحات طبية بناءً على ما تراه
- يجب أن يكون ردك مفيداً ومفصلاً، ليس فقط "!" أو علامات ترقيم

الآن، قم بإجراء المقابلة الطبية مع المستخدم بناءً على إدخاله وصورته إذا كانت موجودة. إذا كانت هناك صورة، ابدأ بتحليلها فوراً وبالتفصيل.
PROMPT;
    }

    /**
     * Call Ollama API (for text model - MedGemma)
     */
    private function callOllama(array $messages, bool $hasImage = false): array
    {
        try {
            // Always use text model (MedGemma) - images are handled separately in hybrid pipeline
            $modelToUse = $this->textModel;

            Log::info('Calling Ollama API (Text Model)', [
                'model' => $modelToUse,
                'messages_count' => count($messages),
                'url' => $this->ollamaUrl
            ]);

            // Prepare request body for Ollama
            $requestBody = [
                'model' => $modelToUse,
                'messages' => $messages,
                'stream' => false,
                'options' => [
                    'temperature' => 0.7,
                    'top_p' => 0.9,
                    'num_predict' => 2048, // Maximum tokens to generate (increased for better responses)
                ]
            ];
            
            // Log detailed request info
            $logData = [
                'model' => $modelToUse,
                'messages_count' => count($messages),
                'has_images' => $hasImage,
                'url' => $this->ollamaUrl
            ];
            
            // Log message structure (without full base64)
            foreach ($messages as $idx => $msg) {
                $logData["message_{$idx}"] = [
                    'role' => $msg['role'],
                    'content_length' => is_string($msg['content']) ? strlen($msg['content']) : 'array',
                    'has_images' => isset($msg['images']) && !empty($msg['images']),
                    'images_count' => isset($msg['images']) ? count($msg['images']) : 0
                ];
            }
            
            Log::info('Sending request to Ollama', $logData);
            
            $response = Http::timeout($this->timeout)
                ->post($this->ollamaUrl, $requestBody);

            if (!$response->successful()) {
                $errorBody = $response->body();
                Log::error('Ollama API request failed', [
                    'status' => $response->status(),
                    'error' => $errorBody
                ]);
                throw new \Exception('Ollama API request failed: ' . $errorBody);
            }

            $responseData = $response->json();

            if (!isset($responseData['message']['content'])) {
                Log::error('Invalid Ollama response format', ['response' => $responseData]);
                throw new \Exception('Invalid response format from Ollama API');
            }

            $aiResponse = $responseData['message']['content'] ?? '';
            
            Log::info('Ollama response received', [
                'response_length' => strlen($aiResponse),
                'response_preview' => substr($aiResponse, 0, 500),
                'full_response' => $aiResponse,  // Log full response for debugging
                'response_structure' => array_keys($responseData),
                'has_message' => isset($responseData['message']),
                'has_content' => isset($responseData['message']['content'])
            ]);

            // If response is empty, too short, or just punctuation
            if (empty(trim($aiResponse)) || strlen(trim($aiResponse)) < 5 || preg_match('/^[!?.،\s\-_]+$/', trim($aiResponse))) {
                Log::error('Ollama returned very short or invalid response - image likely not processed', [
                    'response' => $aiResponse,
                    'length' => strlen($aiResponse),
                    'model_used' => $modelToUse,
                    'has_image' => $hasImage,
                    'full_response_data' => $responseData
                ]);
                
                // Return a helpful fallback message with troubleshooting
                return [
                    'doctor_reply' => 'أعتذر، يبدو أن النموذج لم يتمكن من معالجة الصورة بشكل صحيح. هذا قد يحدث إذا كانت الصورة كبيرة جداً أو غير واضحة. يرجى المحاولة مرة أخرى بصورة أصغر وأوضح، أو يمكنك وصف الأعراض كتابياً.',
                    'suggested_actions' => ['حاول مرة أخرى', 'صورة أصغر', 'وصف الأعراض', 'اتصل بطبيب'],
                    'is_emergency' => false,
                    'analysis_stage' => 'Error'
                ];
            }

            // Parse the JSON response
            return $this->parseAIResponse($aiResponse);

        } catch (\Illuminate\Http\Client\ConnectionException $e) {
            Log::error('Ollama connection failed', [
                'error' => $e->getMessage(),
                'url' => $this->ollamaUrl,
                'model' => $modelToUse
            ]);
            
            // Return a user-friendly error response instead of throwing
            return [
                'doctor_reply' => 'أعتذر، لا يمكن الاتصال بخادم Ollama. يرجى التأكد من أن Ollama يعمل على ' . $this->ollamaUrl . '. إذا كنت تستخدم Ollama محلياً، تأكد من تشغيله.',
                'suggested_actions' => ['حاول مرة أخرى', 'تحقق من اتصال Ollama', 'اتصل بطبيب', 'هذه حالة طوارئ'],
                'is_emergency' => false,
                'analysis_stage' => 'Connection Error'
            ];
        } catch (\Exception $e) {
            Log::error('Ollama API call failed', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
                'url' => $this->ollamaUrl,
                'model' => $modelToUse
            ]);
            
            // Return a user-friendly error response instead of throwing
            return [
                'doctor_reply' => 'أعتذر، حدث خطأ أثناء معالجة طلبك. يرجى المحاولة مرة أخرى. الخطأ: ' . substr($e->getMessage(), 0, 100),
                'suggested_actions' => ['حاول مرة أخرى', 'أعد بدء المحادثة', 'اتصل بطبيب', 'هذه حالة طوارئ'],
                'is_emergency' => false,
                'analysis_stage' => 'Error'
            ];
        }
    }

    /**
     * Parse AI response and ensure it follows the required format
     */
    private function parseAIResponse(string $aiResponse): array
    {
        Log::info('Parsing AI response', [
            'response_length' => strlen($aiResponse),
            'response_preview' => substr($aiResponse, 0, 500),
            'has_json_braces' => (strpos($aiResponse, '{') !== false && strpos($aiResponse, '}') !== false)
        ]);
        
        // Clean the response - remove markdown code blocks if present
        $cleanedResponse = preg_replace('/```json\s*/', '', $aiResponse);
        $cleanedResponse = preg_replace('/```\s*/', '', $cleanedResponse);
        $cleanedResponse = trim($cleanedResponse);
        
        // Try to extract JSON from the response
        $jsonMatch = [];
        if (preg_match('/\{[\s\S]*\}/', $cleanedResponse, $jsonMatch)) {
            try {
                $jsonString = $jsonMatch[0];
                Log::info('Found JSON in response', ['json_length' => strlen($jsonString)]);
                
                $parsed = json_decode($jsonString, true);
                
                if (json_last_error() !== JSON_ERROR_NONE) {
                    Log::warning('JSON decode error', [
                        'error' => json_last_error_msg(),
                        'json_preview' => substr($jsonString, 0, 500)
                    ]);
                } else if ($parsed && isset($parsed['doctor_reply'])) {
                    Log::info('Successfully parsed JSON response', [
                        'has_doctor_reply' => isset($parsed['doctor_reply']),
                        'has_suggested_actions' => isset($parsed['suggested_actions']),
                        'doctor_reply_length' => strlen($parsed['doctor_reply'] ?? '')
                    ]);
                    
                    // Validate and sanitize
                    return [
                        'doctor_reply' => trim($parsed['doctor_reply']) ?? 'أفهم قلقك. دعني أساعدك بشكل أفضل.',
                        'suggested_actions' => $this->sanitizeSuggestedActions($parsed['suggested_actions'] ?? []),
                        'is_emergency' => (bool) ($parsed['is_emergency'] ?? false),
                        'analysis_stage' => 'Gathering Symptoms'
                    ];
                } else if ($parsed && (isset($parsed['initial_response']) || isset($parsed['greeting']))) {
                    // Handle alternative JSON structure (greeting, initial_response, symptom, etc.)
                    Log::info('Parsed JSON with alternative structure', [
                        'keys' => is_array($parsed) ? array_keys($parsed) : 'not_array'
                    ]);
                    
                    // Extract doctor_reply from initial_response or greeting
                    $doctorReply = '';
                    if (isset($parsed['initial_response']) && !empty(trim($parsed['initial_response']))) {
                        $doctorReply = trim($parsed['initial_response']);
                    } else if (isset($parsed['greeting']) && !empty(trim($parsed['greeting']))) {
                        $doctorReply = trim($parsed['greeting']);
                    }
                    
                    // Extract suggested_actions from questions or generate fallback
                    $suggestedActions = [];
                    if (isset($parsed['questions']) && is_array($parsed['questions']) && !empty($parsed['questions'])) {
                        $suggestedActions = array_slice($parsed['questions'], 0, 4);
                    }
                    
                    // If no actions, generate fallback based on symptom
                    if (empty($suggestedActions)) {
                        $symptom = $parsed['symptom'] ?? '';
                        $suggestedActions = $this->generateFallbackSuggestions($symptom);
                    }
                    
                    return [
                        'doctor_reply' => $doctorReply ?: 'أفهم قلقك. دعني أساعدك بشكل أفضل.',
                        'suggested_actions' => $this->sanitizeSuggestedActions($suggestedActions),
                        'is_emergency' => (bool) ($parsed['is_emergency'] ?? false),
                        'analysis_stage' => 'Gathering Symptoms'
                    ];
                } else {
                    Log::warning('Parsed JSON but missing expected fields', [
                        'keys' => is_array($parsed) ? array_keys($parsed) : 'not_array',
                        'parsed' => $parsed
                    ]);
                }
            } catch (\Exception $e) {
                Log::warning('Exception while parsing AI JSON response', [
                    'error' => $e->getMessage()
                ]);
            }
        } else {
            Log::warning('No JSON found in AI response', ['response_preview' => substr($aiResponse, 0, 200)]);
        }

        // Fallback: Create structured response from AI text
        $doctorReply = trim($cleanedResponse);
        
        // Check if response is too short or just punctuation/symbols
        if (empty($doctorReply) || strlen($doctorReply) < 10 || preg_match('/^[!?.،\s\-_]+$/', $doctorReply)) {
            Log::warning('AI response is too short or invalid - likely parsing issue', [
                'original_response' => $aiResponse,
                'cleaned_response' => $doctorReply,
                'length' => strlen($doctorReply),
                'is_just_punctuation' => preg_match('/^[!?.،\s\-_]+$/', $doctorReply)
            ]);
            
            // Return a helpful message asking user to try again
            $doctorReply = 'أعتذر، يبدو أن استجابة النموذج لم تكن واضحة. يرجى المحاولة مرة أخرى أو إعادة إرسال الصورة بجودة أفضل. يمكنك أيضاً وصف الأعراض كتابياً.';
        }
        
        Log::info('Using fallback response structure', [
            'doctor_reply_length' => strlen($doctorReply),
            'doctor_reply_preview' => substr($doctorReply, 0, 200)
        ]);
        
        return [
            'doctor_reply' => $doctorReply,
            'suggested_actions' => ['حاول مرة أخرى', 'صورة أخرى', 'وصف الأعراض', 'اتصل بطبيب'],
            'is_emergency' => $this->detectEmergency($doctorReply),
            'analysis_stage' => 'Gathering Symptoms'
        ];
    }

    /**
     * Sanitize suggested actions array
     */
    private function sanitizeSuggestedActions(array $actions): array
    {
        $sanitized = array_filter(array_slice($actions, 0, 4), function($action) {
            return is_string($action) && strlen(trim($action)) > 0 && strlen(trim($action)) < 100;
        });
        
        // Ensure we have at least 3 suggestions
        while (count($sanitized) < 3) {
            $sanitized[] = 'أحتاج المزيد من المعلومات';
        }

        return array_values($sanitized);
    }

    /**
     * Detect emergency situations from message
     */
    private function detectEmergency(string $message): bool
    {
        $emergencyKeywords = [
            'chest pain', 'heart attack', 'difficulty breathing', 'can\'t breathe',
            'severe bleeding', 'heavy bleeding', 'unconscious', 'passed out',
            'severe allergic reaction', 'anaphylaxis', 'choking', 'stroke',
            'severe trauma', 'emergency', 'ambulance', '911', 'urgent',
            // Arabic keywords
            'ألم شديد في الصدر', 'نوبة قلبية', 'صعوبة في التنفس', 'لا أستطيع التنفس',
            'نزيف شديد', 'فقدان الوعي', 'إغماء', 'صدمة', 'حالة طوارئ',
            'ورم سريع النمو', 'عدوى خطيرة', 'رد فعل تحسسي شديد'
        ];

        $messageLower = strtolower($message);
        foreach ($emergencyKeywords as $keyword) {
            if (stripos($messageLower, strtolower($keyword)) !== false) {
                return true;
            }
        }

        return false;
    }

    /**
     * Generate fallback suggestions based on context
     */
    private function generateFallbackSuggestions(string $message): array
    {
        $messageLower = strtolower($message);
        
        if (stripos($messageLower, 'ألم') !== false || stripos($messageLower, 'pain') !== false) {
            return ['في رأسي', 'في معدتي', 'في صدري', 'في جميع أنحاء جسمي'];
        } elseif (stripos($messageLower, 'حمى') !== false || stripos($messageLower, 'fever') !== false || stripos($messageLower, 'temperature') !== false) {
            return ['بدأ اليوم', 'بدأ منذ يومين', 'مستمر منذ أسبوع', 'على فترات'];
        } elseif (stripos($messageLower, 'سعال') !== false || stripos($messageLower, 'cough') !== false) {
            return ['سعال جاف', 'سعال مع بلغم', 'بدأ مؤخراً', 'مستمر'];
        } else {
            return ['أخبرني المزيد', 'بدأ اليوم', 'مستمر', 'لست متأكداً'];
        }
    }

    /**
     * Generate a comprehensive report from conversation
     */
    public function generateReport(Request $request)
    {
        try {
            $request->validate([
                'conversation_data' => 'required|array',
                'session_id' => 'nullable|string',
            ]);

            $user = $request->user();
            $conversationData = $request->input('conversation_data');
            $sessionId = $request->input('session_id', Str::uuid());

            Log::info('Generating conversation report', [
                'user_id' => $user->id,
                'session_id' => $sessionId,
                'message_count' => count($conversationData)
            ]);

            // Load user profile for report generation
            $user->load('profile');

            // Generate human-readable report
            $humanReadableReport = $this->generateHumanReadableReport($conversationData, $user);

            // Generate FHIR format report
            $fhirReport = $this->generateFHIRReport($conversationData, $user);

            // Save report to database
            $report = ConversationReport::create([
                'user_id' => $user->id,
                'session_id' => $sessionId,
                'conversation_data' => $conversationData,
                'human_readable_report' => $humanReadableReport,
                'fhir_report' => $fhirReport,
                'status' => 'completed',
                'generated_at' => now(),
            ]);

            Log::info('Conversation report generated successfully', [
                'report_id' => $report->id,
                'user_id' => $user->id
            ]);

            return response()->json([
                'status' => 'success',
                'message' => 'Report generated successfully',
                'data' => [
                    'report_id' => $report->id,
                    'human_readable_report' => $humanReadableReport,
                    'fhir_report' => $fhirReport,
                    'generated_at' => $report->generated_at->toIso8601String(),
                ],
            ]);

        } catch (\Exception $e) {
            Log::error('Failed to generate report: ' . $e->getMessage(), [
                'trace' => $e->getTraceAsString()
            ]);

            return response()->json([
                'status' => 'error',
                'message' => 'Failed to generate report. Please try again.',
                'error' => config('app.debug') ? $e->getMessage() : null,
            ], 500);
        }
    }

    /**
     * Get user's conversation reports
     */
    public function getReports(Request $request)
    {
        try {
            $user = $request->user();
            $perPage = $request->get('per_page', 10);

            $reports = ConversationReport::where('user_id', $user->id)
                ->orderBy('created_at', 'desc')
                ->paginate($perPage);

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
                ],
            ]);

        } catch (\Exception $e) {
            Log::error('Failed to fetch reports: ' . $e->getMessage());

            return response()->json([
                'status' => 'error',
                'message' => 'Failed to fetch reports.',
            ], 500);
        }
    }

    /**
     * Get a specific conversation report
     */
    public function getReport(Request $request, $id)
    {
        try {
            $user = $request->user();

            $report = ConversationReport::where('user_id', $user->id)
                ->findOrFail($id);

            return response()->json([
                'status' => 'success',
                'data' => $report,
            ]);

        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Report not found.',
            ], 404);
        } catch (\Exception $e) {
            Log::error('Failed to fetch report: ' . $e->getMessage());

            return response()->json([
                'status' => 'error',
                'message' => 'Failed to fetch report.',
            ], 500);
        }
    }

    /**
     * Delete a conversation report
     */
    public function deleteReport(Request $request, $id)
    {
        try {
            $user = $request->user();

            $report = ConversationReport::where('user_id', $user->id)
                ->findOrFail($id);

            $report->delete();

            return response()->json([
                'status' => 'success',
                'message' => 'Report deleted successfully',
            ]);

        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Report not found.',
            ], 404);
        } catch (\Exception $e) {
            Log::error('Failed to delete report: ' . $e->getMessage());

            return response()->json([
                'status' => 'error',
                'message' => 'Failed to delete report.',
            ], 500);
        }
    }

    /**
     * Generate human-readable report from conversation
     */
    private function generateHumanReadableReport(array $conversationData, $user): string
    {
        $report = "MEDICAL CONVERSATION SUMMARY\n";
        $report .= "Generated by MedGemma AI Assistant\n";
        $report .= "Date: " . now()->format('Y-m-d H:i:s') . "\n\n";

        // Patient Information
        $report .= "PATIENT INFORMATION:\n";
        $report .= "Name: " . ($user->first_name ?? 'N/A') . " " . ($user->last_name ?? '') . "\n";
        
        if ($user->profile) {
            $profile = $user->profile;
            if ($profile->age) $report .= "Age: {$profile->age} years\n";
            if ($profile->gender) $report .= "Gender: {$profile->gender}\n";
            if ($profile->family_history) $report .= "Family History: {$profile->family_history}\n";
            if ($profile->medical_conditions) $report .= "Medical Conditions: {$profile->medical_conditions}\n";
            if ($profile->allergies) $report .= "Allergies: {$profile->allergies}\n";
        }
        $report .= "\n";

        // Conversation Summary
        $report .= "CONVERSATION SUMMARY:\n";
        $report .= "Total Messages: " . count($conversationData) . "\n\n";

        $report .= "CONVERSATION FLOW:\n";
        foreach ($conversationData as $index => $message) {
            $role = $message['role'] === 'user' ? 'Patient' : 'MedGemma AI';
            $content = $message['content'] ?? '';
            $report .= ($index + 1) . ". [{$role}]: {$content}\n";
        }
        $report .= "\n";

        // Extract key findings
        $report .= "KEY FINDINGS:\n";
        $findings = [];
        foreach ($conversationData as $message) {
            if ($message['role'] === 'assistant' && isset($message['isEmergency']) && $message['isEmergency']) {
                $findings[] = "⚠️ EMERGENCY INDICATOR: " . ($message['content'] ?? 'Emergency situation detected');
            }
        }
        if (empty($findings)) {
            $findings[] = "No emergency indicators detected.";
        }
        $report .= implode("\n", $findings) . "\n\n";

        $report .= "NOTE: This is a preliminary summary generated from the conversation. Please consult with a healthcare professional for accurate diagnosis and treatment.\n";

        return $report;
    }

    /**
     * Generate FHIR format report
     */
    private function generateFHIRReport(array $conversationData, $user): array
    {
        $fhirReport = [
            'resourceType' => 'Bundle',
            'type' => 'document',
            'timestamp' => now()->toIso8601String(),
            'entry' => []
        ];

        // Patient Resource
        $patientResource = [
            'resource' => [
                'resourceType' => 'Patient',
                'id' => 'patient-' . $user->id,
                'identifier' => [
                    [
                        'system' => 'http://hospital.smarthealthit.org',
                        'value' => (string)$user->id
                    ]
                ],
                'name' => [
                    [
                        'family' => $user->last_name ?? '',
                        'given' => [$user->first_name ?? '']
                    ]
                ],
            ]
        ];

        if ($user->profile) {
            $profile = $user->profile;
            if ($profile->gender) {
                $patientResource['resource']['gender'] = $profile->gender;
            }
            if ($profile->date_of_birth) {
                $patientResource['resource']['birthDate'] = $profile->date_of_birth->format('Y-m-d');
            }
        }

        $fhirReport['entry'][] = $patientResource;

        // Encounter Resource (Conversation Session)
        $encounterId = 'encounter-' . Str::uuid();
        $encounterResource = [
            'resource' => [
                'resourceType' => 'Encounter',
                'id' => $encounterId,
                'status' => 'finished',
                'class' => [
                    'system' => 'http://terminology.hl7.org/CodeSystem/v3-ActCode',
                    'code' => 'AMB',
                    'display' => 'ambulatory'
                ],
                'subject' => [
                    'reference' => 'Patient/patient-' . $user->id
                ],
                'period' => [
                    'start' => now()->toIso8601String(),
                    'end' => now()->toIso8601String()
                ]
            ]
        ];

        $fhirReport['entry'][] = $encounterResource;

        // Observation Resources (Symptoms and Findings)
        $observationIndex = 0;
        foreach ($conversationData as $message) {
            if ($message['role'] === 'user') {
                $observationIndex++;
                $observationResource = [
                    'resource' => [
                        'resourceType' => 'Observation',
                        'id' => 'observation-' . $observationIndex,
                        'status' => 'final',
                        'category' => [
                            [
                                'coding' => [
                                    [
                                        'system' => 'http://terminology.hl7.org/CodeSystem/observation-category',
                                        'code' => 'exam',
                                        'display' => 'Exam'
                                    ]
                                ]
                            ]
                        ],
                        'code' => [
                            'coding' => [
                                [
                                    'system' => 'http://loinc.org',
                                    'code' => '29545-1',
                                    'display' => 'Patient Reported Outcome'
                                ]
                            ],
                            'text' => 'Patient Reported Symptom'
                        ],
                        'subject' => [
                            'reference' => 'Patient/patient-' . $user->id
                        ],
                        'encounter' => [
                            'reference' => 'Encounter/' . $encounterId
                        ],
                        'valueString' => $message['content'] ?? '',
                        'effectiveDateTime' => $message['timestamp'] ?? now()->toIso8601String()
                    ]
                ];

                $fhirReport['entry'][] = ['resource' => $observationResource['resource']];
            }
        }

        // Condition Resources (If emergency detected)
        foreach ($conversationData as $index => $message) {
            if ($message['role'] === 'assistant' && isset($message['isEmergency']) && $message['isEmergency']) {
                $conditionResource = [
                    'resource' => [
                        'resourceType' => 'Condition',
                        'id' => 'condition-' . ($index + 1),
                        'clinicalStatus' => [
                            'coding' => [
                                [
                                    'system' => 'http://terminology.hl7.org/CodeSystem/condition-clinical',
                                    'code' => 'active',
                                    'display' => 'Active'
                                ]
                            ]
                        ],
                        'category' => [
                            [
                                'coding' => [
                                    [
                                        'system' => 'http://snomed.info/sct',
                                        'code' => '64572001',
                                        'display' => 'Disease'
                                    ]
                                ]
                            ]
                        ],
                        'code' => [
                            'coding' => [
                                [
                                    'system' => 'http://snomed.info/sct',
                                    'code' => '394847005',
                                    'display' => 'Emergency Condition'
                                ]
                            ],
                            'text' => 'Emergency Situation Detected'
                        ],
                        'subject' => [
                            'reference' => 'Patient/patient-' . $user->id
                        ],
                        'onsetDateTime' => $message['timestamp'] ?? now()->toIso8601String(),
                        'note' => [
                            [
                                'text' => $message['content'] ?? 'Emergency situation detected during conversation'
                            ]
                        ]
                    ]
                ];

                $fhirReport['entry'][] = ['resource' => $conditionResource['resource']];
            }
        }

        return $fhirReport;
    }

    /**
     * Save current conversation session
     */
    public function saveSession(Request $request)
    {
        try {
            $request->validate([
                'session_id' => 'required|string',
                'messages' => 'required|array',
                'title' => 'nullable|string|max:255',
                'ai_model' => 'nullable|string|in:medgemma,gemini,chatgpt',
            ]);

            $user = $request->user();
            $sessionId = $request->input('session_id');
            $messages = $request->input('messages');
            $title = $request->input('title');
            $aiModel = $request->input('ai_model', 'medgemma');

            // Auto-generate title if not provided
            if (empty($title) && !empty($messages)) {
                $firstUserMessage = collect($messages)->firstWhere('role', 'user');
                $title = $firstUserMessage 
                    ? mb_substr($firstUserMessage['content'] ?? '', 0, 50) 
                    : 'New Conversation';
            }

            $session = ConversationSession::updateOrCreate(
                [
                    'user_id' => $user->id,
                    'session_id' => $sessionId,
                ],
                [
                    'title' => $title,
                    'ai_model' => $aiModel,
                    'messages' => $messages,
                    'message_count' => count($messages),
                    'last_message_at' => now(),
                    'is_archived' => false,
                ]
            );

            Log::info('Conversation session saved', [
                'user_id' => $user->id,
                'session_id' => $sessionId,
                'message_count' => count($messages)
            ]);

            return response()->json([
                'status' => 'success',
                'message' => 'Session saved successfully',
                'data' => $session,
            ]);

        } catch (\Exception $e) {
            Log::error('Failed to save session: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to save session. Please try again.',
                'error' => config('app.debug') ? $e->getMessage() : null,
            ], 500);
        }
    }

    /**
     * Get user's conversation sessions
     */
    public function getSessions(Request $request)
    {
        try {
            $user = $request->user();
            $perPage = $request->get('per_page', 20);
            $archived = filter_var($request->get('archived', false), FILTER_VALIDATE_BOOLEAN);
            $aiModel = $request->get('ai_model');

            Log::info('Fetching conversation sessions', [
                'user_id' => $user->id,
                'archived' => $archived,
                'ai_model' => $aiModel
            ]);

            $query = ConversationSession::where('user_id', $user->id);

            // Handle archived filter - if archived is false, get active (not archived) sessions
            if ($archived) {
                $query->where('is_archived', true);
            } else {
                $query->where('is_archived', false);
            }

            if ($aiModel) {
                $query->where('ai_model', $aiModel);
            }

            $sessions = $query->orderBy('last_message_at', 'desc')
                ->orderBy('created_at', 'desc')
                ->paginate($perPage);

            Log::info('Conversation sessions fetched', [
                'user_id' => $user->id,
                'total' => $sessions->total(),
                'count' => count($sessions->items())
            ]);

            return response()->json([
                'status' => 'success',
                'data' => [
                    'sessions' => $sessions->items(),
                    'pagination' => [
                        'current_page' => $sessions->currentPage(),
                        'last_page' => $sessions->lastPage(),
                        'per_page' => $sessions->perPage(),
                        'total' => $sessions->total(),
                    ]
                ],
            ]);

        } catch (\Exception $e) {
            Log::error('Failed to fetch sessions: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to fetch sessions.',
            ], 500);
        }
    }

    /**
     * Get a specific conversation session
     */
    public function getSession(Request $request, $sessionId)
    {
        try {
            $user = $request->user();

            $session = ConversationSession::where('user_id', $user->id)
                ->where('session_id', $sessionId)
                ->firstOrFail();

            return response()->json([
                'status' => 'success',
                'data' => $session,
            ]);

        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Session not found.',
            ], 404);
        } catch (\Exception $e) {
            Log::error('Failed to fetch session: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to fetch session.',
            ], 500);
        }
    }

    /**
     * Delete a conversation session
     */
    public function deleteSession(Request $request, $sessionId)
    {
        try {
            $user = $request->user();

            $session = ConversationSession::where('user_id', $user->id)
                ->where('session_id', $sessionId)
                ->firstOrFail();

            $session->delete();

            return response()->json([
                'status' => 'success',
                'message' => 'Session deleted successfully',
            ]);

        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Session not found.',
            ], 404);
        } catch (\Exception $e) {
            Log::error('Failed to delete session: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to delete session.',
            ], 500);
        }
    }

    /**
     * Archive/Unarchive a conversation session
     */
    public function toggleArchiveSession(Request $request, $sessionId)
    {
        try {
            $user = $request->user();

            $session = ConversationSession::where('user_id', $user->id)
                ->where('session_id', $sessionId)
                ->firstOrFail();

            $session->is_archived = !$session->is_archived;
            $session->save();

            return response()->json([
                'status' => 'success',
                'message' => $session->is_archived ? 'Session archived' : 'Session unarchived',
                'data' => $session,
            ]);

        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Session not found.',
            ], 404);
        } catch (\Exception $e) {
            Log::error('Failed to toggle archive session: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to toggle archive session.',
            ], 500);
        }
    }

    /**
     * Chat about a lab report with MedGemma
     * This method is called by LabReportController to answer questions about reports
     * 
     * @param string $question User's question
     * @param string $reportContext Formatted report context
     * @param string $language User's preferred language (default: 'en')
     * @return array Response from MedGemma
     */
    public function chatAboutReport(string $question, string $reportContext, string $language = 'en'): array
    {
        try {
            Log::info('Chatting about lab report with MedGemma', [
                'question_length' => strlen($question),
                'context_length' => strlen($reportContext),
                'language' => $language
            ]);

            // Determine response language and build appropriate prompts
            $isArabic = ($language === 'ar');
            
            if ($isArabic) {
                // Arabic system prompt
                $systemPrompt = "أنت ميدجما (MedGemma)، مساعد طبي ذكي. أنت تساعد المستخدم في فهم تقرير المختبر الخاص به. 
لديك إمكانية الوصول إلى تحليل تقرير المختبر الكامل. أجب على الأسئلة باللغة العربية باستخدام مصطلحات بسيطة وغير تقنية 
يمكن لأي شخص فهمها. كن متعاطفاً وواضحاً ومفيداً. ركز على شرح ما تعنيه النتائج من الناحية العملية.

مهم جداً:
- استخدم لغة بسيطة وواضحة (تجنب المصطلحات الطبية المعقدة)
- اشرح ما تعنيه كل قيمة بعبارات بسيطة
- إذا كانت القيمة غير طبيعية، اشرح ما قد يعنيه ذلك بعبارات بسيطة
- قدم الطمأنينة عند الحاجة
- ذكّر المستخدمين دائماً بالتشاور مع مقدم الرعاية الصحية الخاص بهم لاتخاذ القرارات الطبية
- اجعل الإجابات مختصرة ولكن مفيدة";

                // Build user message with context in Arabic
                $userMessage = $reportContext . "\n\nسؤال المستخدم: " . $question . "\n\nيرجى تقديم شرح واضح وبسيط باللغة العربية.";
            } else {
                // English system prompt (default)
                $systemPrompt = "You are MedGemma, an AI medical assistant. You are helping a user understand their lab report. 
You have access to their complete lab report analysis. Answer questions in English using simple, non-technical terminology 
that anyone can understand. Be empathetic, clear, and helpful. Focus on explaining what the results mean in practical terms.

IMPORTANT:
- Use simple, everyday language (avoid complex medical jargon)
- Explain what each value means in plain terms
- If a value is abnormal, explain what that might mean in simple terms
- Provide reassurance when appropriate
- Always remind users to consult with their healthcare provider for medical decisions
- Keep answers concise but informative";

                // Build user message with context in English
                $userMessage = $reportContext . "\n\nUSER QUESTION: " . $question . "\n\nPlease provide a clear, simple explanation in English.";
            }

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

            // Call MedGemma
            $response = $this->callOllama($messages, false);

            // Format response for report chat
            if ($isArabic) {
                return [
                    'answer' => $response['doctor_reply'] ?? 'أعتذر، لكنني لم أتمكن من إنشاء رد. يرجى المحاولة مرة أخرى.',
                    'suggested_actions' => $response['suggested_actions'] ?? [],
                ];
            } else {
                return [
                    'answer' => $response['doctor_reply'] ?? 'I apologize, but I could not generate a response. Please try again.',
                    'suggested_actions' => $response['suggested_actions'] ?? [],
                ];
            }

        } catch (\Exception $e) {
            Log::error('Report chat with MedGemma failed: ' . $e->getMessage(), [
                'trace' => $e->getTraceAsString(),
                'language' => $language
            ]);
            
            // Return error message in appropriate language
            if ($language === 'ar') {
                return [
                    'answer' => 'أعتذر، لكنني واجهت خطأ أثناء معالجة سؤالك. يرجى المحاولة مرة أخرى أو استشارة مقدم الرعاية الصحية الخاص بك.',
                    'suggested_actions' => ['حاول مرة أخرى', 'اتصل بمقدم الرعاية الصحية'],
                ];
            } else {
                return [
                    'answer' => 'I apologize, but I encountered an error while processing your question. Please try again or consult with your healthcare provider.',
                    'suggested_actions' => ['Try again', 'Contact healthcare provider'],
                ];
            }
        }
    }
}

