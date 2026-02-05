# Debug Guide: Fixing "!" Response for Image Analysis

## Problem
When uploading a tumor image, the AI responds with only "!" instead of analyzing the image.

## Possible Causes

### 1. **Ollama Vision Model Not Installed or Wrong Model Name**

**Check:**
```bash
ollama list
```

You should see `llava:latest` in the list. If not, install it:
```bash
ollama pull llava:latest
```

**Verify your `.env` file has:**
```env
OLLAMA_VISION_MODEL=llava:latest
```

Make sure the model name matches exactly what's in `ollama list`.

---

### 2. **Ollama Not Running or Not Accessible**

**Test Ollama connection:**
```bash
curl http://127.0.0.1:11434/api/tags
```

**If connection fails:**
- Make sure Ollama is running: `ollama serve`
- Check if port 11434 is blocked
- Verify `.env` has: `OLLAMA_API_URL=http://127.0.0.1:11434/api/chat`

---

### 3. **Image Format Issue**

Ollama vision models expect base64 strings without `data:` prefix. The code should handle this, but verify:

**Check Laravel logs:**
```bash
cd Health_Tracker/frontend/backend
tail -f storage/logs/laravel.log
```

Look for:
- `Image processed successfully` - confirms image was read
- `image_base64_length` - should be > 10000 for a normal image
- `Building message with image` - confirms image is being added
- `has_images: true` - confirms image is in the request

---

### 4. **Model Returning Short Response**

The model might be:
- Refusing to analyze (safety guardrails)
- Not understanding the Arabic prompt
- Returning minimal response

**Test the model directly:**

```bash
# Test with a simple English prompt first
curl http://127.0.0.1:11434/api/chat -d '{
  "model": "llava:latest",
  "messages": [
    {
      "role": "user",
      "content": "What do you see in this image? Describe it in detail.",
      "images": ["BASE64_STRING_HERE"]
    }
  ],
  "stream": false
}'
```

Replace `BASE64_STRING_HERE` with an actual base64 string of an image.

---

### 5. **Image Too Large**

Large images might cause issues. Check image size:

**In Laravel logs, look for:**
- `file_size` - should be reasonable (not too large)
- `base64_size` - base64 is ~33% larger than original

If image is very large (>5MB), compress it before upload.

---

### 6. **Check Actual Response from Ollama**

The logs should show the full response. Look for:

```
[timestamp] local.INFO: Ollama response received {"response_length":1,"response_preview":"!","full_response":"!"}
```

If you see `"full_response":"!"`, it means Ollama is actually returning "!" which suggests:
- The model is refusing/confused
- The image format is wrong
- The model isn't processing the image

---

## Step-by-Step Debugging

### Step 1: Verify Ollama Setup

```bash
# Check Ollama is running
curl http://127.0.0.1:11434/api/tags

# Check models installed
ollama list

# If llava:latest not found, install it
ollama pull llava:latest
```

### Step 2: Test Ollama Directly with Image

Create a test script to send an image directly to Ollama:

```bash
# Save base64 of an image to test.txt (first 1000 chars)
# Then test:
curl -X POST http://127.0.0.1:11434/api/chat \
  -H "Content-Type: application/json" \
  -d '{
    "model": "llava:latest",
    "messages": [
      {
        "role": "user",
        "content": "Describe this image in detail.",
        "images": ["BASE64_STRING"]
      }
    ],
    "stream": false
  }'
```

If this works, the issue is in our Laravel code. If not, the issue is with Ollama or the model.

### Step 3: Check Laravel Logs

```bash
cd Health_Tracker/frontend/backend
tail -n 100 storage/logs/laravel.log | grep -i "ollama\|image\|response"
```

Look for:
- `Image processed successfully` - confirms image upload worked
- `Building message with image` - confirms image is being added to request
- `Sending request to Ollama` - confirms request is being sent
- `Ollama response received` - shows actual response
- `full_response` - shows what Ollama actually returned

### Step 4: Verify .env Configuration

```env
OLLAMA_API_URL=http://127.0.0.1:11434/api/chat
OLLAMA_MODEL=hf.co/unsloth/medgemma-4b-it-GGUF:Q4_K_M
OLLAMA_VISION_MODEL=llava:latest
OLLAMA_TIMEOUT=120
```

**After updating .env:**
```bash
php artisan config:clear
php artisan cache:clear
```

Restart backend server.

---

## Quick Fixes to Try

### Fix 1: Try a Different Vision Model

If `llava:latest` doesn't work, try:
```bash
ollama pull llava:13b  # Larger, more capable
# or
ollama pull bakllava:latest  # Alternative vision model
```

Update `.env`:
```env
OLLAMA_VISION_MODEL=llava:13b
```

### Fix 2: Simplify the Prompt

The Arabic prompt might be confusing the model. Test with English first:

Temporarily change the system prompt to English to see if it works, then translate back.

### Fix 3: Check Image Processing

Verify the image is being processed correctly. Check logs for:
- `file_size` - should match actual image size
- `base64_valid: true` - confirms base64 is valid
- `has_images: true` - confirms image is in request

### Fix 4: Increase Timeout

If the model is slow, increase timeout:

```env
OLLAMA_TIMEOUT=180  # 3 minutes instead of 2
```

---

## Expected Log Output (Success)

When working correctly, you should see in logs:

```
[INFO] Image processed successfully: file_size=245678, base64_size=327567, base64_valid=true
[INFO] Building message with image: image_base64_length=327567
[INFO] Using vision model for image analysis: vision_model=llava:latest
[INFO] Sending request to Ollama: model=llava:latest, has_images=true
[INFO] Ollama response received: response_length=500, full_response="{...JSON...}"
[INFO] Successfully parsed JSON response: doctor_reply_length=400
```

---

## What to Share for Help

If the issue persists, share:
1. Output of `ollama list`
2. Output of `curl http://127.0.0.1:11434/api/tags`
3. Last 50 lines of `storage/logs/laravel.log` (after trying to upload an image)
4. Your `.env` file (Ollama section only)
5. Image file size (should be reasonable)

---

## Common Solutions

✅ **Model not installed:** `ollama pull llava:latest`
✅ **Wrong model name:** Check `.env` matches `ollama list` output exactly
✅ **Ollama not running:** `ollama serve`
✅ **Config cache:** `php artisan config:clear` and restart server
✅ **Image too large:** Compress image before upload
✅ **Base64 format:** Code should handle this automatically

---

## Next Steps After Installing Llava

1. ✅ Verify: `ollama list` shows `llava:latest`
2. ✅ Update `.env` with `OLLAMA_VISION_MODEL=llava:latest`
3. ✅ Clear cache: `php artisan config:clear`
4. ✅ Restart backend server
5. ✅ Test with image upload
6. ✅ Check logs if it still doesn't work

