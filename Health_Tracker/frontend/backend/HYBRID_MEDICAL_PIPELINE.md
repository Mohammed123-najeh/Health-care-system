# Hybrid Medical Pipeline - Implementation Summary

## ✅ Implementation Complete

The `AiDoctorController` has been successfully refactored to implement the **Hybrid Medical Pipeline** using MiniCPM-V for image analysis.

---

## 🔧 Environment Variables

Make sure your `.env` file includes:

```env
# Ollama Configuration for Hybrid Medical Pipeline
OLLAMA_API_URL=http://127.0.0.1:11434/api/chat
OLLAMA_TEXT_MODEL=hf.co/unsloth/medgemma-4b-it-GGUF:Q4_K_M
OLLAMA_VISION_MODEL=minicpm-v
OLLAMA_TIMEOUT=180
```

**Important:**
- `OLLAMA_TEXT_MODEL`: MedGemma for Arabic medical text responses
- `OLLAMA_VISION_MODEL`: MiniCPM-V for image analysis (lightweight vision model)
- `OLLAMA_TIMEOUT`: Set to 180 seconds to handle both requests in the pipeline

---

## 🔄 Pipeline Logic

### **Scenario A: Text Only**
1. User sends text message
2. Request goes directly to `OLLAMA_TEXT_MODEL` (MedGemma)
3. System Prompt: "You are Dr. Gemini. Respond in Arabic JSON."
4. Returns JSON response in Arabic

### **Scenario B: Image Upload (Hybrid Pipeline)**

#### **Step 1 (The Eye): MiniCPM-V**
- **Model:** `OLLAMA_VISION_MODEL` (minicpm-v)
- **System Prompt:** "You are an expert Dermatologist & Radiologist. Analyze this image using the 'ABCDE' rule for skin lesions or general anomaly detection. Describe visual findings (shape, color, borders) strictly in ENGLISH. Do not give a final diagnosis, just clinical observation."
- **Input:** Image + user context
- **Output:** English clinical observation (raw description)

#### **Step 2 (The Brain): MedGemma Translation**
- **Model:** `OLLAMA_TEXT_MODEL` (MedGemma)
- **System Prompt:** "You are Dr. Gemini. Respond in Arabic JSON."
- **Input:** English clinical observation from Step 1 + conversation history
- **Task:**
  1. Translate to Arabic
  2. Format as empathetic medical response
  3. Detect emergencies (irregular borders, bleeding, asymmetry)
  4. Suggest 3 actions
  5. Return JSON
- **Output:** Structured JSON in Arabic

---

## 📋 Output Format (Always JSON)

```json
{
  "doctor_reply": "String (Arabic medical response)",
  "suggested_actions": ["Action 1", "Action 2", "Action 3"],
  "is_emergency": Boolean
}
```

---

## 🚨 Emergency Detection

The translation prompt (Step 2) detects emergencies based on English description keywords:

**Emergency Keywords:**
- 'irregular borders'
- 'bleeding'
- 'asymmetry'
- 'rapid growth'
- 'ulceration'
- 'nodular'
- 'induration'
- Similar concerning terms

If any of these are found, `is_emergency` is set to `true`.

---

## 🔍 Key Changes

### 1. **Constructor Updated**
- Changed `$ollamaModel` to `$textModel` and `$visionModel`
- Uses `OLLAMA_TEXT_MODEL` and `OLLAMA_VISION_MODEL` environment variables
- Timeout increased to 180 seconds

### 2. **Method Renamed**
- `processImageWithTwoStepPipeline()` → `processImageWithHybridPipeline()`
- Reflects the new "Hybrid Medical Pipeline" terminology

### 3. **Vision Model Updated**
- Using `minicpm-v` (lightweight vision model)
- Updated system prompt for expert Dermatologist/Radiologist role
- Uses ABCDE rule for skin lesion analysis

### 4. **Translation Prompt Enhanced**
- Explicit emergency detection rules
- Clear JSON format instructions
- Arabic response formatting

### 5. **Text-Only Flow**
- New method: `buildTextOnlyMessages()`
- Simplified system prompt: "You are Dr. Gemini. Respond in Arabic JSON."
- Direct routing to MedGemma

---

## 🧪 Testing

### Test Scenario A (Text Only):
1. Send a text message without an image
2. Should route directly to MedGemma
3. Response should be in Arabic JSON format

### Test Scenario B (Image Upload):
1. Upload a medical image (e.g., skin lesion, wound, etc.)
2. Should use Hybrid Pipeline:
   - Step 1: Llama 3.2 Vision analyzes image (English)
   - Step 2: MedGemma translates and formats (Arabic JSON)
3. Response should be in Arabic JSON format
4. Emergency detection should work if keywords are present

---

## 📝 Next Steps

1. **Update `.env` file** with the new variables:
   ```env
   OLLAMA_TEXT_MODEL=hf.co/unsloth/medgemma-4b-it-GGUF:Q4_K_M
   OLLAMA_VISION_MODEL=llama3.2-vision
   OLLAMA_TIMEOUT=180
   ```

2. **Ensure MiniCPM-V is installed:**
   ```bash
   ollama pull minicpm-v
   ```

3. **Clear Laravel cache:**
   ```bash
   php artisan config:clear
   php artisan cache:clear
   ```

4. **Restart backend server** to load new environment variables

5. **Test the pipeline** with both text-only and image uploads

---

## ⚠️ Important Notes

- **Timeout:** Set to 180s to accommodate both API calls in the pipeline
- **Vision Model:** MiniCPM-V must be installed via Ollama
- **Text Model:** MedGemma must be installed via Ollama
- **Emergency Detection:** Works based on English keywords from vision model output
- **JSON Format:** All responses must be strict JSON (no markdown)

---

## 🔗 Related Files

- `AiDoctorController.php` - Main controller implementation
- `.env` - Environment configuration
- `medicalChatService.jsx` - Frontend service (no changes needed)
- `dr-gemini.jsx` - Frontend UI (no changes needed)

---

## 📚 Documentation

For more details on the pipeline architecture, see:
- `TWO_STEP_VISION_PIPELINE.md` (previous implementation)
- `OLLAMA_SETUP.md` (Ollama setup guide)

