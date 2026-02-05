# 🔧 Fix Stuck Analysis Issues

## Problem
Analysis jobs get stuck and don't complete.

## Root Causes & Fixes

### ✅ Fix 1: Queue Worker Timeout Too Short

**Problem:** Default queue worker timeout is 60 seconds, but OpenAI analysis takes 20-30+ seconds.

**Solution:** Start queue worker with longer timeout:

```bash
php artisan queue:work redis --timeout=900
```

Or for development:
```bash
php artisan queue:listen redis --timeout=900
```

### ✅ Fix 2: Job Timeout Increased

**Fixed in code:** Job timeout increased from 600s (10 min) to 900s (15 min) for large PDFs.

### ✅ Fix 3: Better Error Handling

**Fixed in code:** Added:
- Better exception handling
- Progress logging
- Retry backoff (60 seconds)
- Status tracking

### ✅ Fix 4: Check Queue Worker is Running

**Make sure queue worker is running:**
```bash
php artisan queue:work redis --timeout=900 --verbose
```

The `--verbose` flag shows detailed processing information.

---

## Quick Fix Steps

### Step 1: Stop Current Queue Worker
Press `Ctrl+C` in the queue worker terminal.

### Step 2: Restart with Correct Timeout
```bash
cd Health_Tracker/frontend/backend
php artisan queue:work redis --timeout=900 --verbose
```

### Step 3: Check for Stuck Jobs
```bash
# Check failed jobs
php artisan queue:failed

# Retry failed jobs
php artisan queue:retry all

# Clear stuck jobs (if needed)
php artisan queue:flush
```

### Step 4: Check Logs
```bash
tail -f storage/logs/laravel.log
```

Look for:
- `🚀 Starting background lab report analysis job`
- `📞 Calling OpenAI API...`
- `✅ OpenAI API returned analysis data`
- `✅ Background lab report analysis completed successfully`

---

## Common Issues

### Issue 1: Jobs Stuck in Queue

**Symptoms:**
- Jobs show in queue but never process
- Status stays "analyzing" forever

**Solution:**
1. Check queue worker is running
2. Check Redis connection: `redis-cli ping`
3. Restart queue worker with timeout: `php artisan queue:work redis --timeout=900`

### Issue 2: Jobs Timeout

**Symptoms:**
- Jobs start but fail after 60 seconds
- Error: "Job timeout"

**Solution:**
- Use `--timeout=900` when starting queue worker
- Job timeout is now 900 seconds (15 minutes)

### Issue 3: Jobs Fail Silently

**Symptoms:**
- No error messages
- Status stays "analyzing"

**Solution:**
- Check logs: `tail -f storage/logs/laravel.log`
- Check failed jobs: `php artisan queue:failed`
- Look for error messages in logs

### Issue 4: OpenAI API Hanging

**Symptoms:**
- Job processes but OpenAI API never returns
- Stuck at "Calling OpenAI API..."

**Solution:**
- Check OpenAI API key is valid
- Check internet connection
- Check OpenAI service status
- Look for timeout errors in logs

---

## Monitoring

### Check Job Status
```bash
php artisan tinker
>>> App\Models\LabReport::where('status', 'analyzing')->get(['id', 'status', 'created_at']);
```

### Check Queue Status
```bash
# Redis
redis-cli
> LLEN laravel_database_queues:default

# Database
php artisan tinker
>>> DB::table('jobs')->count();
```

### Check Failed Jobs
```bash
php artisan queue:failed
```

---

## Production Setup

For production, use Supervisor to keep queue worker running:

```ini
[program:laravel-worker]
process_name=%(program_name)s_%(process_num)02d
command=php /path/to/artisan queue:work redis --sleep=3 --tries=3 --timeout=900 --max-time=3600
autostart=true
autorestart=true
stopasgroup=true
killasgroup=true
user=www-data
numprocs=2
redirect_stderr=true
stdout_logfile=/path/to/worker.log
stopwaitsecs=3600
```

---

## Summary

**Key fixes:**
1. ✅ Increased job timeout to 900 seconds
2. ✅ Added better error handling and logging
3. ✅ Added retry backoff
4. ✅ Start queue worker with `--timeout=900`

**Command to use:**
```bash
php artisan queue:work redis --timeout=900 --verbose
```

This ensures jobs have enough time to complete OpenAI analysis.
