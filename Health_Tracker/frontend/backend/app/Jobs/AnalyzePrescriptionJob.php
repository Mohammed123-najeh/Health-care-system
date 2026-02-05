<?php

namespace App\Jobs;

use App\Models\MedicationAnalysis;
use App\Services\GrokService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;

class AnalyzePrescriptionJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    /**
     * The number of times the job may be attempted.
     *
     * @var int
     */
    public $tries = 3;

    /**
     * The number of seconds the job can run before timing out.
     *
     * @var int
     */
    public $timeout = 600; // 10 minutes (increased for large images)
    
    /**
     * The number of seconds to wait before retrying the job.
     *
     * @var int
     */
    public $backoff = 60; // Wait 1 minute before retry

    /**
     * Create a new job instance.
     *
     * @param string $imageUrl
     * @param int $userId
     * @param string $language
     */
    public function __construct(
        public string $imageUrl,
        public int $userId,
        public string $language = 'en'
    ) {
        // Job is created with image URL, user ID, and language preference
    }

    /**
     * Execute the job.
     *
     * @param GrokService $grokService
     * @return void
     */
    public function handle(GrokService $grokService): void
    {
        // Increase execution time limit for long-running analysis
        set_time_limit(600); // 10 minutes
        
        $startTime = microtime(true);
        
        Log::info('🚀 Starting background prescription analysis job', [
            'user_id' => $this->userId,
            'image_url' => $this->imageUrl,
            'language' => $this->language,
            'attempt' => $this->attempts(),
            'max_attempts' => $this->tries
        ]);

        try {
            // Call Grok API (this runs in background - takes 10-20 seconds)
            Log::info('🤖 Calling Grok API for prescription analysis...', [
                'user_id' => $this->userId,
                'image_url' => $this->imageUrl,
                'language' => $this->language
            ]);

            $aiStartTime = microtime(true);
            
            // Log before API call
            Log::info('📞 Calling Grok API...', [
                'user_id' => $this->userId,
                'image_url' => $this->imageUrl,
                'timeout' => 120
            ]);
            
            try {
                $analysis = $grokService->analyzePrescription($this->imageUrl, $this->language);
            } catch (\GuzzleHttp\Exception\RequestException $e) {
                Log::error('Grok API request exception', [
                    'user_id' => $this->userId,
                    'error' => $e->getMessage(),
                    'code' => $e->getCode(),
                    'response' => $e->hasResponse() ? $e->getResponse()->getBody()->getContents() : null
                ]);
                throw new \Exception('Grok API request failed: ' . $e->getMessage(), 0, $e);
            } catch (\Exception $e) {
                Log::error('Grok API general exception', [
                    'user_id' => $this->userId,
                    'error' => $e->getMessage(),
                    'trace' => $e->getTraceAsString()
                ]);
                throw $e;
            }
            
            $aiTime = round((microtime(true) - $aiStartTime) * 1000, 2);
            $aiSeconds = round($aiTime / 1000, 2);

            if (!$analysis) {
                throw new \Exception('Grok service returned null - check logs for details');
            }
            
            Log::info('✅ Grok API returned analysis data', [
                'user_id' => $this->userId,
                'has_medications' => !empty($analysis['medications']),
                'has_summary' => !empty($analysis['summary']),
                'api_time_seconds' => $aiSeconds
            ]);

            Log::info("⏱️ Grok API call completed: {$aiTime}ms ({$aiSeconds} seconds)");

            // Save analysis to database
            $saveStartTime = microtime(true);
            $medicationAnalysis = MedicationAnalysis::create([
                'user_id' => $this->userId,
                'image_url' => $this->imageUrl,
                'summary' => $analysis['summary'] ?? null,
                'analysis' => $analysis,
                'medications' => $analysis['medications'] ?? null,
                'recommendations' => $analysis['recommendations'] ?? null,
            ]);
            $saveTime = round((microtime(true) - $saveStartTime) * 1000, 2);

            $totalTime = round((microtime(true) - $startTime) * 1000, 2);
            $totalSeconds = round($totalTime / 1000, 2);

            Log::info('✅ Background prescription analysis completed successfully', [
                'user_id' => $this->userId,
                'analysis_id' => $medicationAnalysis->id,
                'medications_count' => count($analysis['medications'] ?? []),
                'timing' => [
                    'total_seconds' => $totalSeconds,
                    'grok_api' => $aiSeconds,
                    'database_save' => round($saveTime / 1000, 2),
                ]
            ]);

            // TODO: Send notification to user when analysis is complete
            // You can add push notification, email, or WebSocket notification here
            // Example: event(new PrescriptionAnalysisCompleted($medicationAnalysis));

        } catch (\Exception $e) {
            Log::error('❌ Background prescription analysis failed', [
                'user_id' => $this->userId,
                'image_url' => $this->imageUrl,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);

            // Re-throw to trigger retry mechanism
            throw $e;
        }
    }

    /**
     * Handle a job failure after all retries are exhausted.
     *
     * @param \Throwable $exception
     * @return void
     */
    public function failed(\Throwable $exception): void
    {
        Log::error('Prescription analysis job failed after all retries', [
            'user_id' => $this->userId,
            'image_url' => $this->imageUrl,
            'error' => $exception->getMessage(),
            'trace' => $exception->getTraceAsString()
        ]);

        // Optionally, you could create a failed analysis record
        // or send an error notification to the user
    }
}
