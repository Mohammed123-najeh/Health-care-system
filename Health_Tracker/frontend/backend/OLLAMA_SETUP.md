# Ollama AI Doctor Setup Guide

## Overview

The AI Doctor Chat feature uses a local Ollama instance running a medical LLM model. This provides privacy and cost-effective AI medical assistance.

## Prerequisites

1. **Ollama installed and running** on your server
2. **Medical model downloaded** in Ollama
3. **Laravel backend** configured

## Step 1: Install Ollama

If you haven't installed Ollama yet:

```bash
# On Linux/Mac
curl -fsSL https://ollama.com/install.sh | sh

# On Windows
# Download from https://ollama.com/download
```

## Step 2: Pull the Medical Model and Vision Model

### For Text-Only Conversations:
```bash
ollama pull hf.co/unsloth/medgemma-4b-it-GGUF:Q4_K_M
```

### For Image Analysis (Required for tumor/image analysis):
```bash
ollama pull llava:latest
# or
ollama pull llava:13b
# or
ollama pull bakllava:latest
```

**Important:** The medgemma model is text-only and cannot analyze images. For image analysis (like tumors, skin conditions, etc.), you must use a vision-capable model like `llava`, `bakllava`, or `llava-phi3`.

Make sure to update both `OLLAMA_MODEL` and `OLLAMA_VISION_MODEL` in your `.env` file.

## Step 3: Start Ollama Server

```bash
ollama serve
```

The server will run on `http://127.0.0.1:11434` by default.

## Step 4: Configure Laravel .env

Add these variables to your `.env` file:

```env
# Ollama Configuration
OLLAMA_API_URL=http://127.0.0.1:11434/api/chat
OLLAMA_MODEL=hf.co/unsloth/medgemma-4b-it-GGUF:Q4_K_M
OLLAMA_VISION_MODEL=llava:latest
OLLAMA_TIMEOUT=120
```

### Environment Variables Explained:

- **OLLAMA_API_URL**: The full URL to your Ollama API endpoint
  - Default: `http://127.0.0.1:11434/api/chat`
  - If Ollama is on a different server: `http://your-server-ip:11434/api/chat`

- **OLLAMA_MODEL**: The model name for text-only conversations
  - Default: `hf.co/unsloth/medgemma-4b-it-GGUF:Q4_K_M`
  - Must match the model you pulled with `ollama pull`
  - Used when no image is provided

- **OLLAMA_VISION_MODEL**: The vision-capable model for image analysis
  - Default: `llava:latest`
  - Used automatically when an image is uploaded
  - Must be a vision model like `llava`, `bakllava`, or `llava-phi3`
  - Required for analyzing medical images (tumors, skin conditions, etc.)

- **OLLAMA_TIMEOUT**: Request timeout in seconds
  - Default: `120` (2 minutes)
  - Increase if your model is slow or server is under load

## Step 5: Test the Setup

### Test Ollama is Running:

```bash
curl http://127.0.0.1:11434/api/tags
```

You should see a list of available models.

### Test the API Endpoint:

```bash
curl -X POST http://127.0.0.1:11434/api/chat \
  -H "Content-Type: application/json" \
  -d '{
    "model": "hf.co/unsloth/medgemma-4b-it-GGUF:Q4_K_M",
    "messages": [
      {
        "role": "user",
        "content": "مرحباً"
      }
    ],
    "stream": false
  }'
```

## API Endpoints

The following endpoints are available:

- **POST** `/api/medical-chat/start` - Start a new chat session
- **POST** `/api/medical-chat/chat` - Send a message to the AI doctor

### Request Format:

```json
{
  "message": "لدي صداع شديد",
  "conversation_history": [
    {
      "role": "user",
      "content": "مرحباً"
    },
    {
      "role": "assistant",
      "content": "مرحباً! كيف يمكنني مساعدتك؟"
    }
  ]
}
```

### Response Format:

```json
{
  "status": "success",
  "data": {
    "doctor_reply": "أفهم أنك تعاني من صداع شديد. دعني أساعدك...",
    "suggested_actions": [
      "بدأ منذ ساعتين",
      "في الجبهة",
      "مستمر"
    ],
    "is_emergency": false,
    "analysis_stage": "Gathering Symptoms"
  }
}
```

## Troubleshooting

### Error: "Cannot connect to Ollama"

- **Check Ollama is running**: `curl http://127.0.0.1:11434/api/tags`
- **Verify URL in .env**: Make sure `OLLAMA_API_URL` is correct
- **Check firewall**: Ensure port 11434 is accessible
- **Network access**: If Laravel is in Docker/VM, ensure it can reach Ollama

### Error: "Model not found"

- **Verify model name**: Check with `ollama list`
- **Pull the model**: `ollama pull hf.co/unsloth/medgemma-4b-it-GGUF:Q4_K_M`
- **Update .env**: Make sure `OLLAMA_MODEL` matches exactly

### Slow Responses

- **Increase timeout**: Set `OLLAMA_TIMEOUT=180` or higher
- **Check server resources**: Ensure enough RAM/CPU for the model
- **Use smaller model**: Consider a smaller quantized version

### JSON Parsing Errors

- The AI should return JSON, but sometimes it adds extra text
- The controller automatically extracts JSON from the response
- Check logs: `storage/logs/laravel.log` for parsing details

## Features

✅ **Arabic Language Support** - All responses in Arabic  
✅ **Conversation History** - Maintains context across messages  
✅ **Emergency Detection** - Automatically detects life-threatening situations  
✅ **Suggested Actions** - Quick reply buttons for better UX  
✅ **Error Handling** - Graceful fallbacks if Ollama is unavailable  
✅ **Logging** - Comprehensive logging for debugging  

## Model Recommendations

- **medgemma-4b-it-GGUF:Q4_K_M** - Good balance of quality and speed (recommended)
- **medgemma-7b** - Better quality, slower
- **llama3.2:3b** - General purpose, fast
- **mistral:7b** - Good medical knowledge

## Security Notes

- Ollama runs locally, so your data never leaves your server
- No API keys required
- Consider firewall rules if exposing Ollama to network
- Use HTTPS in production if accessing Ollama over network

