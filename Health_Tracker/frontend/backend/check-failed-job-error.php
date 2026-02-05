<?php
/**
 * Check detailed error from failed jobs
 */

require __DIR__ . '/vendor/autoload.php';

$app = require_once __DIR__ . '/bootstrap/app.php';
$app->make('Illuminate\Contracts\Console\Kernel')->bootstrap();

use Illuminate\Support\Facades\DB;

echo "Checking failed job errors...\n\n";

$failedJobs = DB::table('failed_jobs')
    ->where('queue', 'default')
    ->orderBy('failed_at', 'desc')
    ->limit(5)
    ->get();

foreach ($failedJobs as $job) {
    echo "========================================\n";
    echo "Job ID: {$job->uuid}\n";
    echo "Failed at: {$job->failed_at}\n";
    echo "Queue: {$job->queue}\n";
    echo "\n";
    
    $exception = json_decode($job->exception, true);
    
    if ($exception) {
        echo "Exception Class: " . ($exception['exception'] ?? 'Unknown') . "\n";
        echo "Message: " . ($exception['message'] ?? 'Unknown error') . "\n";
        echo "\n";
        
        if (isset($exception['trace'])) {
            echo "Stack Trace (first 10 lines):\n";
            $traceLines = explode("\n", $exception['trace']);
            foreach (array_slice($traceLines, 0, 10) as $line) {
                echo "  " . trim($line) . "\n";
            }
        }
    } else {
        echo "Exception: " . substr($job->exception, 0, 500) . "\n";
    }
    
    echo "\n";
}
