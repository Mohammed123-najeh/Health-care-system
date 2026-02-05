<?php

namespace App\Services;

use GuzzleHttp\Client;
use GuzzleHttp\Exception\GuzzleException;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;

class OpenAIService
{
    private $client;
    private $apiKey;
    private $assistantId;

    public function __construct()
    {
        $this->apiKey = config('services.openai.api_key');
        $this->assistantId = config('services.openai.assistant_id');
        
        // Validate API key
        if (empty($this->apiKey)) {
            Log::error('OpenAI API key is not configured');
            throw new \RuntimeException('OpenAI API key is not set. Please configure OPENAI_API_KEY in your .env file.');
        }
        
        // Validate Assistant ID
        if (empty($this->assistantId)) {
            Log::error('OpenAI Assistant ID is not configured');
            throw new \RuntimeException('OpenAI Assistant ID is not set. Please configure OPENAI_ASSISTANT_ID in your .env file.');
        }
        
        $this->client = new Client([
            'base_uri' => 'https://api.openai.com/v1/',
            'headers' => [
                'Authorization' => 'Bearer ' . $this->apiKey,
                'Content-Type' => 'application/json',
                'OpenAI-Beta' => 'assistants=v2',
            ],
            'timeout' => 360, // 6 minutes - increased for PDF processing which can take longer
            'http_errors' => true, // Throw exceptions on HTTP errors
        ]);
    }

    /**
     * Analyze a medical report using OpenAI Assistant API
     *
     * @param string $s3Url The S3 URL of the uploaded file
     * @return array|null
     */
    public function analyzeMedicalReportWithAssistant(string $s3Url, string $outputLanguage = 'en'): ?array
    {
        try {
            $fileExtension = strtolower(pathinfo(parse_url($s3Url, PHP_URL_PATH), PATHINFO_EXTENSION));
            $isPdf = $fileExtension === 'pdf';
            
            Log::info('Starting OpenAI analysis for file', [
                'url' => $s3Url,
                'file_type' => $fileExtension,
                'is_pdf' => $isPdf,
                'output_language' => $outputLanguage
            ]);

            // Use Assistant API for all files
            Log::info('Using Assistant API for analysis');
            return $this->analyzeWithAssistantAPI($s3Url, $outputLanguage);

        } catch (\Exception $e) {
            Log::error('OpenAI analysis failed', [
                'url' => $s3Url,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
            return null;
        }
    }

    /**
     * Analyze document using Assistant API
     *
     * @param string $s3Url The S3 URL of the uploaded file
     * @return array|null Structured analysis result
     */
    private function analyzeWithAssistantAPI(string $s3Url, string $outputLanguage = 'en'): ?array
    {
        $startTime = microtime(true);
        
        try {
            Log::info('Step 1: Uploading file to OpenAI', ['url' => $s3Url]);
            
            // Step 1: Upload file to OpenAI
            $fileId = $this->uploadFileToOpenAI($s3Url);
            if (!$fileId) {
                throw new \Exception('Failed to upload file to OpenAI');
            }
            
            Log::info('Step 2: Creating thread with file', ['file_id' => $fileId, 'output_language' => $outputLanguage]);

            // Step 2: Create thread with file (pass outputLanguage so patient_friendly_summary & simple_explanation can be in Arabic)
            $threadId = $this->createThreadWithFile($fileId, $outputLanguage);
            if (!$threadId) {
                throw new \Exception('Failed to create thread');
            }
            
            Log::info('Step 3: Running assistant', ['thread_id' => $threadId]);

            // Step 3: Run assistant
            $runId = $this->runAssistant($threadId);
            if (!$runId) {
                throw new \Exception('Failed to run assistant');
            }
            
            Log::info('Step 4: Getting structured response', [
                'thread_id' => $threadId,
                'run_id' => $runId
            ]);

            // Step 4: Get structured response
            $analysis = $this->getStructuredResponse($threadId, $runId);
            
            $totalTime = round((microtime(true) - $startTime), 2);
            Log::info('Assistant API analysis completed successfully', [
                'total_time_seconds' => $totalTime
            ]);
            
            return $analysis;

        } catch (\GuzzleHttp\Exception\ClientException $e) {
            $totalTime = round((microtime(true) - $startTime), 2);
            $statusCode = $e->getResponse() ? $e->getResponse()->getStatusCode() : 0;
            $errorBody = $e->getResponse() ? $e->getResponse()->getBody()->getContents() : '';
            $errorData = json_decode($errorBody, true);
            
            $errorMessage = $errorData['error']['message'] ?? $errorData['error'] ?? $e->getMessage();
            
            Log::error('Assistant API analysis failed (HTTP Client Error)', [
                'url' => $s3Url,
                'status_code' => $statusCode,
                'error' => $errorMessage,
                'full_error' => $errorData,
                'total_time_seconds' => $totalTime
            ]);
            
            throw new \Exception('OpenAI API error (' . $statusCode . '): ' . $errorMessage, $statusCode, $e);
        } catch (\GuzzleHttp\Exception\ServerException $e) {
            $totalTime = round((microtime(true) - $startTime), 2);
            $statusCode = $e->getResponse() ? $e->getResponse()->getStatusCode() : 0;
            
            Log::error('Assistant API analysis failed (HTTP Server Error)', [
                'url' => $s3Url,
                'status_code' => $statusCode,
                'error' => $e->getMessage(),
                'total_time_seconds' => $totalTime
            ]);
            
            throw new \Exception('OpenAI API server error (' . $statusCode . '): ' . $e->getMessage(), $statusCode, $e);
        } catch (\Exception $e) {
            $totalTime = round((microtime(true) - $startTime), 2);
            Log::error('Assistant API analysis failed', [
                'url' => $s3Url,
                'error' => $e->getMessage(),
                'error_class' => get_class($e),
                'total_time_seconds' => $totalTime,
                'trace' => $e->getTraceAsString()
            ]);
            throw $e; // Re-throw instead of returning null
        }
    }

    /**
     * Upload file to OpenAI's file storage
     *
     * @param string $s3Url The S3 URL of the file
     * @return string|null File ID
     */
    public function uploadFileToOpenAI(string $s3Url): ?string
    {
        $tempPath = null;
        try {
            Log::info('Uploading file to OpenAI', ['s3_url' => $s3Url]);
            
            // Download file from S3 to temp location
            $tempPath = $this->downloadFileFromS3($s3Url);
            
            if (!file_exists($tempPath)) {
                throw new \Exception('Temp file does not exist after download');
            }
            
            $fileSize = filesize($tempPath);
            Log::info('File ready for OpenAI upload', [
                'temp_path' => $tempPath,
                'file_size' => $fileSize,
                'file_size_mb' => round($fileSize / 1024 / 1024, 2)
            ]);

            // Read file contents instead of using a stream handle
            // This avoids the fclose issue that occurs when Guzzle internally handles streams
            $fileContents = file_get_contents($tempPath);
            if ($fileContents === false) {
                throw new \Exception('Failed to read temp file contents');
            }
            
            // Get the filename and mime type for the upload
            $fileName = basename($tempPath);
            $extension = pathinfo($tempPath, PATHINFO_EXTENSION);
            $mimeTypes = [
                'pdf' => 'application/pdf',
                'jpg' => 'image/jpeg',
                'jpeg' => 'image/jpeg',
                'png' => 'image/png',
            ];
            $mimeType = $mimeTypes[strtolower($extension)] ?? 'application/octet-stream';
            
            // Create a new Guzzle client without the JSON content-type header for multipart
            $uploadClient = new Client([
                'base_uri' => 'https://api.openai.com/v1/',
                'headers' => [
                    'Authorization' => 'Bearer ' . $this->apiKey,
                    'OpenAI-Beta' => 'assistants=v2',
                ],
                'timeout' => 300,
            ]);
            
            $response = $uploadClient->post('files', [
                'multipart' => [
                    [
                        'name' => 'file',
                        'contents' => $fileContents,
                        'filename' => $fileName,
                        'headers' => [
                            'Content-Type' => $mimeType,
                        ],
                    ],
                    [
                        'name' => 'purpose',
                        'contents' => 'assistants',
                    ],
                ],
            ]);

            $responseData = json_decode($response->getBody(), true);
            
            // Clean up temp file
            if ($tempPath && file_exists($tempPath)) {
                @unlink($tempPath);
            }

            if (!isset($responseData['id'])) {
                Log::error('Invalid OpenAI file upload response', [
                    'response' => $responseData
                ]);
                throw new \Exception('Invalid file upload response from OpenAI');
            }

            Log::info('File uploaded to OpenAI successfully', [
                'file_id' => $responseData['id'],
                'file_name' => $responseData['filename'] ?? 'unknown'
            ]);
            
            return $responseData['id'];

        } catch (\GuzzleHttp\Exception\ClientException $e) {
            $statusCode = $e->getResponse() ? $e->getResponse()->getStatusCode() : 0;
            $errorBody = $e->getResponse() ? $e->getResponse()->getBody()->getContents() : '';
            $errorData = json_decode($errorBody, true);
            
            $errorMessage = $errorData['error']['message'] ?? $errorData['error'] ?? $e->getMessage();
            
            Log::error('OpenAI file upload failed (Client Error)', [
                'status_code' => $statusCode,
                'error' => $errorMessage,
                'full_error' => $errorData
            ]);
            
            if ($tempPath && file_exists($tempPath)) {
                @unlink($tempPath);
            }
            
            throw new \Exception('OpenAI file upload failed (' . $statusCode . '): ' . $errorMessage, $statusCode, $e);
        } catch (\Exception $e) {
            Log::error('Failed to upload file to OpenAI', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
            
            if ($tempPath && file_exists($tempPath)) {
                @unlink($tempPath);
            }
            
            throw $e; // Re-throw instead of returning null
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
            // Extract bucket and key from S3 URL
            $parsedUrl = parse_url($s3Url);
            $host = $parsedUrl['host'];
            $path = ltrim($parsedUrl['path'], '/');
            
            // Get file extension from the original path
            $extension = pathinfo($path, PATHINFO_EXTENSION);
            if (empty($extension)) {
                $extension = 'jpg'; // Default to jpg for images
            }
            
            // Create temp file with proper extension
            $tempPath = tempnam(sys_get_temp_dir(), 'openai_upload_') . '.' . $extension;
            
            // Use Laravel Storage to download the file with proper credentials
            $fileContents = Storage::disk('s3')->get($path);
            
            if ($fileContents === false) {
                throw new \Exception('Failed to read file from S3 storage');
            }
            
            $fileSize = strlen($fileContents);
            file_put_contents($tempPath, $fileContents);
            
            if (!file_exists($tempPath) || filesize($tempPath) === 0) {
                throw new \Exception('Failed to save file to temp location');
            }
            
            Log::info('File downloaded from S3 successfully', [
                'temp_path' => $tempPath,
                'size_bytes' => $fileSize,
                'size_mb' => round($fileSize / 1024 / 1024, 2)
            ]);
            
            return $tempPath;
        } catch (\Illuminate\Contracts\Filesystem\FileNotFoundException $e) {
            Log::error('S3 file not found', [
                'path' => $path ?? 'unknown',
                'url' => $s3Url,
                'error' => $e->getMessage()
            ]);
            if (isset($tempPath) && file_exists($tempPath)) {
                @unlink($tempPath);
            }
            throw new \Exception('S3 file not found: ' . $e->getMessage(), 0, $e);
        } catch (\Exception $e) {
            Log::error('Failed to download file from S3', [
                'url' => $s3Url,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
            if (isset($tempPath) && file_exists($tempPath)) {
                @unlink($tempPath);
            }
            throw $e; // Re-throw instead of returning null
        }
    }

    /**
     * Create a thread with the uploaded file
     *
     * @param string $fileId OpenAI file ID
     * @return string|null Thread ID
     */
    public function createThreadWithFile(string $fileId, string $outputLanguage = 'en'): ?string
    {
        try {
            $baseInstruction = 'Please analyze this medical report and provide the structured JSON response according to the medical_report_summary schema.';
            $isArabic = ($outputLanguage === 'ar' || str_starts_with((string) $outputLanguage, 'ar-'));
            $languageInstruction = $isArabic
                ? ' IMPORTANT: Write the patient_friendly_summary and every simple_explanation in the extracted_labs array in Arabic (العربية). Use clear, simple medical Arabic suitable for patients.'
                : '';
            $content = $baseInstruction . $languageInstruction;

            $response = $this->client->post('threads', [
                'json' => [
                    'messages' => [
                        [
                            'role' => 'user',
                            'content' => $content,
                            'attachments' => [
                                [
                                    'file_id' => $fileId,
                                    'tools' => [['type' => 'file_search']]
                                ]
                            ]
                        ]
                    ]
                ]
            ]);

            $responseData = json_decode($response->getBody(), true);
            
            if (!isset($responseData['id'])) {
                throw new \Exception('Invalid thread creation response');
            }

            Log::info('Thread created with ID: ' . $responseData['id']);
            return $responseData['id'];

        } catch (\Exception $e) {
            Log::error('Failed to create thread: ' . $e->getMessage());
            return null;
        }
    }

    /**
     * Run the assistant on the thread
     *
     * @param string $threadId Thread ID
     * @return string|null Run ID
     */
    public function runAssistant(string $threadId): ?string
    {
        try {
            $response = $this->client->post("threads/{$threadId}/runs", [
                'json' => [
                    'assistant_id' => $this->assistantId,
                ]
            ]);

            $responseData = json_decode($response->getBody(), true);
            
            if (!isset($responseData['id'])) {
                throw new \Exception('Invalid run creation response');
            }

            $runId = $responseData['id'];
            Log::info('Assistant run started with ID: ' . $runId);

            // Wait for completion
            $this->waitForCompletion($threadId, $runId);

            return $runId;

        } catch (\Exception $e) {
            Log::error('Failed to run assistant: ' . $e->getMessage());
            return null;
        }
    }

    /**
     * Wait for the assistant run to complete
     *
     * @param string $threadId Thread ID
     * @param string $runId Run ID
     */
    private function waitForCompletion(string $threadId, string $runId): void
    {
        $maxWaitTime = 600; // 10 minutes - increased for PDF processing
        $waitTime = 0;
        $checkInterval = 5; // Check every 5 seconds

        Log::info('Waiting for assistant run to complete', [
            'thread_id' => $threadId,
            'run_id' => $runId,
            'max_wait_time' => $maxWaitTime
        ]);

        while ($waitTime < $maxWaitTime) {
            try {
                // Use a longer timeout for status check requests
                $response = $this->client->get("threads/{$threadId}/runs/{$runId}", [
                    'timeout' => 30 // 30 seconds for each status check
                ]);
                $responseData = json_decode($response->getBody(), true);

                $status = $responseData['status'] ?? 'unknown';
                
                // Only log status changes or every 30 seconds to reduce log spam
                if ($waitTime % 30 === 0 || $status === 'completed' || $status === 'failed') {
                    Log::info('Assistant run status check', [
                        'status' => $status,
                        'wait_time' => $waitTime,
                        'max_wait_time' => $maxWaitTime
                    ]);
                }

                if ($status === 'completed') {
                    Log::info('Assistant run completed successfully', [
                        'total_wait_time' => $waitTime
                    ]);
                    return;
                } elseif ($status === 'failed') {
                    $errorMessage = $responseData['last_error']['message'] ?? 'Unknown error';
                    Log::error('Assistant run failed', [
                        'error' => $errorMessage,
                        'error_details' => $responseData['last_error'] ?? []
                    ]);
                    throw new \Exception('Assistant run failed: ' . $errorMessage);
                } elseif ($status === 'cancelled') {
                    Log::error('Assistant run was cancelled');
                    throw new \Exception('Assistant run was cancelled');
                } elseif ($status === 'expired') {
                    Log::error('Assistant run expired');
                    throw new \Exception('Assistant run expired');
                }

                // Log progress every 30 seconds
                if ($waitTime % 30 === 0 && $waitTime > 0) {
                    Log::info('Assistant run still processing...', [
                        'status' => $status,
                        'elapsed_time' => $waitTime . 's',
                        'remaining_time' => ($maxWaitTime - $waitTime) . 's'
                    ]);
                }

                sleep($checkInterval);
                $waitTime += $checkInterval;

            } catch (\GuzzleHttp\Exception\RequestException $e) {
                // Handle timeout or connection errors
                if (strpos($e->getMessage(), 'timeout') !== false || strpos($e->getMessage(), 'timed out') !== false) {
                    Log::warning('Status check request timed out, retrying...', [
                        'wait_time' => $waitTime,
                        'error' => $e->getMessage()
                    ]);
                    // Continue waiting - don't throw immediately
                    sleep($checkInterval);
                    $waitTime += $checkInterval;
                    continue;
                }
                Log::error('Error checking run status: ' . $e->getMessage());
                throw $e;
            } catch (\Exception $e) {
                Log::error('Error checking run status: ' . $e->getMessage());
                throw $e;
            }
        }

        Log::error('Assistant run timed out', [
            'max_wait_time' => $maxWaitTime,
            'thread_id' => $threadId,
            'run_id' => $runId
        ]);
        throw new \Exception('Assistant run timed out after ' . $maxWaitTime . ' seconds');
    }

    /**
     * Get the structured response from the assistant
     *
     * @param string $threadId Thread ID
     * @param string $runId Run ID
     * @return array|null
     */
    public function getStructuredResponse(string $threadId, string $runId): ?array
    {
        try {
            Log::info('Fetching messages from thread', [
                'thread_id' => $threadId,
                'run_id' => $runId
            ]);
            
            $response = $this->client->get("threads/{$threadId}/messages", [
                'timeout' => 60
            ]);
            
            $responseData = json_decode($response->getBody(), true);
            
            Log::info('Messages response received', [
                'has_data' => isset($responseData['data']),
                'data_count' => isset($responseData['data']) ? count($responseData['data']) : 0
            ]);

            if (!isset($responseData['data']) || empty($responseData['data'])) {
                Log::error('No messages found in thread', [
                    'thread_id' => $threadId,
                    'response' => $responseData
                ]);
                throw new \Exception('No messages found in thread. Assistant may not have responded.');
            }

            // Get the latest assistant message
            $latestMessage = $responseData['data'][0];
            
            Log::info('Latest message info', [
                'role' => $latestMessage['role'] ?? 'unknown',
                'has_content' => isset($latestMessage['content']),
                'content_count' => isset($latestMessage['content']) ? count($latestMessage['content']) : 0
            ]);
            
            if (($latestMessage['role'] ?? '') !== 'assistant') {
                Log::error('Latest message is not from assistant', [
                    'role' => $latestMessage['role'] ?? 'unknown',
                    'message' => $latestMessage
                ]);
                throw new \Exception('Latest message is not from assistant. Role: ' . ($latestMessage['role'] ?? 'unknown'));
            }

            // Handle different content formats
            $content = '';
            if (isset($latestMessage['content'][0])) {
                if (isset($latestMessage['content'][0]['text']['value'])) {
                    $content = $latestMessage['content'][0]['text']['value'];
                } elseif (isset($latestMessage['content'][0]['text'])) {
                    $content = is_string($latestMessage['content'][0]['text']) 
                        ? $latestMessage['content'][0]['text']
                        : ($latestMessage['content'][0]['text']['value'] ?? '');
                } else {
                    $content = json_encode($latestMessage['content'][0]);
                }
            }
            
            if (empty($content)) {
                Log::error('Empty content in assistant message', [
                    'message' => $latestMessage
                ]);
                throw new \Exception('Assistant message has no content');
            }
            
            Log::info('Extracted content from message', [
                'content_length' => strlen($content),
                'content_preview' => substr($content, 0, 200)
            ]);
            
            // Try to parse JSON from the response
            $analysis = $this->parseStructuredResponse($content);
            
            if (!$analysis) {
                Log::error('Failed to parse structured response', [
                    'content_preview' => substr($content, 0, 500)
                ]);
                throw new \Exception('Failed to parse structured response from assistant');
            }

            Log::info('Successfully parsed structured response', [
                'has_extracted_labs' => !empty($analysis['extracted_labs']),
                'has_key_findings' => !empty($analysis['key_findings'])
            ]);

            return $analysis;

        } catch (\GuzzleHttp\Exception\RequestException $e) {
            $errorDetails = [
                'error' => $e->getMessage(),
                'code' => $e->getCode(),
            ];
            
            if ($e->hasResponse()) {
                $errorBody = $e->getResponse()->getBody()->getContents();
                $errorDetails['response'] = $errorBody;
                $errorData = json_decode($errorBody, true);
                if ($errorData) {
                    $errorDetails['api_error'] = $errorData['error']['message'] ?? $errorData['error'] ?? 'Unknown API error';
                }
            }
            
            Log::error('Failed to get structured response (HTTP error)', $errorDetails);
            throw new \Exception('OpenAI API error: ' . ($errorDetails['api_error'] ?? $e->getMessage()), $e->getCode(), $e);
        } catch (\Exception $e) {
            Log::error('Failed to get structured response', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
            throw $e; // Re-throw instead of returning null
        }
    }

    /**
     * Parse the structured JSON response from the assistant
     *
     * @param string $content Raw response content
     * @return array|null
     */
    private function parseStructuredResponse(string $content): ?array
    {
        try {
            // Try to extract JSON from the response
            $jsonStart = strpos($content, '{');
            $jsonEnd = strrpos($content, '}') + 1;

            if ($jsonStart !== false && $jsonEnd !== false) {
                $jsonString = substr($content, $jsonStart, $jsonEnd - $jsonStart);
                $analysis = json_decode($jsonString, true);

                if (json_last_error() === JSON_ERROR_NONE) {
                    return $this->validateStructuredAnalysis($analysis);
                }
            }

            Log::error('No valid JSON found in assistant response');
            return null;

        } catch (\Exception $e) {
            Log::error('Failed to parse structured response: ' . $e->getMessage());
            return null;
        }
    }

    /**
     * Validate and format the structured analysis
     *
     * @param array $analysis Raw analysis data
     * @return array
     */
    private function validateStructuredAnalysis(array $analysis): array
    {
        return [
            'report_date' => $analysis['report_date'] ?? null,
            'document_type' => $analysis['document_type'] ?? null,
            'source_file_id' => $analysis['source_file_id'] ?? null,
            'patient_friendly_summary' => $analysis['patient_friendly_summary'] ?? 'Analysis completed successfully.',
            'key_findings' => $analysis['key_findings'] ?? [],
            'next_to_discuss' => $analysis['next_to_discuss'] ?? [],
            'diagnoses_mentioned' => $analysis['diagnoses_mentioned'] ?? [],
            'medications' => $analysis['medications'] ?? [],
            'extracted_labs' => $analysis['extracted_labs'] ?? [],
            'vitals' => $analysis['vitals'] ?? [],
            'comparisons' => $analysis['comparisons'] ?? [],
        ];
    }

    /**
     * Legacy method for backward compatibility
     *
     * @param string $fileUrl The URL of the uploaded file
     * @param string $fileType The type of file (pdf, jpg, png)
     * @return array|null
     */
    public function analyzeLabReport(string $fileUrl, string $fileType): ?array
    {
        // Use the new Assistant API method
        $structuredAnalysis = $this->analyzeMedicalReportWithAssistant($fileUrl);
        
        if (!$structuredAnalysis) {
            return null;
        }

        // Convert to legacy format for backward compatibility
        return [
            'summary' => $structuredAnalysis['patient_friendly_summary'],
            'findings' => array_map(function($lab) {
                return [
                    'name' => $lab['simple_name'] ?? $lab['name'],
                    'value' => $lab['value'],
                    'status' => $lab['flag'] ?? 'unknown'
                ];
            }, $structuredAnalysis['extracted_labs']),
            'recommendations' => array_map(function($item, $index) {
                return [
                    'title' => "Recommendation " . ($index + 1),
                    'description' => $item,
                    'priority' => 'medium'
                ];
            }, $structuredAnalysis['next_to_discuss']),
            'structured_analysis' => $structuredAnalysis
        ];
    }

    /**
     * Test the OpenAI API connection
     */
    public function testConnection(): bool
    {
        try {
            $response = $this->client->get('assistants/' . $this->assistantId);
            return $response->getStatusCode() === 200;
        } catch (\Exception $e) {
            Log::error('OpenAI connection test failed: ' . $e->getMessage());
            return false;
        }
    }

    /**
     * Transcribe audio with diarization (speaker identification) using gpt-4o-transcribe-diarize
     *
     * @param string $audioUrl The URL of the audio file to transcribe
     * @return array|null Transcription result with diarization
     */
    public function transcribeWithDiarization(string $audioUrl): ?array
    {
        $tempPath = null;
        $maxRetries = 3;
        $retryDelay = 2; // Start with 2 seconds
        
        try {
            Log::info('Starting OpenAI transcription with diarization', ['audio_url' => $audioUrl]);

            // Download audio file from URL (could be S3 or local)
            $tempPath = $this->downloadFileFromUrl($audioUrl);
            if (!$tempPath) {
                throw new \Exception('Failed to download audio file');
            }

            // Get file extension to determine proper filename
            $fileExtension = pathinfo($tempPath, PATHINFO_EXTENSION);
            if (empty($fileExtension)) {
                // Default to m4a for expo-av recordings
                $fileExtension = 'm4a';
            }
            $filename = "audio.{$fileExtension}";

            // Check file size for logging
            $fileSize = filesize($tempPath);
            Log::info('Transcribing audio file', [
                'filename' => $filename,
                'file_size_bytes' => $fileSize,
                'file_size_mb' => round($fileSize / 1024 / 1024, 2)
            ]);

            // Use gpt-4o-transcribe-diarize model for transcription with speaker diarization
            // Note: verbose_json is NOT supported with gpt-4o-transcribe-diarize
            // Use diarized_json to get speaker annotations
            // chunking_strategy is required for diarization models
            // Use fopen() to stream the file instead of loading into memory (better for large files and SSL)
            // Add retry logic for intermittent SSL errors
            
            $lastException = null;
            $response = null;
            
            for ($attempt = 1; $attempt <= $maxRetries; $attempt++) {
                try {
                    Log::info("Transcription attempt {$attempt}/{$maxRetries}", [
                        'filename' => $filename,
                        'file_size_mb' => round($fileSize / 1024 / 1024, 2)
                    ]);
                    
                    // Create a dedicated client for audio uploads with optimized settings
                    $audioClient = new Client([
                        'base_uri' => 'https://api.openai.com/v1/',
                        'headers' => [
                            'Authorization' => 'Bearer ' . $this->apiKey,
                        ],
                        'timeout' => 300, // 5 minutes for large audio files
                        'connect_timeout' => 30, // 30 seconds to establish connection
                        'read_timeout' => 300, // 5 minutes to read response
                        'http_errors' => true,
                        // SSL/TLS options for better stability
                        'verify' => true,
                        'allow_redirects' => true,
                        // Stream settings
                        'stream' => false,
                    ]);
                    
                    // Open file handle for this attempt
                    $fileHandle = fopen($tempPath, 'r');
                    if (!$fileHandle) {
                        throw new \Exception('Failed to open audio file for reading');
                    }
                    
                    try {
                        $response = $audioClient->post('audio/transcriptions', [
                            'multipart' => [
                                [
                                    'name' => 'file',
                                    'contents' => $fileHandle,
                                    'filename' => $filename
                                ],
                                [
                                    'name' => 'model',
                                    'contents' => 'gpt-4o-transcribe-diarize'
                                ],
                                [
                                    'name' => 'response_format',
                                    'contents' => 'diarized_json'
                                ],
                                [
                                    'name' => 'chunking_strategy',
                                    'contents' => '{"type":"server_vad"}'
                                ]
                            ],
                        ]);
                        
                        // Success - break out of retry loop
                        break;
                        
                    } finally {
                        // Always close the file handle
                        if (is_resource($fileHandle)) {
                            fclose($fileHandle);
                        }
                    }
                    
                } catch (\GuzzleHttp\Exception\RequestException $e) {
                    $lastException = $e;
                    $errorMessage = $e->getMessage();
                    
                    // Check if it's an SSL/TLS error or timeout
                    $isSslError = strpos($errorMessage, 'SSL') !== false || 
                                 strpos($errorMessage, 'TLS') !== false ||
                                 strpos($errorMessage, 'bad record mac') !== false ||
                                 strpos($errorMessage, 'ssl routines') !== false;
                    $isTimeout = strpos($errorMessage, 'timeout') !== false || 
                                strpos($errorMessage, 'timed out') !== false;
                    
                    if ($isSslError || $isTimeout) {
                        if ($attempt < $maxRetries) {
                            $waitTime = $retryDelay * $attempt; // Exponential backoff: 2s, 4s, 6s
                            Log::warning("Transcription attempt {$attempt} failed with " . ($isSslError ? 'SSL' : 'timeout') . " error, retrying in {$waitTime}s", [
                                'error' => $errorMessage,
                                'attempt' => $attempt,
                                'max_retries' => $maxRetries
                            ]);
                            sleep($waitTime);
                            continue;
                        } else {
                            Log::error("Transcription failed after {$maxRetries} attempts", [
                                'error' => $errorMessage,
                                'filename' => $filename
                            ]);
                            throw $e;
                        }
                    } else {
                        // Non-retryable error (e.g., authentication, validation) - fail immediately
                        Log::error("Transcription failed with non-retryable error", [
                            'error' => $errorMessage,
                            'attempt' => $attempt
                        ]);
                        throw $e;
                    }
                } catch (\Exception $e) {
                    $lastException = $e;
                    // Non-retryable error - fail immediately
                    Log::error("Transcription failed with exception", [
                        'error' => $e->getMessage(),
                        'attempt' => $attempt
                    ]);
                    throw $e;
                }
            }
            
            if (!$response) {
                // Clean up temp file before throwing
                if ($tempPath && file_exists($tempPath)) {
                    @unlink($tempPath);
                }
                throw $lastException ?: new \Exception('Failed to get transcription response after ' . $maxRetries . ' attempts');
            }

            // Clean up temp file after successful response
            if ($tempPath && file_exists($tempPath)) {
                @unlink($tempPath);
            }

            $responseData = json_decode($response->getBody(), true);
            
            if (!isset($responseData['text']) && !isset($responseData['segments'])) {
                throw new \Exception('Invalid transcription response');
            }

            // Extract transcript - diarized_json format provides segments with speaker info
            $transcript = $responseData['text'] ?? '';
            
            // Build transcript from segments if text not directly available
            if (empty($transcript) && isset($responseData['segments'])) {
                $transcriptParts = [];
                foreach ($responseData['segments'] as $segment) {
                    $transcriptParts[] = $segment['text'] ?? '';
                }
                $transcript = implode(' ', $transcriptParts);
            }
            
            // Extract diarized segments
            $diarizedSegments = [];
            $words = [];
            
            if (isset($responseData['segments'])) {
                // diarized_json format provides segments with speaker and word-level info
                foreach ($responseData['segments'] as $segment) {
                    $speaker = $segment['speaker'] ?? 'unknown';
                    $text = $segment['text'] ?? '';
                    
                    if (!empty($text)) {
                        $diarizedSegments[] = [
                            'speaker' => $speaker,
                            'text' => $text,
                            'start' => $segment['start'] ?? null,
                            'end' => $segment['end'] ?? null,
                        ];
                    }
                    
                    // Extract words from segment if available
                    if (isset($segment['words'])) {
                        foreach ($segment['words'] as $word) {
                            $words[] = [
                                'word' => $word['word'] ?? '',
                                'speaker' => $speaker,
                                'start' => $word['start'] ?? null,
                                'end' => $word['end'] ?? null,
                            ];
                        }
                    }
                }
            }

            $speakerCount = count(array_unique(array_column($diarizedSegments, 'speaker')));
            
            Log::info('Transcription completed', [
                'transcript_length' => strlen($transcript),
                'segments_count' => count($diarizedSegments),
                'speakers_detected' => $speakerCount
            ]);

            return [
                'transcript' => $transcript,
                'words' => $words,
                'diarized_segments' => $diarizedSegments,
                'language' => $responseData['language'] ?? null,
                'duration' => $responseData['duration'] ?? null,
            ];

        } catch (\Exception $e) {
            // Ensure temp file is cleaned up on any error
            if (isset($tempPath) && $tempPath && file_exists($tempPath)) {
                @unlink($tempPath);
            }
            Log::error('OpenAI transcription failed: ' . $e->getMessage());
            throw $e;
        }
    }

    /**
     * Download file from URL to temporary location (handles S3 URLs)
     */
    private function downloadFileFromUrl(string $url): ?string
    {
        try {
            // Check if it's an S3 URL
            if (strpos($url, 'amazonaws.com') !== false || strpos($url, 's3.') !== false) {
                $parsedUrl = parse_url($url);
                $path = ltrim($parsedUrl['path'], '/');
                
                $extension = pathinfo($path, PATHINFO_EXTENSION);
                if (empty($extension)) {
                    $extension = 'mp3';
                }
                
                $tempPath = tempnam(sys_get_temp_dir(), 'openai_audio_') . '.' . $extension;
                $fileContents = Storage::disk('s3')->get($path);
                
                if ($fileContents === false) {
                    throw new \Exception('Failed to read file from S3 storage');
                }
                
                file_put_contents($tempPath, $fileContents);
                return $tempPath;
            } else {
                // Regular URL - download directly
                $tempPath = tempnam(sys_get_temp_dir(), 'openai_audio_') . '.mp3';
                $fileContents = file_get_contents($url);
                
                if ($fileContents === false) {
                    return null;
                }

                file_put_contents($tempPath, $fileContents);
                return $tempPath;
            }
        } catch (\Exception $e) {
            Log::error('Failed to download file from URL: ' . $e->getMessage());
            return null;
        }
    }
}
