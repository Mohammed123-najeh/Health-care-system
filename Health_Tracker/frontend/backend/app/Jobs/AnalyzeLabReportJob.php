<?php

namespace App\Jobs;

use App\Models\LabReport;
use App\Services\OpenAIService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;
use Carbon\Carbon;

class AnalyzeLabReportJob implements ShouldQueue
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
    public $timeout = 900; // 15 minutes (increased for large PDFs)
    
    /**
     * The number of seconds to wait before retrying the job.
     *
     * @var int
     */
    public $backoff = 60; // Wait 1 minute before retry

    /**
     * Create a new job instance.
     *
     * @param int $labReportId
     * @param string $outputLanguage
     */
    public function __construct(
        public int $labReportId,
        public string $outputLanguage = 'en'
    ) {
        // Job is created with report ID and language preference
    }

    /**
     * Execute the job.
     *
     * @param OpenAIService $openAIService
     * @return void
     */
    public function handle(OpenAIService $openAIService): void
    {
        // Increase execution time limit for long-running analysis
        set_time_limit(900); // 15 minutes
        
        $startTime = microtime(true);
        
        Log::info('🚀 Starting background lab report analysis job', [
            'report_id' => $this->labReportId,
            'language' => $this->outputLanguage,
            'attempt' => $this->attempts(),
            'max_attempts' => $this->tries
        ]);

        // Get the lab report with fresh data
        $labReport = LabReport::find($this->labReportId);
        
        // If report doesn't exist, skip the job
        if (!$labReport) {
            Log::warning('Lab report not found, skipping job', [
                'report_id' => $this->labReportId
            ]);
            return; // Job completed (nothing to do)
        }

        // Check if already analyzed or not in analyzing status
        if ($labReport->status !== 'analyzing') {
            Log::warning('Report status is not analyzing, skipping job', [
                'report_id' => $this->labReportId,
                'current_status' => $labReport->status
            ]);
            
            // If already completed, don't do anything
            if ($labReport->status === 'completed') {
                Log::info('Report already completed, job skipped');
                return;
            }
            
            // If failed and this is first attempt, allow retry
            if ($labReport->status === 'failed' && $this->attempts() === 1) {
                Log::info('Report previously failed, resetting to analyzing for retry');
                $labReport->update(['status' => 'analyzing', 'error_message' => null]);
            } else {
                return;
            }
        }

        try {
            // Update status to show we're actively processing
            $labReport->touch(); // Update timestamp to show activity
            // Call OpenAI API (this runs in background - takes 20-30 seconds)
            Log::info('🤖 Calling OpenAI API for analysis...', [
                'report_id' => $this->labReportId,
                'file_url' => $labReport->original_file_url,
                'output_language' => $this->outputLanguage
            ]);

            $aiStartTime = microtime(true);
            
            // Log before API call
            Log::info('📞 Calling OpenAI API...', [
                'report_id' => $this->labReportId,
                'file_url' => $labReport->original_file_url,
                'timeout' => 360
            ]);
            
            try {
                $structuredAnalysis = $openAIService->analyzeMedicalReportWithAssistant(
                    $labReport->original_file_url,
                    $this->outputLanguage
                );
            } catch (\GuzzleHttp\Exception\RequestException $e) {
                Log::error('OpenAI API request exception', [
                    'report_id' => $this->labReportId,
                    'error' => $e->getMessage(),
                    'code' => $e->getCode(),
                    'response' => $e->hasResponse() ? $e->getResponse()->getBody()->getContents() : null
                ]);
                throw new \Exception('OpenAI API request failed: ' . $e->getMessage(), 0, $e);
            } catch (\Exception $e) {
                Log::error('OpenAI API general exception', [
                    'report_id' => $this->labReportId,
                    'error' => $e->getMessage(),
                    'trace' => $e->getTraceAsString()
                ]);
                throw $e;
            }
            
            $aiTime = round((microtime(true) - $aiStartTime) * 1000, 2);
            $aiSeconds = round($aiTime / 1000, 2);

            if (!$structuredAnalysis) {
                throw new \Exception('OpenAI service returned null analysis - check API response');
            }
            
            Log::info('✅ OpenAI API returned analysis data', [
                'report_id' => $this->labReportId,
                'has_extracted_labs' => !empty($structuredAnalysis['extracted_labs']),
                'has_key_findings' => !empty($structuredAnalysis['key_findings']),
                'api_time_seconds' => $aiSeconds
            ]);

            Log::info("⏱️ OpenAI API call completed: {$aiTime}ms ({$aiSeconds} seconds)");

            // Parse report date
            $parsedReportDate = null;
            if (!empty($structuredAnalysis['report_date'])) {
                $parsedReportDate = $this->parseReportDate($structuredAnalysis['report_date']);
            }

            // Update database with results
            $updateStartTime = microtime(true);
            $labReport->update([
                'structured_analysis' => $structuredAnalysis,
                'report_date' => $parsedReportDate,
                'document_type' => $structuredAnalysis['document_type'] ?? null,
                'patient_friendly_summary' => $structuredAnalysis['patient_friendly_summary'] ?? null,
                'analysis_result' => $structuredAnalysis, // Keep for backward compatibility
                'simplified_summary' => $structuredAnalysis['patient_friendly_summary'] ?? null,
                'recommendations' => $structuredAnalysis['next_to_discuss'] ?? null,
                'status' => 'completed',
                'analyzed_at' => now(),
            ]);
            $updateTime = round((microtime(true) - $updateStartTime) * 1000, 2);

            $totalTime = round((microtime(true) - $startTime) * 1000, 2);
            $totalSeconds = round($totalTime / 1000, 2);

            Log::info('✅ Background lab report analysis completed successfully', [
                'report_id' => $this->labReportId,
                'user_id' => $labReport->user_id,
                'labs_count' => count($structuredAnalysis['extracted_labs'] ?? []),
                'key_findings_count' => count($structuredAnalysis['key_findings'] ?? []),
                'timing' => [
                    'total_seconds' => $totalSeconds,
                    'openai_api' => $aiSeconds,
                    'database_update' => round($updateTime / 1000, 2),
                ]
            ]);

            // TODO: Send notification to user when analysis is complete
            // You can add push notification, email, or WebSocket notification here
            // Example: event(new LabReportAnalysisCompleted($labReport));

        } catch (\Exception $e) {
            Log::error('❌ Background lab report analysis failed', [
                'report_id' => $this->labReportId,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);

            // Update status to failed
            $labReport->update([
                'status' => 'failed',
                'error_message' => $e->getMessage()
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
        Log::error('Lab report analysis job failed after all retries', [
            'report_id' => $this->labReportId,
            'error' => $exception->getMessage(),
            'trace' => $exception->getTraceAsString()
        ]);

        $labReport = LabReport::find($this->labReportId);
        if ($labReport) {
            $labReport->update([
                'status' => 'failed',
                'error_message' => 'Analysis failed after multiple attempts: ' . $exception->getMessage()
            ]);
        }
    }

    /**
     * Parse report date from various formats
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
                        return $date->format('Y-m-d');
                    }
                } catch (\Exception $e) {
                    // Try next format
                    continue;
                }
            }

            // If all formats fail, try Carbon's flexible parser
            try {
                $date = Carbon::parse($dateString);
                return $date->format('Y-m-d');
            } catch (\Exception $e) {
                Log::warning('Failed to parse report date', [
                    'date_string' => $dateString,
                    'error' => $e->getMessage()
                ]);
                return null;
            }
        } catch (\Exception $e) {
            Log::warning('Error parsing report date', [
                'date_string' => $dateString,
                'error' => $e->getMessage()
            ]);
            return null;
        }
    }
}
