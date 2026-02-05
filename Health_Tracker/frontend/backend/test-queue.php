<?php
/**
 * Quick test script to verify queue setup
 * Run: php test-queue.php
 */

require __DIR__ . '/vendor/autoload.php';

$app = require_once __DIR__ . '/bootstrap/app.php';
$app->make('Illuminate\Contracts\Console\Kernel')->bootstrap();

echo "🔍 Testing Queue Setup...\n\n";

// Test 1: Check Redis connection
echo "1. Testing Redis connection...\n";
try {
    $redis = \Illuminate\Support\Facades\Redis::connection();
    $result = $redis->ping();
    if ($result === 'PONG' || $result === true) {
        echo "   ✅ Redis is connected!\n";
    } else {
        echo "   ❌ Redis connection failed\n";
    }
} catch (\Exception $e) {
    echo "   ❌ Redis connection error: " . $e->getMessage() . "\n";
    echo "   💡 Make sure Redis server is running: redis-server\n";
}

echo "\n";

// Test 2: Check queue configuration
echo "2. Checking queue configuration...\n";
$queueConnection = config('queue.default');
echo "   Queue connection: {$queueConnection}\n";

if ($queueConnection === 'redis') {
    echo "   ✅ Using Redis queue\n";
} else {
    echo "   ⚠️  Using {$queueConnection} queue (not Redis)\n";
    echo "   💡 Set QUEUE_CONNECTION=redis in .env\n";
}

echo "\n";

// Test 3: Test job dispatch
echo "3. Testing job dispatch...\n";
try {
    // Create a simple test job
    $job = new class implements \Illuminate\Contracts\Queue\ShouldQueue {
        use \Illuminate\Bus\Queueable, \Illuminate\Queue\SerializesModels;
        
        public function handle() {
            \Illuminate\Support\Facades\Log::info('Test job executed successfully');
            return true;
        }
    };
    
    dispatch($job);
    echo "   ✅ Job dispatched successfully!\n";
    echo "   💡 Check your queue worker terminal - you should see the job being processed\n";
} catch (\Exception $e) {
    echo "   ❌ Job dispatch failed: " . $e->getMessage() . "\n";
}

echo "\n";

// Test 4: Check if queue worker is needed
echo "4. Queue worker status...\n";
echo "   💡 Make sure you're running: php artisan queue:work redis\n";
echo "   💡 Keep that terminal open - jobs won't process if worker stops!\n";

echo "\n";
echo "✅ Setup verification complete!\n";
echo "\n";
echo "Next steps:\n";
echo "1. Make sure Redis is running: redis-cli ping (should return PONG)\n";
echo "2. Make sure queue worker is running: php artisan queue:work redis\n";
echo "3. Test by uploading a lab report or prescription\n";
echo "4. Watch the queue worker terminal for job processing\n";
