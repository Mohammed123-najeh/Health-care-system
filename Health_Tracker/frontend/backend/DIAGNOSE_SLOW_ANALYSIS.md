# 🔍 Diagnose Slow Analysis Issue

## Problem
Analysis takes much longer than before (30-40 seconds). Reports stay in "analyzing" status for too long.

## Quick Diagnosis

### Step 1: Check Queue Status
```bash
cd Health_Tracker/frontend/backend
php artisan queue:check-status
```

This will show:
- ✅ Queue connection type
- ✅ Jobs in queue
- ✅ Failed jobs
- ✅ Stuck reports
- ✅ Queue worker status

### Step 2: Check if Queue Worker is Running

**Look for this process:**
```bash
# Windows PowerShell
Get-Process | Where-Object {$_.ProcessName -like "*php*" -and $_.CommandLine -like "*queue:work*"}

# Or check manually - you should have a terminal running:
php artisan queue:work redis --timeout=900
```

**If queue worker is NOT running:**
- Jobs will stay in queue forever
- Status will stay "analyzing"
- Analysis will never complete

### Step 3: Check Logs
```bash
tail -f storage/logs/laravel.log
```

Look for:
- `🚀 Starting background lab report analysis job` - Job started
- `📞 Calling OpenAI API...` - API call started
- `✅ OpenAI API returned analysis data` - API completed
- `✅ Background lab report analysis completed successfully` - Job completed

**If you DON'T see these logs:**
- Queue worker is not processing jobs
- Jobs are stuck in queue

### Step 4: Check Failed Jobs
```bash
php artisan queue:failed
```

If there are failed jobs, they show why analysis failed.

---

## Common Causes & Fixes

### ❌ Cause 1: Queue Worker Not Running

**Symptoms:**
- Reports stay "analyzing" forever
- No logs showing job processing
- Jobs in queue but never processed

**Fix:**
```bash
php artisan queue:work redis --timeout=900 --verbose
```

**Keep this terminal open!** If you close it, jobs stop processing.

### ❌ Cause 2: Redis Not Running

**Symptoms:**
- Error: "Connection refused"
- Jobs not being queued

**Fix:**
```bash
# Check Redis
redis-cli ping
# Should return: PONG

# If not running:
# Windows (WSL)
wsl
sudo service redis-server start

# Linux
sudo service redis-server start
```

### ❌ Cause 3: Jobs Failing and Retrying

**Symptoms:**
- Analysis takes 3x longer (retrying 3 times)
- Multiple error logs
- Eventually fails

**Fix:**
```bash
# Check failed jobs
php artisan queue:failed

# See error details
php artisan queue:failed-table
```

### ❌ Cause 4: OpenAI API Slow/Hanging

**Symptoms:**
- Job starts but hangs at "Calling OpenAI API..."
- Takes 5+ minutes
- Eventually times out

**Fix:**
- Check OpenAI API status
- Check internet connection
- Check API key is valid
- Look for timeout errors in logs

### ❌ Cause 5: Queue Worker Timeout Too Short

**Symptoms:**
- Job starts but fails after 60 seconds
- Error: "Job timeout"

**Fix:**
```bash
# Restart with longer timeout
php artisan queue:work redis --timeout=900 --verbose
```

---

## Automatic Fallback

**I've added automatic fallback!** If queue is not available, the system will:
1. Detect queue is not working
2. Process analysis synchronously (old way)
3. Return results immediately

This ensures analysis always works, even if queue is down.

---

## Quick Fix Checklist

1. ✅ **Run diagnostic:**
   ```bash
   php artisan queue:check-status
   ```

2. ✅ **Start queue worker:**
   ```bash
   php artisan queue:work redis --timeout=900 --verbose
   ```

3. ✅ **Check Redis:**
   ```bash
   redis-cli ping
   ```

4. ✅ **Check logs:**
   ```bash
   tail -f storage/logs/laravel.log
   ```

5. ✅ **Check failed jobs:**
   ```bash
   php artisan queue:failed
   ```

---

## Expected Behavior

### With Queue Worker Running:
1. Upload file → Instant response
2. Job queued → Status "analyzing"
3. Queue worker processes → 20-30 seconds
4. Database updated → Status "completed"

### Without Queue Worker:
1. Upload file → Instant response
2. **Fallback activated** → Processes synchronously
3. Analysis completes → 20-30 seconds
4. Returns results → Status "completed"

---

## Monitoring

### Real-time Monitoring
```bash
# Watch queue worker output
php artisan queue:work redis --timeout=900 --verbose

# Watch logs
tail -f storage/logs/laravel.log

# Watch queue status
watch -n 5 'php artisan queue:check-status'
```

### Check Stuck Reports
```bash
php artisan tinker
>>> App\Models\LabReport::where('status', 'analyzing')
    ->where('created_at', '<', now()->subMinutes(10))
    ->get(['id', 'status', 'created_at']);
```

---

## Summary

**Most likely cause:** Queue worker is not running!

**Quick fix:**
```bash
php artisan queue:work redis --timeout=900 --verbose
```

**If that doesn't work:** The system will automatically fallback to synchronous processing, so analysis will still work (just slower response time).

Run the diagnostic command to see exactly what's wrong:
```bash
php artisan queue:check-status
```
