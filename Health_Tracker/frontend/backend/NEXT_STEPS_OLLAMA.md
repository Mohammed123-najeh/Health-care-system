# Next Steps After Installing Llava Model

## ✅ Step 1: Verify Llava Installation

You should have already run:
```bash
ollama pull llava:latest
```

To verify it's installed, run:
```bash
ollama list
```

You should see both models:
- `llava:latest` (for image analysis)
- `hf.co/unsloth/medgemma-4b-it-GGUF:Q4_K_M` (for text-only conversations)

---

## ✅ Step 2: Make Sure Ollama is Running

Open a terminal and start Ollama server:
```bash
ollama serve
```

Keep this terminal window open - Ollama needs to be running in the background.

**On Windows:** If you installed Ollama as a service, it might already be running. Check by opening `http://127.0.0.1:11434` in your browser - you should see Ollama's status.

---

## ✅ Step 3: Update Your .env File

Navigate to your backend directory:
```bash
cd Health_Tracker/frontend/backend
```

Open your `.env` file and add these lines (or update if they exist):

```env
# Ollama Configuration
OLLAMA_API_URL=http://127.0.0.1:11434/api/chat
OLLAMA_MODEL=hf.co/unsloth/medgemma-4b-it-GGUF:Q4_K_M
OLLAMA_VISION_MODEL=llava:latest
OLLAMA_TIMEOUT=120
```

**Important:** Make sure `OLLAMA_VISION_MODEL=llava:latest` is set exactly as shown above.

---

## ✅ Step 4: Clear Laravel Cache

After updating `.env`, clear Laravel's configuration cache:

```bash
cd Health_Tracker/frontend/backend
php artisan config:clear
php artisan cache:clear
```

This ensures Laravel picks up the new environment variables.

---

## ✅ Step 5: Restart Your Laravel Backend

If your backend is running, restart it:

1. Stop the current backend server (Ctrl+C)
2. Start it again:
```bash
cd Health_Tracker/frontend/backend
php artisan serve --host=0.0.0.0 --port=8000
```

---

## ✅ Step 6: Test the Setup

### Test 1: Check Ollama is Accessible

Open a browser or use curl:
```bash
curl http://127.0.0.1:11434/api/tags
```

You should see a JSON response with your installed models including `llava`.

### Test 2: Test Text-Only Message

Send a regular text message through your app (Dr. Gemini chat) - it should work with the medgemma model.

### Test 3: Test Image Analysis

1. Open your app
2. Go to Dr. Gemini chat
3. Upload an image (tumor, skin condition, etc.)
4. Send a message like "يرجى تحليل هذه الصورة"

The AI should now:
- ✅ Analyze the image (not refuse)
- ✅ Provide medical observations in Arabic
- ✅ Suggest next steps
- ✅ Detect emergencies if needed

---

## 🔧 Troubleshooting

### Issue: "Cannot connect to Ollama"

**Solution:**
1. Make sure Ollama is running: `ollama serve`
2. Check the URL in `.env`: Should be `http://127.0.0.1:11434/api/chat`
3. Test connection: `curl http://127.0.0.1:11434/api/tags`

### Issue: "Model not found: llava:latest"

**Solution:**
1. Verify installation: `ollama list`
2. If not listed, pull it: `ollama pull llava:latest`
3. Check the model name in `.env` matches exactly

### Issue: Still getting "I cannot give medical consult"

**Solution:**
1. Clear Laravel cache: `php artisan config:clear`
2. Restart backend server
3. Check logs: `storage/logs/laravel.log`
4. Make sure you're using the updated `AiDoctorController`

### Issue: Image analysis not working

**Solution:**
1. Verify llava is installed: `ollama list`
2. Check `.env` has `OLLAMA_VISION_MODEL=llava:latest`
3. Make sure image is being uploaded (check S3 logs)
4. Check Laravel logs for errors

---

## 📋 Quick Checklist

- [ ] Llava model installed (`ollama pull llava:latest`)
- [ ] Ollama server running (`ollama serve`)
- [ ] `.env` file updated with `OLLAMA_VISION_MODEL=llava:latest`
- [ ] Laravel config cache cleared (`php artisan config:clear`)
- [ ] Backend server restarted
- [ ] Tested with image upload

---

## 🎯 Expected Behavior

### Text-Only Message:
- Uses `medgemma-4b-it-GGUF` model
- Responds in Arabic
- Provides medical consultation
- Doesn't refuse help

### Image + Message:
- Automatically switches to `llava:latest` model
- Analyzes the image
- Provides medical observations in Arabic
- Can detect tumors, lesions, infections, etc.
- Suggests next steps
- Detects emergencies if needed

---

## 📝 Notes

- **Text messages** use `OLLAMA_MODEL` (medgemma)
- **Image messages** automatically use `OLLAMA_VISION_MODEL` (llava)
- The system prompt explicitly allows medical consultations
- All responses are in Arabic
- Emergency detection works for both text and images

---

If you encounter any issues, check:
1. Laravel logs: `storage/logs/laravel.log`
2. Ollama is running and accessible
3. Models are installed correctly
4. `.env` file is configured properly

