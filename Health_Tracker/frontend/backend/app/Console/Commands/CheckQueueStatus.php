<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\Redis;
use Illuminate\Support\Facades\DB;
use App\Models\LabReport;

class CheckQueueStatus extends Command
{
    protected $signature = 'queue:check-status';
    protected $description = 'Check queue worker status and job processing';

    public function handle()
    {
        $this->info('🔍 Checking Queue Status...');
        $this->newLine();

        // Check 1: Queue connection
        $queueConnection = config('queue.default');
        $this->info("📋 Queue Connection: {$queueConnection}");

        // Check 2: Redis connection (if using Redis)
        if ($queueConnection === 'redis') {
            try {
                $result = Redis::ping();
                if ($result === 'PONG' || $result === true) {
                    $this->info('✅ Redis is connected');
                    
                    // Check queue length
                    $queueLength = Redis::llen('laravel_database_queues:default');
                    $this->info("📊 Jobs in queue: {$queueLength}");
                } else {
                    $this->error('❌ Redis connection failed');
                }
            } catch (\Exception $e) {
                $this->error('❌ Redis error: ' . $e->getMessage());
            }
        }

        // Check 3: Database queue (if using database)
        if ($queueConnection === 'database') {
            try {
                $jobCount = DB::table('jobs')->count();
                $this->info("📊 Jobs in queue: {$jobCount}");
            } catch (\Exception $e) {
                $this->error('❌ Database queue error: ' . $e->getMessage());
            }
        }

        // Check 4: Failed jobs
        try {
            $failedCount = DB::table('failed_jobs')->count();
            if ($failedCount > 0) {
                $this->warn("⚠️  Failed jobs: {$failedCount}");
                $this->info('   Run: php artisan queue:failed to see details');
            } else {
                $this->info('✅ No failed jobs');
            }
        } catch (\Exception $e) {
            $this->warn('⚠️  Could not check failed jobs');
        }

        // Check 5: Reports stuck in analyzing
        $stuckReports = LabReport::where('status', 'analyzing')
            ->where('created_at', '<', now()->subMinutes(10))
            ->count();
        
        if ($stuckReports > 0) {
            $this->warn("⚠️  Reports stuck in 'analyzing' status (>10 min): {$stuckReports}");
            $this->info('   These reports may need manual intervention');
        } else {
            $this->info('✅ No stuck reports');
        }

        // Check 6: Recent analyzing reports
        $recentAnalyzing = LabReport::where('status', 'analyzing')
            ->where('created_at', '>=', now()->subMinutes(10))
            ->count();
        
        if ($recentAnalyzing > 0) {
            $this->info("⏳ Reports currently analyzing (last 10 min): {$recentAnalyzing}");
        }

        $this->newLine();
        $this->info('💡 Make sure queue worker is running:');
        $this->line('   php artisan queue:work ' . $queueConnection . ' --timeout=900 --verbose');
    }
}
