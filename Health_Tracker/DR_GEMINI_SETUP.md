# Dr. Gemini Medical Assistant Setup Guide

## Overview

Dr. Gemini is an AI-powered medical assistant that conducts structured medical interviews (anamnesis) with users to understand their symptoms and provide preliminary health guidance.

## Features

✅ **Structured Medical Interview**: Conducts step-by-step medical interviews  
✅ **Emergency Detection**: Automatically detects life-threatening situations  
✅ **Empathetic Communication**: Warm, professional responses  
✅ **Suggested Actions**: Quick response buttons for users  
✅ **Safety First**: Prioritizes emergency situations  
✅ **JSON Response Format**: Structured, consistent responses  

## Backend Setup

### 1. Install Dependencies

Dependencies should already be installed. The service uses:
- `GuzzleHttp\Client` for HTTP requests
- PHP OpenSSL extension (for JWT signing)
- Laravel's built-in services

### 2. Configure Service Account Authentication

**The service is configured to use your service account JSON file.**

**Configuration Options:**

**Option A: Using Service Account (Recommended)**
Add to your `.env` file:
```env
GEMINI_SERVICE_ACCOUNT_PATH=C:\Users\AB\Downloads\health-tracker-474518-b43d241962e6.json
GEMINI_PROJECT_ID=health-tracker-474518
GEMINI_REGION=us-central1
GEMINI_MODEL=gemini-1.5-flash
```

**Option B: Using API Key (Fallback)**
If you prefer to use an API key instead:
1. Go to [Google AI Studio](https://aistudio.google.com/)
2. Sign in with your Google account
3. Click "Get API Key" in the left sidebar
4. Create a new API key or use an existing one
5. Copy the API key

Add to your `.env` file:
```env
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-1.5-flash
```

**Note:** The service will use the service account if `GEMINI_SERVICE_ACCOUNT_PATH` is set, otherwise it will fall back to API key if `GEMINI_API_KEY` is set.

### 3. File Structure Created

```
Health_Tracker/
├── frontend/
│   ├── backend/
│   │   ├── app/
│   │   │   ├── Services/
│   │   │   │   └── GeminiService.php          ✅ Created
│   │   │   └── Http/Controllers/
│   │   │       └── MedicalChatController.php  ✅ Created
│   │   ├── config/
│   │   │   └── services.php                   ✅ Updated
│   │   └── routes/
│   │       └── api.php                        ✅ Updated
│   └── app/
│       ├── services/
│       │   └── medicalChatService.jsx         ✅ Created
│       └── (tabs)/
│           └── dr-gemini.jsx                  ✅ Created
```

## API Endpoints

### Start Session
```
POST /api/medical-chat/start
Headers: Authorization: Bearer {token}

Response:
{
  "status": "success",
  "data": {
    "doctor_reply": "Hello! I'm Dr. Gemini...",
    "suggested_actions": ["I have some symptoms", ...],
    "is_emergency": false,
    "analysis_stage": "Initial Greeting"
  }
}
```

### Send Message
```
POST /api/medical-chat/chat
Headers: Authorization: Bearer {token}
Body: {
  "message": "I have a headache",
  "conversation_history": [
    {"role": "user", "content": "..."},
    {"role": "assistant", "content": "..."}
  ]
}

Response:
{
  "status": "success",
  "data": {
    "doctor_reply": "I understand you have a headache...",
    "suggested_actions": ["In my head", "Started today", ...],
    "is_emergency": false,
    "analysis_stage": "Gathering Symptoms"
  }
}
```

## Frontend Usage

### Navigate to Dr. Gemini Page

```javascript
import { router } from 'expo-router';

router.push('/(tabs)/dr-gemini');
```

### Use the Service Directly

```javascript
import medicalChatService from '../services/medicalChatService';

// Start session
const response = await medicalChatService.startSession();

// Send message
const response = await medicalChatService.sendMessage(
  "I have chest pain",
  conversationHistory
);
```

## Response Format

All responses follow this strict JSON format:

```json
{
  "doctor_reply": "String - The empathetic message from Dr. Gemini",
  "suggested_actions": [
    "First person suggestion 1",
    "First person suggestion 2",
    "First person suggestion 3",
    "First person suggestion 4"
  ],
  "is_emergency": Boolean,
  "analysis_stage": "String (e.g., 'Gathering Symptoms', 'Medical History', 'Advice')"
}
```

## Emergency Detection

The system automatically detects life-threatening situations and:
- Sets `is_emergency: true`
- Adds emergency warning to response
- Shows emergency alert on frontend
- Provides "Call 911" button

**Emergency Keywords Detected:**
- chest pain, heart attack
- difficulty breathing, can't breathe
- severe bleeding, heavy bleeding
- unconscious, passed out
- severe allergic reaction, anaphylaxis
- choking, stroke
- severe trauma, emergency, ambulance, 911, urgent

## Safety Features

1. **Emergency Detection**: Automatically identifies life-threatening situations
2. **Preliminary Guidance Only**: Always reminds users to consult healthcare professionals
3. **No Diagnosis**: Provides information gathering, not final diagnosis
4. **Empathetic Responses**: Warm, professional communication
5. **Structured Questions**: One or two questions at a time to avoid overwhelming

## Testing

### Test Normal Conversation:
1. Start session
2. Send: "I have a headache"
3. Respond to suggested actions
4. Continue conversation

### Test Emergency Detection:
1. Start session
2. Send: "I'm having severe chest pain and difficulty breathing"
3. System should detect emergency and show alert

## Troubleshooting

### Error: "Gemini service account or API key is not configured"
- Make sure `GEMINI_SERVICE_ACCOUNT_PATH` points to your JSON file, OR
- Set `GEMINI_API_KEY` as fallback
- Run `php artisan config:clear` after updating `.env`
- Verify the service account JSON file exists and is readable

### Error: "Failed to parse private key from service account"
- Check that the service account JSON file is valid
- Verify the file path is correct (use forward slashes or escaped backslashes)
- Ensure the file has proper permissions

### Error: "Failed to get access token from service account"
- Check that Vertex AI API is enabled in your Google Cloud project
- Verify the service account has the necessary permissions
- Check that the project ID in the JSON file matches `GEMINI_PROJECT_ID`
- Enable Vertex AI API: `gcloud services enable aiplatform.googleapis.com`

### Error: "Failed to process your request"
- Check your internet connection
- Verify Gemini API is accessible
- Check Laravel logs: `storage/logs/laravel.log`

### API Key Format
- Gemini API key format: `AIza...` (starts with AIza)
- Service account JSON is different - use API key from Google AI Studio

## Notes

- **Service Account Authentication**: Uses Google Cloud service account to authenticate with Vertex AI API
- **Vertex AI vs Gemini API**: 
  - Service accounts use Vertex AI endpoint (requires billing enabled)
  - API keys use standard Gemini API (free tier available)
- **Token Caching**: Access tokens are cached and refreshed automatically
- **Billing**: Vertex AI requires billing to be enabled in your Google Cloud project

## Next Steps

1. ✅ Copy your service account JSON file to the configured path
2. ✅ Set `GEMINI_SERVICE_ACCOUNT_PATH` in `.env` (or use `GEMINI_API_KEY` as fallback)
3. ✅ Enable Vertex AI API in Google Cloud Console (if using service account)
4. ✅ Run `php artisan config:clear` after updating `.env`
5. ✅ Test the API endpoints
6. ✅ Navigate to `/(tabs)/dr-gemini` page in the app
7. ✅ Start a conversation with Dr. Gemini

## Support

For issues or questions, check:
- Laravel logs: `storage/logs/laravel.log`
- React Native console for frontend issues
- Gemini API documentation: https://ai.google.dev/docs

