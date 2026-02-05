# Two-Step Vision Pipeline Implementation

## Problem
The Llava vision model outputs garbage characters (encoding errors) when trying to speak Arabic directly.

## Solution
Implemented a **two-step vision pipeline** that separates vision analysis (English) from translation/formatting (Arabic).

## Architecture

### Step 1: Vision Analysis (Llava - English)
- **Model:** `OLLAMA_VISION_MODEL` (default: `llava:latest`)
- **Language:** English
- **Purpose:** Analyze the medical image and describe findings in English
- **System Prompt:** "You are a medical image analysis assistant. Describe the medical symptoms, conditions, or findings in this image clearly in ENGLISH. Be detailed and professional. Do not use JSON format. Just provide a clear English description of what you see in the image."
- **Output:** Plain English text description of medical findings

### Step 2: Translation & Formatting (MedGemma - Arabic)
- **Model:** `OLLAMA_MODEL` (default: `hf.co/unsloth/medgemma-4b-it-GGUF:Q4_K_M`)
- **Language:** Arabic
- **Purpose:** Translate English description to Arabic and format as JSON response
- **System Prompt:** "You are Dr. Gemini, a professional and empathetic medical assistant. Your language is Arabic. You translate English medical observations to Arabic and format them as structured medical responses in JSON format."
- **Input:** English description from Step 1 + conversation history + original user message
- **Output:** Structured JSON with Arabic medical response

## Flow Diagram

```
User uploads image
       ↓
[Step 1: Llava Vision Model]
   Image → English Description
       ↓
[Step 2: MedGemma Text Model]
   English Description → Arabic JSON Response
       ↓
Return to Frontend (React Native)
```

## Implementation Details

### When Image is Present
1. Image is uploaded and converted to base64
2. **Step 1:** Send image to Llava with English prompt
3. Receive English description
4. **Step 2:** Send English description to MedGemma with translation prompt
5. Receive Arabic JSON response
6. Return formatted response to frontend

### When No Image (Text Only)
- Uses standard single-step pipeline with MedGemma
- Uses Arabic prompts directly
- No changes to existing text-only flow

## Code Structure

### Main Method: `chat()`
- Detects if image is present
- Routes to appropriate pipeline:
  - **Image present:** `processImageWithTwoStepPipeline()`
  - **Text only:** `buildMessages()` + `callOllama()`

### Step 1 Method: `processImageWithTwoStepPipeline()`
- Handles both steps sequentially
- Manages error handling and logging
- Returns formatted JSON response

### Step 1 Helper: `callOllamaVisionModel()`
- Calls Llava model with English prompt
- Returns English description string

### Step 1 Helper: `getVisionAnalysisPrompt()`
- Builds English prompt for image analysis
- Includes user context if provided

### Step 2 Helper: `getTranslationPrompt()`
- Builds translation/formatting prompt for MedGemma
- Includes English description from Step 1
- Includes conversation history
- Includes original user message

### Step 2: Uses `callOllama()`
- Reuses existing text model caller
- Uses MedGemma model (not vision model)
- Returns parsed JSON response

## Environment Variables

```env
# Vision Model (Step 1 - English)
OLLAMA_VISION_MODEL=llava:latest

# Text Model (Step 2 - Arabic)
OLLAMA_MODEL=hf.co/unsloth/medgemma-4b-it-GGUF:Q4_K_M

# API Configuration
OLLAMA_API_URL=http://127.0.0.1:11434/api/chat
OLLAMA_TIMEOUT=120  # Increased timeout for two sequential calls
```

## Benefits

1. **Fixes Encoding Issues:** Llava works in English (its native language)
2. **Better Arabic Quality:** MedGemma specializes in Arabic medical responses
3. **Separation of Concerns:** Vision analysis separate from language/formatting
4. **Maintains Compatibility:** Text-only flow unchanged
5. **Better Error Handling:** Each step can be debugged independently

## Logging

The implementation includes detailed logging:

### Step 1 Logs:
- `Step 1: Starting vision analysis with Llava (English)`
- `Calling Ollama Vision Model`
- `Ollama Vision Model response received`
- `Step 1 complete: English description received`

### Step 2 Logs:
- `Step 2: Starting translation and formatting with MedGemma (Arabic)`
- `Calling Ollama API` (using text model)
- `Ollama response received`
- `Step 2 complete: Arabic response formatted`

## Error Handling

If Step 1 fails:
- Returns helpful error message in Arabic
- Suggests retry or text-only description

If Step 2 fails:
- Returns helpful error message in Arabic
- Includes the English description for debugging

If both steps succeed:
- Returns formatted JSON with Arabic medical response
- Includes suggested actions and emergency detection

## Testing

To test the two-step pipeline:

1. **Upload an image** (e.g., tumor, lesion, wound)
2. **Send a message** (optional, provides context)
3. **Check logs** for both Step 1 and Step 2 execution
4. **Verify response** is in Arabic and properly formatted JSON

## Troubleshooting

### Step 1 Returns Empty/Short Response
- Check if `llava:latest` is installed: `ollama list`
- Verify image format is correct (PNG/JPEG)
- Check image size (not too large)
- Review Llava logs for errors

### Step 2 Returns Malformed JSON
- Check if MedGemma model is installed: `ollama list`
- Review translation prompt in logs
- Check if English description from Step 1 is valid
- Verify MedGemma response in logs

### Timeout Issues
- Increase `OLLAMA_TIMEOUT` to 180 or higher
- Check if both models are loaded in memory
- Ensure Ollama server has sufficient resources

## Performance Considerations

- **Two Sequential Calls:** Adds latency (~2x single call)
- **Timeout Setting:** Should be sufficient for both calls (120s default)
- **Memory Usage:** Both models may need to be loaded
- **Optimization:** Could be parallelized for batch processing (future enhancement)

## Future Enhancements

1. **Caching:** Cache English descriptions for repeated images
2. **Parallel Processing:** Process multiple images in parallel
3. **Streaming:** Stream Step 1 response to Step 2 as it generates
4. **Fallback:** Automatic fallback to single-step if Step 1 fails
5. **Metrics:** Track Step 1 vs Step 2 performance separately

