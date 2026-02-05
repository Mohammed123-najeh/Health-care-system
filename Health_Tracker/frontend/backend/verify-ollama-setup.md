# Quick Setup Verification Guide

## ✅ Step 1: Check if Ollama is Running

Open a new terminal window and run:

```bash
# Test if Ollama is accessible
curl http://127.0.0.1:11434/api/tags
```

**Expected Result:** You should see JSON with your installed models including `llava`.

**If you get an error:** Start Ollama by running `ollama serve` in a separate terminal.

---

## ✅ Step 2: Verify Your .env File

Navigate to your backend directory:

```bash
cd Health_Tracker\frontend\backend
```

### Option A: Check if .env exists

**On Windows PowerShell:**
```powershell
Test-Path .env
```

If it returns `False`, you need to create it from `.env.example`:
```powershell
Copy-Item .env.example .env
```

### Option B: Manually check .env

Open `.env` file and make sure these lines exist (add them if missing):

```env
# Ollama Configuration
OLLAMA_API_URL=http://127.0.0.1:11434/api/chat
OLLAMA_MODEL=hf.co/unsloth/medgemma-4b-it-GGUF:Q4_K_M
OLLAMA_VISION_MODEL=llava:latest
OLLAMA_TIMEOUT=120
```

**Important:** Make sure there are NO spaces around the `=` sign, and the values match exactly as shown above.

---

## ✅ Step 3: Clear Laravel Config Cache

After updating `.env`, run:

```bash
cd Health_Tracker\frontend\backend
php artisan config:clear
php artisan cache:clear
```

This ensures Laravel picks up the new environment variables.

---

## ✅ Step 4: Restart Backend Server

If your backend is running:

1. **Stop it** (Press Ctrl+C in the terminal where it's running)

2. **Start it again:**
```bash
cd Health_Tracker\frontend\backend
php artisan serve --host=0.0.0.0 --port=8000
```

---

## ✅ Step 5: Test the Integration

### Test 1: Verify Models in Ollama

In a terminal where Ollama is accessible, run:
```bash
ollama list
```

You should see:
- ✅ `llava:latest` (for images)
- ✅ `hf.co/unsloth/medgemma-4b-it-GGUF:Q4_K_M` (for text)

### Test 2: Test Text Message

1. Open your app
2. Go to Dr. Gemini chat
3. Send a text message like "مرحباً"
4. Should get a response in Arabic (not refusal)

### Test 3: Test Image Analysis

1. In Dr. Gemini chat
2. Tap the image icon (📷)
3. Select or take a photo of a medical condition (tumor, skin issue, etc.)
4. Send a message like "يرجى تحليل هذه الصورة"

**Expected Behavior:**
- ✅ Image is uploaded
- ✅ AI analyzes the image (not refuse)
- ✅ Response in Arabic with medical observations
- ✅ Suggested actions provided
- ✅ Emergency detection if needed

---

## 🔧 Troubleshooting

### Issue: "Cannot connect to Ollama"

**Check:**
1. Is Ollama running? Run `ollama serve` in a terminal
2. Test connection: `curl http://127.0.0.1:11434/api/tags`
3. Check if port 11434 is blocked by firewall

### Issue: "Model not found"

**Check:**
1. Run `ollama list` to see installed models
2. If `llava:latest` is missing, run `ollama pull llava:latest`
3. Check `.env` file - `OLLAMA_VISION_MODEL` should be exactly `llava:latest`

### Issue: Still refusing medical consultations

**Check:**
1. Did you clear config cache? Run `php artisan config:clear`
2. Did you restart the backend server?
3. Check logs: `storage/logs/laravel.log` for errors
4. Make sure you're using `AiDoctorController` (not old `MedicalChatController`)

### Issue: Image not being analyzed

**Check:**
1. Is `llava:latest` installed? Run `ollama pull llava:latest`
2. Check `.env` has `OLLAMA_VISION_MODEL=llava:latest`
3. Check Laravel logs for image upload errors
4. Verify S3 is configured (images need to be uploaded first)

---

## 📋 Quick Checklist

- [ ] Ollama is running (`ollama serve`)
- [ ] `llava:latest` is installed (`ollama list` shows it)
- [ ] `.env` file exists and has all Ollama config
- [ ] `OLLAMA_VISION_MODEL=llava:latest` is in `.env`
- [ ] Laravel config cache cleared (`php artisan config:clear`)
- [ ] Backend server restarted
- [ ] Tested with text message - works
- [ ] Tested with image - analyzes (not refuses)

---

## 🎯 What Should Happen Now

### Before (What you were seeing):
❌ "I'm sorry I cannot give you medical consult"

### After (What should happen now):
✅ Image analysis in Arabic
✅ Medical observations about the image
✅ Suggestions for next steps
✅ Emergency detection if needed

---

## 📝 Quick Commands Reference

```bash
# Start Ollama server
ollama serve

# Check installed models
ollama list

# Install llava if missing
ollama pull llava:latest

# Test Ollama connection
curl http://127.0.0.1:11434/api/tags

# Clear Laravel cache
cd Health_Tracker\frontend\backend
php artisan config:clear

# Start Laravel backend
php artisan serve --host=0.0.0.0 --port=8000
```

---

## ✅ Success Indicators

You'll know it's working when:
1. ✅ Text messages work (Arabic responses, not refusals)
2. ✅ Image uploads work (image shows in chat)
3. ✅ Image analysis works (AI analyzes image, not refuses)
4. ✅ Responses are in Arabic
5. ✅ Medical observations are provided
6. ✅ Emergency detection works when needed

