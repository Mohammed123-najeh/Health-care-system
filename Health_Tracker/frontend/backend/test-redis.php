<?php
/**
 * Quick Redis connection test
 * Run: php test-redis.php
 */

require __DIR__ . '/vendor/autoload.php';

$app = require_once __DIR__ . '/bootstrap/app.php';
$app->make('Illuminate\Contracts\Console\Kernel')->bootstrap();

echo "🔍 Testing Redis Connection...\n\n";

// Test 1: Check Redis client
$redisClient = config('database.redis.client', 'phpredis');
echo "1. Redis Client: {$redisClient}\n";

if ($redisClient === 'predis') {
    echo "   ✅ Using Predis (no PHP extension needed)\n";
} else {
    echo "   ⚠️  Using phpredis (requires PHP extension)\n";
    echo "   💡 If you get errors, change .env to: REDIS_CLIENT=predis\n";
}

echo "\n";

// Test 2: Try to connect
echo "2. Testing Redis connection...\n";
try {
    $result = \Illuminate\Support\Facades\Redis::ping();
    if ($result === 'PONG' || $result === true) {
        echo "   ✅ Redis is connected!\n";
        echo "   ✅ Redis is working correctly!\n";
    } else {
        echo "   ❌ Redis connection failed (unexpected response)\n";
    }
} catch (\Exception $e) {
    echo "   ❌ Redis connection error: " . $e->getMessage() . "\n";
    echo "\n";
    echo "   💡 Solutions:\n";
    echo "   1. Make sure Redis server is running\n";
    echo "      - WSL: wsl -e sudo service redis-server start\n";
    echo "      - Memurai: Check Windows Services\n";
    echo "   2. Check .env has:\n";
    echo "      REDIS_HOST=127.0.0.1\n";
    echo "      REDIS_PORT=6379\n";
    echo "   3. If using Predis, make sure .env has:\n";
    echo "      REDIS_CLIENT=predis\n";
}

echo "\n";

// Test 3: Check queue connection
echo "3. Queue connection...\n";
$queueConnection = config('queue.default');
echo "   Queue: {$queueConnection}\n";

if ($queueConnection === 'redis') {
    echo "   ✅ Using Redis queue\n";
} else {
    echo "   ⚠️  Using {$queueConnection} queue (not Redis)\n";
    echo "   💡 Change .env: QUEUE_CONNECTION=redis\n";
}

echo "\n";

// Test 4: Test basic operations
echo "4. Testing Redis operations...\n";
try {
    \Illuminate\Support\Facades\Redis::set('test_key', 'test_value');
    $value = \Illuminate\Support\Facades\Redis::get('test_key');
    \Illuminate\Support\Facades\Redis::del('test_key');
    
    if ($value === 'test_value') {
        echo "   ✅ Redis read/write works!\n";
    } else {
        echo "   ⚠️  Redis read/write test failed\n";
    }
} catch (\Exception $e) {
    echo "   ❌ Redis operations failed: " . $e->getMessage() . "\n";
}

echo "\n";
echo "✅ Test complete!\n";
echo "\n";
echo "Next steps:\n";
echo "1. If Redis is connected, update .env: QUEUE_CONNECTION=redis\n";
echo "2. Start queue worker: php artisan queue:work redis --timeout=900\n";
echo "3. Or use: START_REDIS_QUEUE_WORKER.bat\n";
