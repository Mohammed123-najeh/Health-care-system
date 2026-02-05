<?php

namespace App\Services;

use GuzzleHttp\Client;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;

class GrokService
{
    private $client;
    private $apiKey;
    private $baseUri;

    public function __construct()
    {
        $this->apiKey = config('services.grok.api_key');
        $this->baseUri = config('services.grok.base_uri', 'https://api.x.ai/v1/');

        if (empty($this->apiKey)) {
            throw new \RuntimeException('Grok API key is not configured. Please set GROK_API_KEY in your .env file. You can obtain an API key from https://console.x.ai.');
        }
        
        // Log partial API key for debugging (only first and last 2 chars)
        $apiKeyPreview = strlen($this->apiKey) > 4 
            ? substr($this->apiKey, 0, 2) . '***' . substr($this->apiKey, -2) 
            : '***';
        Log::info('GrokService initialized with API key: ' . $apiKeyPreview);

        $this->client = new Client([
            'base_uri' => $this->baseUri,
            'headers' => [
                'Authorization' => 'Bearer ' . $this->apiKey,
                'Content-Type' => 'application/json',
            ],
            'timeout' => 120,
            'verify' => true, // Verify SSL certificates
            'http_errors' => true, // Throw exceptions on HTTP errors
            'allow_redirects' => true,
        ]);
    }
    
    /**
     * Get available Grok models for debugging
     */
    public function getAvailableModels()
    {
        try {
            $response = $this->client->get('models');
            $models = json_decode($response->getBody(), true);
            Log::info('Available Grok models:', $models);
            return $models;
        } catch (\Exception $e) {
            Log::error('Failed to fetch Grok models: ' . $e->getMessage());
            return [];
        }
    }

    /**
     * Analyze prescription image using Grok
     *
     * @param string $s3Url The S3 URL of the uploaded prescription image
     * @param string $language User's preferred language ('ar' for Arabic, 'en' for English)
     * @return array|null Structured analysis result
     */
    public function analyzePrescription(string $s3Url, string $language = 'en'): ?array
    {
        try {
            Log::info('Starting Grok analysis for prescription: ' . $s3Url);

            // Download image from S3
            $tempPath = $this->downloadFileFromS3($s3Url);
            if (!$tempPath) {
                throw new \Exception('Failed to download image from S3');
            }

            // Convert image to base64
            $imageData = base64_encode(file_get_contents($tempPath));
            $mimeType = mime_content_type($tempPath);
            unlink($tempPath);

            // Using Grok Vision model - grok-2-vision-1212 supports image inputs
            $visionModel = config('services.grok.vision_model', 'grok-2-vision-1212');
            $isArabic = ($language === 'ar');
            
            Log::info('Attempting to use Grok Vision model: ' . $visionModel, [
                'language' => $language,
                'is_arabic' => $isArabic
            ]);
            Log::info('Image details:', [
                'mime_type' => $mimeType,
                'base64_length' => strlen($imageData),
                'size_mb' => round(strlen($imageData) / 1024 / 1024, 2)
            ]);
            
            // Check if image is too large (Grok API might have limits - typically max 20MB)
            $imageSizeMB = strlen($imageData) / 1024 / 1024;
            if ($imageSizeMB > 20) {
                Log::warning('Image is large (' . round($imageSizeMB, 2) . 'MB), may exceed API limits');
                throw new \Exception('Image is too large (' . round($imageSizeMB, 2) . 'MB). Maximum size is 20MB. Please compress the image and try again.');
            }
            
            // Ensure mime type is valid
            $allowedMimeTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];
            if (!in_array(strtolower($mimeType), $allowedMimeTypes)) {
                Log::warning('Unsupported mime type: ' . $mimeType . ', defaulting to image/jpeg');
                $mimeType = 'image/jpeg';
            }
            
            // Build prompt based on language preference
            if ($isArabic) {
                $promptText = 'أولاً: تحقق من أن هذه الصورة تظهر إما وصفة طبية، أو عبوة/زجاجة دواء، أو محتوى متعلق بالأدوية.

إذا كانت الصورة غير مرتبطة بالأدوية أو الوصفات الطبية (مثل صور عشوائية، مستندات، أشخاص، مناظر طبيعية، إلخ)، قم بإرجاع هذا JSON بالضبط:
{
  "error": true,
  "message": "لا يبدو أن هذه الصورة مرتبطة بالأدوية. يرجى تحميل صورة لوصفة طبية، أو عبوة دواء، أو دواء."
}

إذا كانت مرتبطة بالأدوية، قم بالتحليل وتقديم استجابة JSON منظمة مع:
1. جميع الأدوية المدرجة مع الأسماء
2. ما هو كل دواء (الغرض/الحالة)
3. كيفية استخدام كل دواء (تعليمات الجرعة)
4. أي تحذيرات أو معلومات مهمة
5. التوصيات العامة

قم بإرجاع كائن JSON صالح فقط بهذه البنية:
{
  "medications": [
    {
      "name": "اسم الدواء",
      "purpose": "ما هو موجه له",
      "usage": "كيفية تناوله",
      "dosage": "الجرعة المحددة",
      "frequency": "عدد المرات",
      "duration": "المدة",
      "warnings": "التحذيرات المهمة"
    }
  ],
  "summary": "ملخص عام للوصفة الطبية بكلمات بسيطة حتى يتمكن المريض غير التقني من فهمها",
  "recommendations": "التوصيات العامة"
}

مهم: يجب أن تكون جميع النصوص في الاستجابة باللغة العربية فقط.';
            } else {
                $promptText = 'FIRST: Verify this image shows either a medication prescription, medication package/bottle, or medicine-related content. 

If the image is NOT related to medications or prescriptions (e.g., random photos, documents, people, landscapes, etc.), return this exact JSON:
{
  "error": true,
  "message": "This image does not appear to be medication-related. Please upload a photo of a prescription, medication package, or medicine."
}

If it IS medication-related, analyze and provide a structured JSON response with:
1. All medications listed with names
2. What each medication is for (purpose/condition)
3. How to use each medication (dosage instructions)
4. Any warnings or important information
5. General recommendations

Return ONLY a valid JSON object in this structure:
{
  "medications": [
    {
      "name": "Medication name",
      "purpose": "What it\'s for",
      "usage": "How to take it",
      "dosage": "Specific dosage",
      "frequency": "How often",
      "duration": "How long",
      "warnings": "Important warnings"
    }
  ],
  "summary": "Overall summary of the prescription in simple terms so non-technical patient can understand",
  "recommendations": "General recommendations"
}

IMPORTANT: All text in the response must be in English only.';
            }
            
            $response = $this->client->post('chat/completions', [
                'json' => [
                    'model' => $visionModel,
                    'messages' => [
                        [
                            'role' => 'user',
                            'content' => [
                                [
                                    'type' => 'image_url',
                                    'image_url' => [
                                        'url' => "data:{$mimeType};base64,{$imageData}",
                                        'detail' => 'high' // Request high detail for better OCR and text recognition
                                    ]
                                ],
                                [
                                    'type' => 'text',
                                    'text' => $promptText
                                ]
                            ]
                        ]
                    ],
                    'max_tokens' => 4000,
                ]
            ]);

            $responseData = json_decode($response->getBody(), true);
            $content = $responseData['choices'][0]['message']['content'] ?? '';

            Log::info('Grok raw response content:', ['content' => substr($content, 0, 500)]);

            // Extract JSON from response
            $jsonStart = strpos($content, '{');
            $jsonEnd = strrpos($content, '}');

            if ($jsonStart !== false && $jsonEnd !== false) {
                $jsonString = substr($content, $jsonStart, $jsonEnd - $jsonStart + 1);
                $analysis = json_decode($jsonString, true);

                if ($analysis && json_last_error() === JSON_ERROR_NONE) {
                    // Check if Grok detected that image is not medication-related
                    if (isset($analysis['error']) && $analysis['error'] === true) {
                        Log::warning('Non-medication image detected: ' . ($analysis['message'] ?? 'Unknown'));
                        throw new \Exception($analysis['message'] ?? 'Image does not appear to be medication-related');
                    }
                    
                    Log::info('Grok analysis completed successfully');
                    return $analysis;
                }
            }

            throw new \Exception('Invalid JSON response from Grok');

        } catch (\GuzzleHttp\Exception\ClientException $e) {
            $response = $e->getResponse();
            $statusCode = $response ? $response->getStatusCode() : 0;
            $bodyContents = $response ? $response->getBody()->getContents() : '';
            $errorBody = [];
            if (!empty($bodyContents)) {
                $errorBody = json_decode($bodyContents, true) ?: ['raw_body' => substr($bodyContents, 0, 500)];
            }
            $errorMessage = $errorBody['error']['message'] ?? 
                           ($errorBody['error'] ?? null) ?? 
                           ($errorBody['message'] ?? null) ?? 
                           $response->getReasonPhrase() ?? 
                           'Unknown error';
            $errorDetails = [
                'status_code' => $statusCode,
                'error_message' => $errorMessage,
                'full_error' => $errorBody,
                'model_used' => $visionModel ?? 'unknown',
                'request_url' => $this->baseUri . 'chat/completions',
            ];
            Log::error('Grok API error details:', $errorDetails);
            
            // Provide more specific error messages based on common issues
            if ($statusCode === 400) {
                $detailedMessage = $errorMessage;
                
                // Check for API key errors (most common issue)
                $errorCode = $errorBody['error']['code'] ?? '';
                $errorText = $errorBody['error']['error'] ?? '';
                
                if (stripos($errorMessage, 'API key') !== false || 
                    stripos($errorCode, 'API key') !== false ||
                    stripos($errorText, 'API key') !== false ||
                    stripos($errorMessage, 'incorrect') !== false ||
                    stripos($errorMessage, 'invalid') !== false && (stripos($errorMessage, 'key') !== false || stripos($errorMessage, 'auth') !== false)) {
                    $detailedMessage = 'Invalid or incorrect Grok API key. Please check your GROK_API_KEY environment variable and ensure it is correct. You can obtain an API key from https://console.x.ai.';
                } elseif (stripos($errorMessage, 'model') !== false || 
                    stripos($errorMessage, 'not found') !== false ||
                    (isset($errorBody['error']['type']) && stripos($errorBody['error']['type'], 'model') !== false)) {
                    $detailedMessage .= '. The model "' . ($visionModel ?? 'unknown') . '" may not be available or may not support vision/image inputs. Please verify the model name in your Grok API configuration.';
                } elseif (stripos($errorMessage, 'image') !== false || 
                         stripos($errorMessage, 'format') !== false) {
                    $detailedMessage .= '. The image format or content may be invalid. Please ensure the image is a valid JPEG, PNG, or WebP file.';
                } elseif (stripos($errorMessage, 'size') !== false || 
                         stripos($errorMessage, 'too large') !== false ||
                         stripos($errorMessage, 'limit') !== false) {
                    $detailedMessage .= '. The image may be too large. Please compress the image and try again (maximum 20MB recommended).';
                }
                
                throw new \Exception($detailedMessage);
            } elseif ($statusCode === 401) {
                // Unauthorized - usually API key issue
                throw new \Exception('Grok API authentication failed. Please check your GROK_API_KEY environment variable. You can obtain an API key from https://console.x.ai.');
            }
            
            throw new \Exception('Grok API error (Status ' . $statusCode . '): ' . $errorMessage);
        } catch (\Exception $e) {
            Log::error('Grok analysis failed: ' . $e->getMessage() . ' | Trace: ' . $e->getTraceAsString());
            throw new \Exception('Analysis failed: ' . $e->getMessage());
        }
    }

    /**
     * Download file from S3 to temporary location
     *
     * @param string $s3Url The S3 URL
     * @return string|null Temporary file path
     */
    private function downloadFileFromS3(string $s3Url): ?string
    {
        try {
            $parsedUrl = parse_url($s3Url);
            $path = ltrim($parsedUrl['path'], '/');
            
            $extension = pathinfo($path, PATHINFO_EXTENSION);
            if (empty($extension)) {
                $extension = 'jpg';
            }
            
            $tempPath = tempnam(sys_get_temp_dir(), 'grok_upload_') . '.' . $extension;
            $fileContents = Storage::disk('s3')->get($path);
            
            if ($fileContents === false) {
                throw new \Exception('Failed to read file from S3 storage');
            }
            
            file_put_contents($tempPath, $fileContents);
            Log::info('File downloaded from S3: ' . $tempPath);
            
            return $tempPath;
        } catch (\Exception $e) {
            Log::error('Failed to download file from S3: ' . $e->getMessage());
            return null;
        }
    }

    /**
     * Answer a question about medication analysis
     *
     * @param string $question The user's question
     * @param array $analysisContext The medication analysis context
     * @param string $language User's preferred language ('ar' for Arabic, 'en' for English)
     * @return string The answer
     */
    public function answerQuestion(string $question, array $analysisContext, string $language = 'en'): string
    {
        try {
            $isArabic = ($language === 'ar');
            Log::info('Answering question about medication analysis', [
                'language' => $language,
                'is_arabic' => $isArabic
            ]);

            // Format the context for the prompt
            $contextSummary = $this->formatAnalysisContext($analysisContext);

            // Build system and user messages based on language
            if ($isArabic) {
                $systemMessage = 'أنت مساعد طبي مفيد. أجب عن الأسئلة المتعلقة بالأدوية بناءً على التحليل المقدم. كن موجزاً ومفيداً.';
                $userMessage = "بناءً على تحليل الأدوية التالي:\n\n{$contextSummary}\n\nسؤال المستخدم: {$question}\n\nيرجى تقديم إجابة واضحة ومفيدة. يجب أن تكون جميع النصوص باللغة العربية فقط.";
            } else {
                $systemMessage = 'You are a helpful medical assistant. Answer questions about medications based on the analysis provided. Be concise and informative.';
                $userMessage = "Based on the following medication analysis:\n\n{$contextSummary}\n\nUser Question: {$question}\n\nPlease provide a clear and helpful answer. All text must be in English only.";
            }

            $chatModel = config('services.grok.chat_model', 'grok-3-mini');
            if (in_array($chatModel, ['grok-2-beta', 'grok-beta'], true)) {
                $chatModel = 'grok-3-mini';
                Log::info('Grok: using grok-3-mini (deprecated model was configured)');
            }
            $modelsToTry = array_values(array_unique([$chatModel, 'grok-3-mini', 'grok-3']));
            $last404Message = null;
            $payload = [
                'messages' => [
                    ['role' => 'system', 'content' => $systemMessage],
                    ['role' => 'user', 'content' => $userMessage],
                ],
                'max_tokens' => 1000,
            ];

            foreach ($modelsToTry as $model) {
                try {
                    $response = $this->client->post('chat/completions', [
                        'json' => array_merge($payload, ['model' => $model]),
                    ]);
                    $responseData = json_decode($response->getBody(), true);
                    $content = $responseData['choices'][0]['message']['content'] ?? '';
                    Log::info('Question answered successfully with model: ' . $model);
                    return $content;
                } catch (\GuzzleHttp\Exception\ClientException $e) {
                    $response = $e->getResponse();
                    $statusCode = $response ? $response->getStatusCode() : 0;
                    $errorBody = $response ? json_decode($response->getBody()->getContents(), true) : [];
                    $errorMessage = (is_array($errorBody) && isset($errorBody['error']['message']))
                        ? $errorBody['error']['message']
                        : ($response ? $response->getReasonPhrase() : $e->getMessage());
                    if ($statusCode === 404) {
                        Log::warning('Grok 404 with model ' . $model . ': ' . $errorMessage . ', trying next');
                        $last404Message = $errorMessage;
                        continue;
                    }
                    Log::error('Grok chat API error (Status ' . $statusCode . '): ' . $errorMessage);
                    throw new \Exception('Failed to get answer: ' . $errorMessage);
                }
            }

            if ($last404Message !== null) {
                $hint = ' Try GROK_CHAT_MODEL=grok-3-mini or grok-3 in .env and confirm your xAI API key has model access.';
                Log::error('Grok chat 404 for all models: ' . $last404Message);
                throw new \Exception('Failed to get answer: ' . $last404Message . $hint);
            }
            throw new \RuntimeException('Grok chat: no model responded successfully.');

        } catch (\Exception $e) {
            if ($e->getMessage() !== '' && strpos($e->getMessage(), 'Failed to get answer:') === 0) {
                throw $e;
            }
            Log::error('Failed to answer question: ' . $e->getMessage());
            throw $e;
        }
    }

    /**
     * Format analysis context for the prompt
     */
    private function formatAnalysisContext(array $analysis): string
    {
        $context = '';

        if (isset($analysis['summary'])) {
            $context .= "Summary: {$analysis['summary']}\n\n";
        }

        if (isset($analysis['medications']) && is_array($analysis['medications'])) {
            $context .= "Medications:\n";
            foreach ($analysis['medications'] as $index => $med) {
                $context .= ($index + 1) . ". ";
                if (isset($med['name'])) $context .= "Name: {$med['name']}\n";
                if (isset($med['purpose'])) $context .= "   Purpose: {$med['purpose']}\n";
                if (isset($med['dosage'])) $context .= "   Dosage: {$med['dosage']}\n";
                if (isset($med['frequency'])) $context .= "   Frequency: {$med['frequency']}\n";
                if (isset($med['usage'])) $context .= "   Usage: {$med['usage']}\n";
                if (isset($med['warnings'])) $context .= "   Warnings: {$med['warnings']}\n";
                $context .= "\n";
            }
        }

        if (isset($analysis['recommendations'])) {
            $context .= "Recommendations: {$analysis['recommendations']}\n";
        }

        return $context;
    }
}
