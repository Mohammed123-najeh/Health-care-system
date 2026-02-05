# 🔍 Diagnose Analysis Failure - Complete Guide

## Problem
Files upload correctly, but analysis doesn't complete. Reports stay in "analyzing" status.

## Quick Diagnosis

Run this command:
```bash
cd Health_Tracker/frontend/backend
php artisan analyze:diagnose
```

This will check:
1. ✅ OpenAI API key configuration
2. ✅ Queue status and jobs
3. ✅ Failed jobs
4. ✅ Stuck reports
5. ✅ OpenAI service initialization

---

## Common Causes & Fixes

### ❌ Cause 1: OpenAI API Key Not Set

**Symptoms:**
- Analysis never completes
- No errors in logs
- Status stays "analyzing"

**Check:**
```bash
php artisan analyze:diagnose
# Look for: "❌ OPENAI_API_KEY is not set"
```

**Fix:**
1. Get your OpenAI API key from: https://platform.openai.com/api-keys
2. Add to `.env`:
   ```env
   OPENAI_API_KEY=sk-...
   OPENAI_ASSISTANT_ID=asst_...
   ```
3. Clear config cache:
   ```bash
   php artisan config:clear
   ```

---

### ❌ Cause 2: Queue Worker Not Running

**Symptoms:**
- Jobs queued but never processed
- Status stays "analyzing"
- No logs showing job execution

**Check:**
```bash
php artisan queue:check-status
# Should show jobs in queue
```

**Fix:**
```bash
# Start queue worker
php artisan queue:work database --timeout=900 --verbose

# OR if using Redis:
php artisan queue:work redis --timeout=900 --verbose
```

**Keep the terminal open!** Jobs won't process if worker stops.

---

### ❌ Cause 3: OpenAI API Errors

**Symptoms:**
- Jobs fail silently
- Status changes to "failed"
- Error messages in logs

**Check:**
```bash
# Check failed jobs
php artisan queue:failed

# Check logs
tail -f storage/logs/laravel.log
```

**Common API Errors:**

1. **401 Unauthorized**
   - Invalid API key
   - Fix: Update `OPENAI_API_KEY` in `.env`

2. **429 Rate Limit**
   - Too many requests
   - Fix: Wait and retry, or upgrade OpenAI plan

3. **500 Server Error**
   - OpenAI service issue
   - Fix: Wait and retry later

4. **Timeout**
   - Request took too long
   - Fix: Already increased to 600 seconds

---

### ❌ Cause 4: Assistant ID Invalid

**Symptoms:**
- Thread creation works
- Run fails
- Error: "Invalid assistant"

**Check:**
```bash
php artisan analyze:diagnose
# Check Assistant ID
```

**Fix:**
1. Verify Assistant ID in OpenAI dashboard
2. Update `.env`:
   ```env
   OPENAI_ASSISTANT_ID=asst_...
   ```

---

### ❌ Cause 5: Message Parsing Fails

**Symptoms:**
- Assistant completes
- But analysis returns null
- Error: "Failed to parse structured response"

**Check logs for:**
- "No messages found in thread"
- "Failed to parse structured response"
- "Empty content in assistant message"

**Fix:**
- I've improved error handling and logging
- Check logs for specific parsing errors
- Assistant might not be returning JSON correctly

---

### ❌ Cause 6: Job Timeout

**Symptoms:**
- Job starts but times out
- Error: "Job timeout"
- Status changes to "failed"

**Fix:**
- Job timeout is now 900 seconds (15 minutes)
- Make sure queue worker uses: `--timeout=900`
- Large PDFs may need more time

---

## Step-by-Step Troubleshooting

### Step 1: Run Diagnostic
```bash
php artisan analyze:diagnose
```

### Step 2: Check Logs
```bash
tail -f storage/logs/laravel.log
```

Look for:
- `🚀 Starting background lab report analysis job`
- `📞 Calling OpenAI API...`
- `✅ OpenAI API returned analysis data`
- `❌ Background lab report analysis failed`

### Step 3: Check Failed Jobs
```bash
php artisan queue:failed
```

### Step 4: Check Queue Status
```bash
php artisan queue:check-status
```

### Step 5: Test OpenAI Connection
```bash
php artisan tinker
```

Then:
```php
>>> $service = new App\Services\OpenAIService();
>>> // If this doesn't throw error, API key is set
```

---

## Detailed Error Messages

### Error: "OpenAI API key is not set"
**Fix:** Add `OPENAI_API_KEY=sk-...` to `.env`

### Error: "OpenAI API error (401)"
**Fix:** API key is invalid - get new key from OpenAI

### Error: "No messages found in thread"
**Fix:** Assistant didn't respond - check assistant configuration

### Error: "Failed to parse structured response"
**Fix:** Assistant response format issue - check assistant instructions

### Error: "Assistant run timed out"
**Fix:** Analysis took too long - increase timeout or optimize file size

---

## Testing a Specific Report

```bash
php artisan analyze:diagnose {report_id}
```

Example:
```bash
php artisan analyze:diagnose 123
```

This will show detailed info about that specific report.

---

## Manual Test

Test OpenAI directly:

```bash
php artisan tinker
```

```php
>>> $service = new App\Services\OpenAIService();
>>> $result = $service->analyzeMedicalReportWithAssistant('https://your-s3-url.com/file.pdf', 'en');
>>> // Should return analysis array or null
```

---

## Summary Checklist

- [ ] OpenAI API key is set in `.env`
- [ ] Assistant ID is set in `.env`
- [ ] Queue worker is running
- [ ] No failed jobs (or errors are fixed)
- [ ] Logs show job execution
- [ ] OpenAI API is accessible
- [ ] File URLs are accessible (S3)

---

## Quick Fixes Applied

I've improved:
1. ✅ Better error handling in `getStructuredResponse`
2. ✅ More detailed logging at each step
3. ✅ Validation of API key and Assistant ID
4. ✅ Better exception messages
5. ✅ Diagnostic command to check everything

Run the diagnostic to see exactly what's wrong!
