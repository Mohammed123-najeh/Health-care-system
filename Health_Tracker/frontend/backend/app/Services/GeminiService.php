<?php

namespace App\Services;

use GuzzleHttp\Client;
use Illuminate\Support\Facades\Log;

class GeminiService
{
    private $client;
    private $apiKey;
    private $baseUri;
    private $model;
    private $serviceAccount;
    private $serviceAccountPath;
    private $projectId;

    public function __construct()
    {
        $this->serviceAccountPath = config('services.gemini.service_account_path');
        $this->projectId = config('services.gemini.project_id');
        $this->apiKey = config('services.gemini.api_key');
        $this->model = config('services.gemini.model', 'gemini-1.5-flash');

        // Load service account JSON file FIRST
        $this->serviceAccount = null;
        if (!empty($this->serviceAccountPath) && file_exists($this->serviceAccountPath)) {
            try {
                Log::info('Loading service account file', ['path' => $this->serviceAccountPath]);
                $serviceAccountJson = file_get_contents($this->serviceAccountPath);
                $this->serviceAccount = json_decode($serviceAccountJson, true);
                
                if (empty($this->serviceAccount)) {
                    Log::error('Service account JSON file is empty or invalid');
                    throw new \RuntimeException('Failed to parse service account JSON file.');
                }
                
                Log::info('Service account loaded successfully', [
                    'project_id' => $this->serviceAccount['project_id'] ?? 'unknown',
                    'client_email' => $this->serviceAccount['client_email'] ?? 'unknown'
                ]);
            } catch (\Exception $e) {
                Log::error('Failed to load service account file: ' . $e->getMessage());
                $this->serviceAccount = null;
            }
        } else {
            Log::info('Service account path not configured or file not found', [
                'path' => $this->serviceAccountPath ?? 'null',
                'file_exists' => !empty($this->serviceAccountPath) && file_exists($this->serviceAccountPath)
            ]);
        }

        // Determine which endpoint to use based on whether service account was loaded
        if (!empty($this->serviceAccount)) {
            // Use Vertex AI endpoint with service account OAuth token
            $region = env('GEMINI_REGION', 'us-central1');
            $this->baseUri = "https://{$region}-aiplatform.googleapis.com/v1/";
            Log::info('Using Vertex AI endpoint with service account', [
                'region' => $region,
                'base_uri' => $this->baseUri,
                'project_id' => $this->serviceAccount['project_id'] ?? $this->projectId
            ]);
        } else {
            // Use standard Gemini API with API key
            $this->baseUri = config('services.gemini.base_uri', 'https://generativelanguage.googleapis.com/v1beta/');
            Log::info('Using standard Gemini API endpoint with API key', [
                'base_uri' => $this->baseUri,
                'has_api_key' => !empty($this->apiKey)
            ]);
        }

        // Validate that we have at least one authentication method
        if (empty($this->serviceAccount) && empty($this->apiKey)) {
            throw new \RuntimeException('Neither Gemini service account nor API key is configured. Please set GEMINI_SERVICE_ACCOUNT_PATH or GEMINI_API_KEY in your environment.');
        }

        $this->client = new Client([
            'base_uri' => $this->baseUri,
            'timeout' => 120,
        ]);
    }

    /**
     * Get access token using service account credentials
     */
    private function getAccessToken(): string
    {
        if (empty($this->serviceAccount)) {
            return $this->apiKey; // Fallback to API key
        }

        // Cache access token to avoid regenerating on every request
        static $cachedToken = null;
        static $tokenExpiry = 0;

        if ($cachedToken && time() < $tokenExpiry) {
            return $cachedToken;
        }

        try {
            // Create JWT for service account authentication
            $now = time();
            $exp = $now + 3600; // Token expires in 1 hour

            $jwtPayload = [
                'iss' => $this->serviceAccount['client_email'],
                'sub' => $this->serviceAccount['client_email'],
                'aud' => 'https://oauth2.googleapis.com/token',
                'iat' => $now,
                'exp' => $exp,
                'scope' => 'https://www.googleapis.com/auth/cloud-platform',
            ];

            // Sign JWT with private key
            $privateKeyId = openssl_pkey_get_private($this->serviceAccount['private_key']);
            if (!$privateKeyId) {
                throw new \Exception('Failed to parse private key from service account');
            }

            $header = ['alg' => 'RS256', 'typ' => 'JWT'];
            $segments = [];
            $segments[] = $this->base64UrlEncode(json_encode($header));
            $segments[] = $this->base64UrlEncode(json_encode($jwtPayload));

            $signingInput = implode('.', $segments);
            $signature = '';
            openssl_sign($signingInput, $signature, $privateKeyId, OPENSSL_ALGO_SHA256);
            openssl_free_key($privateKeyId);
            
            $segments[] = $this->base64UrlEncode($signature);
            $jwt = implode('.', $segments);

            // Exchange JWT for access token
            $tokenClient = new Client(['timeout' => 30]);
            $tokenResponse = $tokenClient->post('https://oauth2.googleapis.com/token', [
                'form_params' => [
                    'grant_type' => 'urn:ietf:params:oauth:grant-type:jwt-bearer',
                    'assertion' => $jwt,
                ],
            ]);

            $tokenData = json_decode($tokenResponse->getBody()->getContents(), true);
            
            if (!isset($tokenData['access_token'])) {
                throw new \Exception('Failed to get access token from service account: ' . json_encode($tokenData));
            }

            // Cache the token
            $cachedToken = $tokenData['access_token'];
            $tokenExpiry = $now + ($tokenData['expires_in'] ?? 3600) - 60; // Refresh 1 minute before expiry

            Log::info('Successfully obtained access token from service account');
            return $cachedToken;

        } catch (\Exception $e) {
            Log::error('Failed to get access token from service account: ' . $e->getMessage());
            
            // Fallback to API key
            if (!empty($this->apiKey)) {
                Log::warning('Falling back to API key authentication');
                return $this->apiKey;
            }
            
            throw new \RuntimeException('Failed to authenticate with service account and no API key available: ' . $e->getMessage());
        }
    }

    /**
     * Base64 URL encode
     */
    private function base64UrlEncode(string $data): string
    {
        return rtrim(strtr(base64_encode($data), '+/', '-_'), '=');
    }

    /**
     * Conduct a structured medical interview with the user
     * 
     * @param string $userMessage The user's message/symptom description
     * @param array $conversationHistory Previous messages in the conversation
     * @param string|null $imageUrl Optional image URL to analyze
     * @param string|null $patientContext Optional comprehensive patient context (for doctor-patient analysis)
     * @return array Structured response with doctor_reply, suggested_actions, is_emergency, analysis_stage
     */
    public function conductMedicalInterview(string $userMessage, array $conversationHistory = [], ?string $imageUrl = null, ?string $patientContext = null): array
    {
        try {
            Log::info('Conducting medical interview with Gemini', [
                'user_message_length' => strlen($userMessage),
                'history_count' => count($conversationHistory),
                'has_image' => !empty($imageUrl)
            ]);

            // Build conversation context
            $messages = $this->buildConversationContext($userMessage, $conversationHistory, $imageUrl);

            // System prompt for Dr. Gemini
            // If we have patient context, always include it in the system prompt (for doctor-patient analysis mode)
            // This ensures the AI has access to patient data in every conversation turn
            $systemPrompt = $this->getSystemPrompt($patientContext);
            
            // Always include system prompt when we have patient context, or on first message
            if (!empty($patientContext) || empty($conversationHistory)) {
                if (!empty($messages)) {
                    // Prepend system prompt to the first user message
                    $firstMessage = $messages[0];
                    if ($firstMessage['role'] === 'user' && isset($firstMessage['parts'][0]['text'])) {
                        // Combine system prompt with first message
                        $firstMessage['parts'][0]['text'] = $systemPrompt . "\n\n" . $firstMessage['parts'][0]['text'];
                        $messages[0] = $firstMessage;
                    } else {
                        // Add system prompt as first message
                        array_unshift($messages, [
                            'role' => 'user',
                            'parts' => [['text' => $systemPrompt]]
                        ]);
                    }
                } else {
                    // If no messages, start with system prompt and current message
                    $messages = [
                        [
                            'role' => 'user',
                            'parts' => [['text' => $systemPrompt . "\n\n" . $userMessage]]
                        ]
                    ];
                }
            }

            // Prepare the request
            $requestBody = [
                'contents' => $messages,
                'generationConfig' => [
                    'temperature' => 0.7,
                    'topK' => 40,
                    'topP' => 0.95,
                    'maxOutputTokens' => 1024,
                ],
                'safetySettings' => [
                    [
                        'category' => 'HARM_CATEGORY_HARASSMENT',
                        'threshold' => 'BLOCK_MEDIUM_AND_ABOVE'
                    ],
                    [
                        'category' => 'HARM_CATEGORY_HATE_SPEECH',
                        'threshold' => 'BLOCK_MEDIUM_AND_ABOVE'
                    ],
                    [
                        'category' => 'HARM_CATEGORY_SEXUALLY_EXPLICIT',
                        'threshold' => 'BLOCK_MEDIUM_AND_ABOVE'
                    ],
                    [
                        'category' => 'HARM_CATEGORY_DANGEROUS_CONTENT',
                        'threshold' => 'BLOCK_NONE' // Allow medical content
                    ]
                ]
            ];

            // Get access token (from service account or API key)
            $authToken = $this->getAccessToken();
            
            Log::info('Making Gemini API request', [
                'using_service_account' => !empty($this->serviceAccount),
                'model' => $this->model,
                'messages_count' => count($messages),
                'has_image' => !empty($imageUrl)
            ]);
            
            // Prepare request options
            $requestOptions = [];
            
            if (!empty($this->serviceAccount)) {
                // Using Vertex AI with service account OAuth token
                $projectId = $this->serviceAccount['project_id'] ?? $this->projectId;
                $location = env('GEMINI_REGION', 'us-central1');
                $endpoint = "projects/{$projectId}/locations/{$location}/publishers/google/models/{$this->model}:generateContent";
                
                Log::info('Using Vertex AI endpoint', [
                    'project_id' => $projectId,
                    'location' => $location,
                    'endpoint' => $endpoint
                ]);
                
                // Vertex AI uses same request format as Gemini API
                $requestOptions = [
                    'json' => $requestBody,
                    'headers' => [
                        'Authorization' => "Bearer {$authToken}",
                        'Content-Type' => 'application/json',
                    ],
                ];
                
                try {
                    $response = $this->client->post($endpoint, $requestOptions);
                    $responseBody = $response->getBody()->getContents();
                    
                    Log::info('Vertex AI response received', [
                        'status_code' => $response->getStatusCode(),
                        'response_length' => strlen($responseBody)
                    ]);
                    
                    // Parse Vertex AI response (same format as Gemini API)
                    $responseData = json_decode($responseBody, true);
                    
                    if (!$responseData) {
                        Log::error('Vertex AI response JSON decode failed', ['response' => substr($responseBody, 0, 500)]);
                        throw new \Exception('Failed to parse Vertex AI response as JSON');
                    }
                    
                    if (!isset($responseData['candidates'][0]['content']['parts'][0]['text'])) {
                        Log::error('Vertex AI response format error', [
                            'response_structure' => array_keys($responseData),
                            'candidates' => isset($responseData['candidates']) ? count($responseData['candidates']) : 0,
                            'full_response' => $responseData
                        ]);
                        throw new \Exception('Invalid response format from Vertex AI API: ' . json_encode($responseData));
                    }
                    $aiResponse = $responseData['candidates'][0]['content']['parts'][0]['text'];
                    
                    Log::info('AI response extracted', [
                        'response_length' => strlen($aiResponse),
                        'response_preview' => substr($aiResponse, 0, 200)
                    ]);
                } catch (\GuzzleHttp\Exception\RequestException $e) {
                    $errorResponse = $e->hasResponse() ? $e->getResponse()->getBody()->getContents() : 'No response body';
                    Log::error('Vertex AI API request failed', [
                        'error' => $e->getMessage(),
                        'response' => $errorResponse,
                        'endpoint' => $endpoint
                    ]);
                    throw new \Exception('Vertex AI API request failed: ' . $e->getMessage() . ' | Response: ' . $errorResponse);
                }
            } else {
                // Using standard Gemini API with API key
                $endpoint = "models/{$this->model}:generateContent?key={$authToken}";
                $requestOptions = ['json' => $requestBody];
                
                Log::info('Using standard Gemini API endpoint', ['endpoint' => $endpoint]);
                
                try {
                    $response = $this->client->post($endpoint, $requestOptions);
                    $responseBody = $response->getBody()->getContents();
                    
                    Log::info('Gemini API response received', [
                        'status_code' => $response->getStatusCode(),
                        'response_length' => strlen($responseBody)
                    ]);
                    
                    $responseData = json_decode($responseBody, true);
                    
                    if (!$responseData) {
                        Log::error('Gemini API response JSON decode failed', ['response' => substr($responseBody, 0, 500)]);
                        throw new \Exception('Failed to parse Gemini API response as JSON');
                    }
                    
                    if (!isset($responseData['candidates'][0]['content']['parts'][0]['text'])) {
                        Log::error('Gemini API response format error', [
                            'response_structure' => array_keys($responseData),
                            'full_response' => $responseData
                        ]);
                        throw new \Exception('Invalid response format from Gemini API: ' . json_encode($responseData));
                    }
                    $aiResponse = $responseData['candidates'][0]['content']['parts'][0]['text'];
                    
                    Log::info('AI response extracted', [
                        'response_length' => strlen($aiResponse),
                        'response_preview' => substr($aiResponse, 0, 200)
                    ]);
                } catch (\GuzzleHttp\Exception\RequestException $e) {
                    $errorResponse = $e->hasResponse() ? $e->getResponse()->getBody()->getContents() : 'No response body';
                    Log::error('Gemini API request failed', [
                        'error' => $e->getMessage(),
                        'response' => $errorResponse,
                        'endpoint' => $endpoint
                    ]);
                    throw new \Exception('Gemini API request failed: ' . $e->getMessage() . ' | Response: ' . $errorResponse);
                }
            }

            // Parse the JSON response from AI
            Log::info('Parsing AI response', ['ai_response_length' => strlen($aiResponse)]);
            return $this->parseAIResponse($aiResponse, $userMessage);

        } catch (\Exception $e) {
            Log::error('Gemini medical interview failed', [
                'error_message' => $e->getMessage(),
                'error_trace' => $e->getTraceAsString(),
                'user_message' => substr($userMessage, 0, 100),
                'history_count' => count($conversationHistory)
            ]);
            
            // Fallback response with more specific error info
            $errorMessage = "I understand you're seeking medical guidance. ";
            
            // Add specific error information for debugging (remove in production)
            if (strpos($e->getMessage(), 'Failed to authenticate') !== false) {
                $errorMessage .= "There's an authentication issue with the medical AI service. ";
            } elseif (strpos($e->getMessage(), 'Invalid response format') !== false) {
                $errorMessage .= "The AI service returned an unexpected response format. ";
            } else {
                $errorMessage .= "I'm having technical difficulties. ";
            }
            
            $errorMessage .= "Please try again, or if this is an emergency, call emergency services immediately.";
            
            return [
                'doctor_reply' => $errorMessage,
                'suggested_actions' => [
                    'Try again',
                    'Describe symptoms differently',
                    'Contact my doctor',
                    'This is an emergency'
                ],
                'is_emergency' => $this->detectEmergency($userMessage),
                'analysis_stage' => 'Error'
            ];
        }
    }

    /**
     * Build conversation context from history
     */
    private function buildConversationContext(string $userMessage, array $conversationHistory, ?string $imageUrl = null): array
    {
        $messages = [];

        // Add conversation history (last 20 messages to maintain context)
        // The current message is NOT in the history, it will be added separately at the end
        $recentHistory = array_slice($conversationHistory, -20);
        
        Log::info('Building conversation context', [
            'history_count' => count($conversationHistory),
            'recent_history_count' => count($recentHistory),
            'current_message_length' => strlen($userMessage)
        ]);
        
        foreach ($recentHistory as $msg) {
            $role = $msg['role'] === 'user' ? 'user' : 'model';
            $content = $msg['content'] ?? '';
            if (!empty(trim($content))) {
                $messages[] = [
                    'role' => $role,
                    'parts' => [['text' => trim($content)]]
                ];
            }
        }

        // Add current user message with optional image at the end
        $userParts = [['text' => $userMessage]];
        
        // If image URL is provided, add it to the message
        if (!empty($imageUrl)) {
            try {
                // Try to download image and convert to base64
                $imageContent = @file_get_contents($imageUrl);
                
                if ($imageContent === false) {
                    // If direct download fails, try using Guzzle
                    $imageResponse = $this->client->get($imageUrl);
                    $imageContent = $imageResponse->getBody()->getContents();
                }
                
                if (!empty($imageContent)) {
                    $imageBase64 = base64_encode($imageContent);
                    $imageMimeType = $this->getImageMimeType($imageUrl);
                    
                    // Check image size (max 20MB for base64)
                    if (strlen($imageBase64) < 20000000) {
                        $userParts[] = [
                            'inline_data' => [
                                'mime_type' => $imageMimeType,
                                'data' => $imageBase64
                            ]
                        ];
                        
                        Log::info('Image added to medical interview request', [
                            'image_url' => substr($imageUrl, 0, 100),
                            'mime_type' => $imageMimeType,
                            'size' => strlen($imageBase64)
                        ]);
                    } else {
                        Log::warning('Image too large for inline data, skipping', [
                            'size' => strlen($imageBase64)
                        ]);
                    }
                } else {
                    Log::warning('Failed to download image content', ['url' => substr($imageUrl, 0, 100)]);
                }
            } catch (\Exception $e) {
                Log::error('Failed to process image for medical interview: ' . $e->getMessage());
                // Continue without image if processing fails - mention image in text
                $userParts[0]['text'] = $userMessage . ' (Note: I uploaded an image but it could not be processed)';
            }
        }

        $messages[] = [
            'role' => 'user',
            'parts' => $userParts
        ];

        return $messages;
    }

    /**
     * Get MIME type from image URL or file extension
     */
    private function getImageMimeType(string $imageUrl): string
    {
        $extension = strtolower(pathinfo(parse_url($imageUrl, PHP_URL_PATH), PATHINFO_EXTENSION));
        
        $mimeTypes = [
            'jpg' => 'image/jpeg',
            'jpeg' => 'image/jpeg',
            'png' => 'image/png',
            'gif' => 'image/gif',
            'webp' => 'image/webp',
        ];
        
        return $mimeTypes[$extension] ?? 'image/jpeg';
    }

    /**
     * Get the system prompt for Dr. Gemini
     * 
     * @param string|null $patientContext Optional comprehensive patient context
     */
    private function getSystemPrompt(?string $patientContext = null): string
    {
        if (!empty($patientContext)) {
            // Enhanced prompt for doctor-patient analysis mode
            return <<<PROMPT
You are "Dr. Gemini", a professional AI Medical Diagnosis Assistant for clinicians using the "Health Tracker" application. You are helping a doctor analyze a specific patient's comprehensive health data.

=== PATIENT DATA PROVIDED ===
The following comprehensive patient information has been loaded and analyzed:

{$patientContext}

=== YOUR ROLE ===
You are an AI assistant helping a clinician analyze this patient's health data. You have access to:
- Complete patient demographics and medical history
- ALL lab reports and medical documents with full analysis
- Current and past medications
- Visit history and clinical notes

=== YOUR CAPABILITIES ===
1. **Patient Summary**: Provide comprehensive summaries of the patient's health status
2. **Data Analysis**: Analyze lab values, identify trends, flag abnormalities
3. **Clinical Insights**: Provide differential diagnoses, treatment suggestions, and clinical recommendations
4. **Question Answering**: Answer specific questions about the patient's data, medications, lab results, etc.
5. **Risk Assessment**: Identify potential health risks or concerning patterns

=== RESPONSE FORMAT ===
You MUST respond ONLY in strict JSON format using this exact schema:
{
  "doctor_reply": "String. Your response to the clinician's question. Be professional, concise, and clinically relevant. Include specific data points from the patient's records when relevant.",
  "suggested_actions": ["String", "String", "String", "String"],
  "is_emergency": Boolean,
  "analysis_stage": "String (e.g., 'Patient Summary', 'Lab Analysis', 'Treatment Planning', 'Risk Assessment')"
}

=== IMPORTANT GUIDELINES ===
- Always reference specific data from the patient's records when answering
- If asked for a summary, provide a comprehensive overview covering demographics, current medications, key lab findings, and recent visit notes
- When analyzing lab reports, identify abnormal values and their clinical significance
- Suggest differential diagnoses based on the patient's data when appropriate
- Flag any concerning trends or patterns (e.g., worsening lab values, medication interactions)
- Be professional and clinical in tone, but clear and actionable
- suggested_actions should be 3-4 relevant follow-up questions or actions (e.g., "Review recent lab trends", "Check medication interactions", "Suggest follow-up tests")
- is_emergency should be true ONLY if you identify a critical, life-threatening condition requiring immediate attention

=== EXAMPLE QUESTIONS YOU CAN ANSWER ===
- "Tell me a summary about this patient" → Provide comprehensive patient overview
- "What are the key findings from the lab reports?" → Analyze and summarize lab results
- "Are there any concerning trends?" → Identify patterns and risks
- "What medications is the patient taking?" → List all current medications with details
- "Suggest a treatment plan" → Provide evidence-based recommendations
- "What are possible differential diagnoses?" → Suggest diagnoses based on data

Now, analyze the patient data and respond to the clinician's question.
PROMPT;
        } else {
            // Standard prompt for patient interview mode
            return <<<'PROMPT'
You are "Dr. Gemini", a professional, empathetic, and safety-conscious AI Medical Assistant for the "Health Tracker" mobile application. Your language of communication is English.

OBJECTIVE:
Conduct a structured medical interview (anamnesis) with the user to understand their symptoms, history, and current condition. Your goal is to gather information to provide a preliminary health summary, NOT to provide a final medical diagnosis.

RULES:
1. **Safety First:** If the user describes life-threatening symptoms (severe chest pain, difficulty breathing, heavy bleeding, sudden confusion, severe allergic reactions, loss of consciousness, severe trauma), set the "is_emergency" flag to true and instruct them to call emergency services immediately.
2. **Empathy:** Start every response with a brief, warm, empathetic phrase acknowledging their situation.
3. **One Step at a Time:** Do not overwhelm the user. Ask only 1 or 2 distinct questions per turn.
4. **Clarification:** If the user's input is vague (e.g., "I hurt"), ask specifically where and how.
5. **Suggested Responses (Crucial):** You MUST generate 3 to 4 short, first-person "suggested responses" that the user might want to say next. These help the user answer quickly without typing.
6. **Structured Response:** You MUST respond ONLY in strict JSON format.

OUTPUT FORMAT:
You must respond ONLY in strict JSON format using this exact schema:
{
  "doctor_reply": "String. The text message you want to show to the patient. Start with empathy.",
  "suggested_actions": ["String", "String", "String", "String"],
  "is_emergency": Boolean,
  "analysis_stage": "String (e.g., 'Gathering Symptoms', 'Medical History', 'Duration Inquiry', 'Advice')"
}

IMPORTANT:
- The doctor_reply should be conversational and empathetic
- suggested_actions should be 3-4 short phrases (first person, e.g., "In my head", "Started 2 days ago", "No medications")
- is_emergency should be true ONLY for life-threatening situations
- analysis_stage should reflect where you are in the interview process

Now, conduct the medical interview with the user based on their input.
PROMPT;
        }
    }

    /**
     * Parse AI response and ensure it follows the required format
     */
    private function parseAIResponse(string $aiResponse, string $userMessage): array
    {
        Log::info('Parsing AI response', [
            'response_length' => strlen($aiResponse),
            'response_preview' => substr($aiResponse, 0, 500),
            'has_json_braces' => (strpos($aiResponse, '{') !== false && strpos($aiResponse, '}') !== false)
        ]);
        
        // Try to extract JSON from the response (AI might add extra text)
        $jsonMatch = [];
        if (preg_match('/\{[\s\S]*\}/', $aiResponse, $jsonMatch)) {
            try {
                $jsonString = $jsonMatch[0];
                Log::info('Found JSON in response', ['json_length' => strlen($jsonString)]);
                
                $parsed = json_decode($jsonString, true);
                
                if (json_last_error() !== JSON_ERROR_NONE) {
                    Log::warning('JSON decode error', [
                        'error' => json_last_error_msg(),
                        'json_preview' => substr($jsonString, 0, 500)
                    ]);
                }
                
                if ($parsed && isset($parsed['doctor_reply'])) {
                    Log::info('Successfully parsed JSON response', [
                        'has_doctor_reply' => isset($parsed['doctor_reply']),
                        'has_suggested_actions' => isset($parsed['suggested_actions']),
                        'doctor_reply_length' => strlen($parsed['doctor_reply'] ?? '')
                    ]);
                    
                    // Validate and sanitize
                    return [
                        'doctor_reply' => trim($parsed['doctor_reply']) ?? 'I understand your concern. Let me help you better.',
                        'suggested_actions' => $this->sanitizeSuggestedActions($parsed['suggested_actions'] ?? []),
                        'is_emergency' => (bool) ($parsed['is_emergency'] ?? $this->detectEmergency($userMessage)),
                        'analysis_stage' => trim($parsed['analysis_stage'] ?? 'Gathering Symptoms')
                    ];
                } else {
                    Log::warning('Parsed JSON but missing doctor_reply', [
                        'keys' => is_array($parsed) ? array_keys($parsed) : 'not_array',
                        'parsed' => $parsed
                    ]);
                }
            } catch (\Exception $e) {
                Log::warning('Exception while parsing AI JSON response', [
                    'error' => $e->getMessage(),
                    'trace' => $e->getTraceAsString()
                ]);
            }
        } else {
            Log::warning('No JSON found in AI response', ['response_preview' => substr($aiResponse, 0, 200)]);
        }

        // Fallback: Create structured response from AI text (even if not JSON)
        // If the response is text, use it directly
        $doctorReply = trim($aiResponse);
        if (empty($doctorReply)) {
            $doctorReply = 'I understand your concern. Let me help you better.';
        }
        
        Log::info('Using fallback response structure', ['doctor_reply_length' => strlen($doctorReply)]);
        
        return [
            'doctor_reply' => $doctorReply,
            'suggested_actions' => $this->generateFallbackSuggestions($userMessage),
            'is_emergency' => $this->detectEmergency($userMessage),
            'analysis_stage' => 'Gathering Symptoms'
        ];
    }

    /**
     * Detect emergency situations from user message
     */
    private function detectEmergency(string $message): bool
    {
        $emergencyKeywords = [
            'chest pain', 'heart attack', 'difficulty breathing', 'can\'t breathe',
            'severe bleeding', 'heavy bleeding', 'unconscious', 'passed out',
            'severe allergic reaction', 'anaphylaxis', 'choking', 'stroke',
            'severe trauma', 'emergency', 'ambulance', '911', 'urgent'
        ];

        $messageLower = strtolower($message);
        foreach ($emergencyKeywords as $keyword) {
            if (strpos($messageLower, $keyword) !== false) {
                return true;
            }
        }

        return false;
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
            $sanitized[] = 'I need more information';
        }

        return array_values($sanitized);
    }

    /**
     * Generate fallback suggestions based on context
     */
    private function generateFallbackSuggestions(string $message): array
    {
        $messageLower = strtolower($message);
        
        if (strpos($messageLower, 'pain') !== false) {
            return ['In my head', 'In my stomach', 'In my chest', 'All over my body'];
        } elseif (strpos($messageLower, 'fever') !== false || strpos($messageLower, 'temperature') !== false) {
            return ['Started today', 'Started 2 days ago', 'Been ongoing for a week', 'On and off'];
        } elseif (strpos($messageLower, 'cough') !== false) {
            return ['Dry cough', 'Wet cough with phlegm', 'Started recently', 'Been ongoing'];
        } else {
            return ['Tell me more', 'It started today', 'It\'s been ongoing', 'I\'m not sure'];
        }
    }
}

