# ✅ Verify Queue Worker Setup

## Quick Verification Steps

### 1. Check if Queue Worker is Running

When you run `php artisan queue:work redis`, you should see:

```
[2025-01-23 10:00:00] Processing: App\Jobs\AnalyzeLabReportJob
[2025-01-23 10:00:20] Processed:  App\Jobs\AnalyzeLabReportJob
```

**If you see this, the worker is running correctly! ✅**

---

### 2. Check Redis Connection

**Option A: Test Redis Connection**
```bash
# In a new terminal
redis-cli ping
# Should return: PONG
```

**Option B: Test from Laravel**
```bash
php artisan tinker
>>> Redis::ping()
# Should return: "PONG"
```

---

### 3. Check .env Configuration

Make sure your `.env` file has:
```env
QUEUE_CONNECTION=redis

REDIS_HOST=127.0.0.1
REDIS_PASSWORD=null
REDIS_PORT=6379
```

---

### 4. Test Job Dispatch

**Test 1: Dispatch a test job**
```bash
php artisan tinker
>>> dispatch(new App\Jobs\AnalyzeLabReportJob(1, 'en'));
# Should return job ID
```

**Test 2: Check if job is in queue**
```bash
# In Redis CLI
redis-cli
> LLEN laravel_database_queues:default
# Should show number of jobs waiting
```

---

### 5. Common Issues & Solutions

#### Issue: "Connection refused" or "Could not connect to Redis"

**Solution:**
1. Make sure Redis server is running:
   ```bash
   # Windows (WSL)
   wsl
   sudo service redis-server start
   
   # Linux
   sudo service redis-server start
   
   # Mac
   brew services start redis
   ```

2. Check Redis is listening:
   ```bash
   redis-cli ping
   # Should return: PONG
   ```

#### Issue: Queue worker shows "No jobs available"

**This is normal!** It means:
- ✅ Worker is running correctly
- ✅ No jobs in queue (waiting for new jobs)
- ✅ When you dispatch a job, it will process immediately

#### Issue: Jobs not processing

**Check:**
1. Is queue worker running? (Keep the terminal open!)
2. Is Redis running? (`redis-cli ping`)
3. Is `.env` set to `QUEUE_CONNECTION=redis`?
4. Check logs: `tail -f storage/logs/laravel.log`

---

### 6. Expected Behavior

**When you upload a lab report:**
1. ✅ API returns immediately with `"status": "processing"`
2. ✅ Queue worker picks up the job
3. ✅ Worker processes OpenAI analysis (20-30 seconds)
4. ✅ Database is updated with results
5. ✅ Logs show completion

**Check logs:**
```bash
tail -f storage/logs/laravel.log
```

Look for:
- `🚀 Starting background lab report analysis job`
- `✅ Background lab report analysis completed successfully`

---

## ✅ Success Indicators

You'll know it's working when:

1. ✅ Queue worker terminal shows: `Processing: App\Jobs\AnalyzeLabReportJob`
2. ✅ API returns instantly (not waiting 20-30 seconds)
3. ✅ Logs show job completion
4. ✅ Database has updated status from `analyzing` to `completed`

---

## 🧪 Quick Test

1. **Start queue worker** (keep terminal open):
   ```bash
   php artisan queue:work redis
   ```

2. **In another terminal, test the API:**
   ```bash
   # Upload a lab report or trigger analysis
   # Should return immediately with "processing" status
   ```

3. **Watch queue worker terminal:**
   - Should show job being processed
   - Should complete in 20-30 seconds

4. **Check database:**
   ```bash
   php artisan tinker
   >>> App\Models\LabReport::latest()->first()->status
   # Should be 'completed' after processing
   ```

---

## 📝 Notes

- **Keep queue worker running!** If you close the terminal, jobs won't process
- **For production:** Use supervisor to keep worker running automatically
- **Multiple workers:** You can run multiple workers for parallel processing
