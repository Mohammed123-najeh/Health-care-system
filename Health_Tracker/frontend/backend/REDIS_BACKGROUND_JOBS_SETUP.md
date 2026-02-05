# Redis Background Jobs Setup for OpenAI & Grok

## ✅ Implementation Complete

Background job processing has been implemented for:
- **Lab Report Analysis** (OpenAI) - `AnalyzeLabReportJob`
- **Prescription Analysis** (Grok) - `AnalyzePrescriptionJob`

---

## 📋 What Was Changed

### 1. Created Job Classes
- `app/Jobs/AnalyzeLabReportJob.php` - Handles OpenAI analysis in background
- `app/Jobs/AnalyzePrescriptionJob.php` - Handles Grok analysis in background

### 2. Updated Controllers
- `LabReportController::analyze()` - Now dispatches job instead of processing synchronously
- `MedicationController::analyzePrescription()` - Now dispatches job instead of processing synchronously

### 3. Benefits
- ✅ Users get instant response (0.1 seconds instead of 20-30 seconds)
- ✅ Better user experience (app doesn't freeze)
- ✅ Automatic retries (3 attempts)
- ✅ Error handling with failed job tracking
- ✅ Scalable (can run multiple workers)

---

## 🚀 Setup Instructions

### Option 1: Use Redis (Recommended for Production)

#### Step 1: Install Redis

**Windows:**
```bash
# Download from: https://github.com/microsoftarchive/redis/releases
# Or use WSL2:
wsl
sudo apt-get update
sudo apt-get install redis-server
```

**Linux:**
```bash
sudo apt-get update
sudo apt-get install redis-server
```

**Mac:**
```bash
brew install redis
```

#### Step 2: Start Redis Server

**Windows (WSL):**
```bash
wsl
sudo service redis-server start
```

**Linux/Mac:**
```bash
sudo service redis-server start
# or
redis-server
```

**Verify Redis is running:**
```bash
redis-cli ping
# Should return: PONG
```

#### Step 3: Update .env File

```env
# Change queue connection to redis
QUEUE_CONNECTION=redis

# Redis configuration
REDIS_HOST=127.0.0.1
REDIS_PASSWORD=null
REDIS_PORT=6379
REDIS_DB=0
REDIS_CACHE_DB=1
```

#### Step 4: Start Queue Worker

```bash
cd Health_Tracker/frontend/backend
php artisan queue:work redis
```

**For development (auto-restart on changes):**
```bash
php artisan queue:listen redis
```

---

### Option 2: Use Database Queue (No Redis Needed)

#### Step 1: Create Jobs Table

```bash
cd Health_Tracker/frontend/backend
php artisan queue:table
php artisan migrate
```

#### Step 2: Update .env File

```env
# Use database queue (already set by default)
QUEUE_CONNECTION=database
```

#### Step 3: Start Queue Worker

```bash
php artisan queue:work database
```

**For development:**
```bash
php artisan queue:listen database
```

---

## 🧪 Testing

### 1. Test Lab Report Analysis

```bash
# Make sure queue worker is running
php artisan queue:work redis  # or database

# In another terminal, test the endpoint
curl -X POST http://localhost:8000/api/lab-reports/123/analyze \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"language": "en"}'
```

**Expected Response (instant):**
```json
{
  "status": "processing",
  "message": "Analysis started. The report is being processed in the background...",
  "data": {
    "id": 123,
    "status": "analyzing"
  }
}
```

### 2. Monitor Queue Worker

You should see in the queue worker output:
```
[2025-01-23 10:00:00] Processing: App\Jobs\AnalyzeLabReportJob
[2025-01-23 10:00:20] Processed:  App\Jobs\AnalyzeLabReportJob
```

### 3. Check Job Status

```bash
# Check queue status
php artisan queue:monitor redis

# See failed jobs
php artisan queue:failed

# Retry failed jobs
php artisan queue:retry all
```

---

## 📊 How It Works

### Before (Synchronous)
```
User Request → Controller → OpenAI API (20-30s) → Response
              ⏸️ User waits 20-30 seconds ⏸️
```

### After (Background Job)
```
User Request → Controller → Dispatch Job → Response (0.1s)
              ✅ User gets instant response ✅

Meanwhile in background:
Redis/Database Queue → Worker → OpenAI API (20-30s) → Update DB
```

---

## 🔍 Monitoring & Debugging

### Check Queue Status

```bash
# Redis
redis-cli
> LLEN laravel_database_queues:default
> LRANGE laravel_database_queues:default 0 -1

# Database
php artisan tinker
>>> DB::table('jobs')->count()
```

### View Logs

```bash
tail -f storage/logs/laravel.log
```

Look for:
- `🚀 Starting background lab report analysis job`
- `✅ Background lab report analysis completed successfully`
- `❌ Background lab report analysis failed`

### Failed Jobs

```bash
# List failed jobs
php artisan queue:failed

# Retry specific job
php artisan queue:retry {job-id}

# Retry all failed jobs
php artisan queue:retry all

# Delete failed job
php artisan queue:forget {job-id}
```

---

## 🎯 Frontend Changes Needed

The frontend needs to handle the new response format:

### Before:
```javascript
// Expected immediate results
const response = await api.post(`/lab-reports/${id}/analyze`);
// response.data contains analysis results
```

### After:
```javascript
// Get processing status
const response = await api.post(`/lab-reports/${id}/analyze`);
// response.data.status = 'processing'
// response.data.data.status = 'analyzing'

// Poll for completion
const pollInterval = setInterval(async () => {
  const statusResponse = await api.get(`/lab-reports/${id}`);
  
  if (statusResponse.data.status === 'completed') {
    clearInterval(pollInterval);
    // Show results
    setAnalysis(statusResponse.data);
  } else if (statusResponse.data.status === 'failed') {
    clearInterval(pollInterval);
    // Show error
  }
}, 2000); // Check every 2 seconds
```

---

## ⚙️ Configuration Options

### Job Retry Settings

Edit job classes to customize:

```php
// app/Jobs/AnalyzeLabReportJob.php
public $tries = 3;        // Retry 3 times
public $timeout = 600;   // 10 minutes timeout
```

### Queue Connection

You can use different queues for different jobs:

```php
// Dispatch to specific queue
AnalyzeLabReportJob::dispatch($id, $lang)->onQueue('high-priority');

// Start worker for specific queue
php artisan queue:work redis --queue=high-priority
```

---

## 🚨 Troubleshooting

### Problem: Jobs not processing

**Solution:**
1. Make sure queue worker is running: `php artisan queue:work redis`
2. Check Redis is running: `redis-cli ping`
3. Check .env: `QUEUE_CONNECTION=redis`

### Problem: Jobs failing immediately

**Solution:**
1. Check logs: `tail -f storage/logs/laravel.log`
2. Check failed jobs: `php artisan queue:failed`
3. Verify OpenAI/Grok API keys are set

### Problem: Jobs stuck in queue

**Solution:**
1. Restart queue worker
2. Check for errors in logs
3. Verify database/Redis connection

---

## 📝 Next Steps

1. ✅ **Start queue worker** (required for jobs to process)
2. ✅ **Test with a lab report** upload
3. ✅ **Test with a prescription** upload
4. ⏳ **Update frontend** to poll for completion
5. ⏳ **Add notifications** when analysis completes (optional)
6. ⏳ **Add WebSocket** updates for real-time status (optional)

---

## 💡 Tips

- **Development:** Use `queue:listen` (auto-restarts on code changes)
- **Production:** Use `queue:work` (more efficient, use supervisor to keep it running)
- **Multiple Workers:** Run multiple workers for parallel processing
- **Priority Queues:** Use different queues for urgent vs normal jobs

---

## 📚 Additional Resources

- [Laravel Queues Documentation](https://laravel.com/docs/queues)
- [Redis Installation Guide](https://redis.io/docs/getting-started/)
- [Supervisor Setup (Production)](https://laravel.com/docs/queues#supervisor-configuration)
