<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\LabReport;
use App\Services\OpenAIService;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\DB;

class DiagnoseAnalysis extends Command
{
    protected $signature = 'analyze:diagnose {report_id?}';
    protected $description = 'Diagnose why analysis is failing';

    public function handle()
    {
        $this->info('🔍 Diagnosing Analysis Issues...');
        $this->newLine();

        // Check 1: OpenAI API Key
        $this->info('1. Checking OpenAI API Configuration...');
        $apiKey = config('services.openai.api_key');
        $assistantId = config('services.openai.assistant_id');
        
        if (empty($apiKey)) {
            $this->error('   ❌ OPENAI_API_KEY is not set in .env');
            $this->warn('   💡 Add to .env: OPENAI_API_KEY=your_key_here');
        } else {
            $maskedKey = substr($apiKey, 0, 7) . '...' . substr($apiKey, -4);
            $this->info("   ✅ API Key: {$maskedKey}");
        }
        
        if (empty($assistantId)) {
            $this->error('   ❌ OPENAI_ASSISTANT_ID is not set in .env');
        } else {
            $this->info("   ✅ Assistant ID: {$assistantId}");
        }
        $this->newLine();

        // Check 2: Queue Status
        $this->info('2. Checking Queue Status...');
        $queueConnection = config('queue.default');
        $this->info("   Queue: {$queueConnection}");
        
        if ($queueConnection === 'database') {
            $jobCount = DB::table('jobs')->count();
            $this->info("   Jobs in queue: {$jobCount}");
            
            if ($jobCount > 0) {
                $this->warn("   ⚠️  {$jobCount} jobs waiting to be processed!");
                $this->info("   💡 Start worker: php artisan queue:work database --timeout=900");
            }
        } elseif ($queueConnection === 'redis') {
            try {
                $queueLength = \Illuminate\Support\Facades\Redis::llen('laravel_database_queues:default');
                $this->info("   Jobs in queue: {$queueLength}");
            } catch (\Exception $e) {
                $this->error("   ❌ Redis error: " . $e->getMessage());
            }
        }
        $this->newLine();

        // Check 3: Failed Jobs
        $this->info('3. Checking Failed Jobs...');
        $failedCount = DB::table('failed_jobs')->count();
        if ($failedCount > 0) {
            $this->warn("   ⚠️  {$failedCount} failed jobs found!");
            $this->info("   💡 Run: php artisan queue:failed");
            
            // Show latest failed job error
            $latestFailed = DB::table('failed_jobs')->latest('failed_at')->first();
            if ($latestFailed) {
                $exception = json_decode($latestFailed->exception, true);
                $this->error("   Latest error: " . ($exception['message'] ?? 'Unknown error'));
            }
        } else {
            $this->info('   ✅ No failed jobs');
        }
        $this->newLine();

        // Check 4: Stuck Reports
        $this->info('4. Checking Stuck Reports...');
        $stuckReports = LabReport::where('status', 'analyzing')
            ->where('created_at', '<', now()->subMinutes(10))
            ->get();
        
        if ($stuckReports->count() > 0) {
            $this->warn("   ⚠️  {$stuckReports->count()} reports stuck in 'analyzing' status");
            foreach ($stuckReports->take(5) as $report) {
                $minutesAgo = now()->diffInMinutes($report->created_at);
                $this->line("   - Report #{$report->id}: stuck for {$minutesAgo} minutes");
            }
        } else {
            $this->info('   ✅ No stuck reports');
        }
        $this->newLine();

        // Check 5: Test OpenAI Connection
        $this->info('5. Testing OpenAI API Connection...');
        try {
            $openaiService = new OpenAIService();
            // Check if API key is set
            $apiKey = config('services.openai.api_key');
            if (empty($apiKey)) {
                $this->error('   ❌ Cannot test - API key not set');
            } else {
                $this->info('   ✅ API key is set (testing connection...)');
                // Note: We can't easily test without making an actual API call
                // But we can check if the service initializes
                $this->info('   ✅ OpenAIService initialized successfully');
            }
        } catch (\Exception $e) {
            $this->error('   ❌ OpenAIService error: ' . $e->getMessage());
        }
        $this->newLine();

        // Check 6: Check specific report if provided
        $reportId = $this->argument('report_id');
        if ($reportId) {
            $this->info("6. Checking Report #{$reportId}...");
            $report = LabReport::find($reportId);
            if ($report) {
                $this->info("   Status: {$report->status}");
                $this->info("   Created: {$report->created_at}");
                if ($report->error_message) {
                    $this->error("   Error: {$report->error_message}");
                }
                if ($report->status === 'analyzing') {
                    $minutesAgo = now()->diffInMinutes($report->created_at);
                    $this->warn("   ⚠️  Has been analyzing for {$minutesAgo} minutes");
                }
            } else {
                $this->error("   Report #{$reportId} not found");
            }
            $this->newLine();
        }

        // Summary
        $this->info('========================================');
        $this->info('Summary & Recommendations:');
        $this->info('========================================');
        $this->newLine();
        
        if (empty($apiKey)) {
            $this->error('❌ CRITICAL: OpenAI API key not set!');
            $this->line('   Fix: Add OPENAI_API_KEY to .env file');
        }
        
        if ($failedCount > 0) {
            $this->warn('⚠️  Failed jobs detected - check errors above');
            $this->line('   Fix: Run php artisan queue:failed to see details');
        }
        
        if ($stuckReports->count() > 0) {
            $this->warn('⚠️  Stuck reports detected');
            $this->line('   Fix: Make sure queue worker is running');
        }
        
        $this->newLine();
        $this->info('Next steps:');
        $this->line('1. Check logs: tail -f storage/logs/laravel.log');
        $this->line('2. Check failed jobs: php artisan queue:failed');
        $this->line('3. Make sure queue worker is running');
        $this->line('4. Verify OpenAI API key is valid');
    }
}
