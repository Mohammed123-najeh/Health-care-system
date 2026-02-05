# 🤖 Gemini AI Services Integration Prompt

## Simple Prompt for AI Services Diagram

Copy and paste this prompt into Gemini to generate a visual diagram of your AI services integration:

---

## 📝 PROMPT (Copy This):

```
Create a simple, clean diagram showing three AI services integration in a Health Care System. Use a modern, professional design with clear connections.

CENTER - LARAVEL BACKEND API:
Show as a central hub/box labeled "Laravel Backend API" or "Health Care System Backend"

THREE AI SERVICES (Connected to Center):

1. OPENAI (Top Left - Blue):
   - Service Name: "OpenAI API"
   - Purpose: "Lab Report Analysis"
   - Icon/Symbol: Brain or Document Analysis icon
   - Connection: Arrow from Backend to OpenAI
   - Show: "Analyzes medical lab reports and extracts structured data"

2. GROK (Top Right - Purple/Green):
   - Service Name: "Grok API" 
   - Purpose: "Prescription Analysis"
   - Icon/Symbol: Prescription or Image Recognition icon
   - Connection: Arrow from Backend to Grok
   - Show: "Analyzes prescription images and extracts medication information"

3. MEDGEMMA (Bottom Center - Green/Teal):
   - Service Name: "MedGemma (Local via Ollama)"
   - Purpose: "Medical Chat Assistant"
   - Model Details: "4 Billion Parameter Model"
   - Local Server: "Ollama" (show Ollama logo/sign prominently)
   - Connection: Arrow from Backend to Ollama (local connection)
   - Show: "AI-powered medical diagnosis support - Runs locally on Ollama server"
   - Two-Stage Process:
     * Stage 1: Vision Model (Image Analysis)
     * Stage 2: Text Model (MedGemma 4B - Medical Response)

CONNECTIONS & FLOW:

Show data flow with arrows:
- Backend → OpenAI: "Upload Lab Report → Get Analysis" (External API)
- Backend → Grok: "Upload Prescription Image → Get Medications" (External API)
- Backend → Ollama → MedGemma: "Send Message/Image → Two-Stage Processing → Get AI Response" (Local)

Show responses coming back:
- OpenAI → Backend: "Structured Analysis Data"
- Grok → Backend: "Medication List & Details"
- MedGemma (via Ollama) → Backend: "AI Medical Advice" (Local Response)

Special Note for MedGemma:
- Show Ollama as a local server box (different from external APIs)
- Show two-stage flow: Image → Vision Model → Text → MedGemma 4B → Response
- Indicate it's running locally (not external API)

VISUAL STYLE:
- Use simple boxes for each service
- Use arrows to show request/response flow
- Color code: Blue (OpenAI - External), Purple (Grok - External), Green/Teal (MedGemma - Local), Gray (Backend), Orange (Ollama Server)
- Show Ollama prominently with its logo/sign (Ollama branding)
- Keep it clean and minimal
- Add small icons or symbols for each service
- Show bidirectional arrows (request and response)
- For MedGemma, show two-stage process visually (Stage 1 → Stage 2)
- Include brief labels on arrows
- Make it clear that MedGemma is LOCAL (different style/color from external APIs)
- Show Ollama as a local server box connecting Backend to MedGemma
- Include model details: "4B Parameters" near MedGemma
- Make it suitable for presentations or documentation
- Professional and modern design
```

---

## 🎯 Even Simpler Version (If needed):

```
Create a simple diagram showing three AI services connected to a Health Care System backend:

CENTER: Laravel Backend API (gray box)

THREE SERVICES AROUND IT:
1. OpenAI (blue) - Top Left - "Lab Report Analysis" (External API)
2. Grok (purple) - Top Right - "Prescription Analysis" (External API)
3. MedGemma (green/teal) - Bottom - "Medical Chat Assistant" (Local via Ollama)

SPECIAL FOR MEDGEMMA:
- Show Ollama server box (orange) between Backend and MedGemma
- Show Ollama logo/sign prominently
- Label: "MedGemma 4B (4 Billion Parameters)"
- Show two-stage process: Vision Model → Text Model
- Indicate it's LOCAL (not external)

Show arrows:
- Backend → OpenAI/Grok (external requests)
- Backend → Ollama → MedGemma (local requests)
- Each Service → Backend (responses)

Use simple boxes, arrows, and labels. Clean, professional design.
```

---

## 📋 Additional Details (If Gemini asks for more):

### What Each Service Does:

**OpenAI:**
- Analyzes uploaded lab report PDFs/images
- Extracts lab values, test results
- Creates structured JSON data
- Generates patient-friendly summaries

**Grok:**
- Analyzes prescription images (photos)
- Extracts medication names, dosages
- Identifies frequency and instructions
- Returns structured medication data

**MedGemma (via Ollama - Local):**
- Runs locally on Ollama server (not external API)
- 4 Billion Parameter medical AI model
- Two-stage processing:
  * Stage 1: Vision model analyzes images (if provided)
  * Stage 2: MedGemma 4B generates medical responses
- Provides AI medical chat assistant
- Answers medical questions
- Supports clinical decision making
- Analyzes patient context for doctors
- Model: `hf.co/unsloth/medgemma-4b-it-GGUF:Q4_K_M`
- Runs on: `http://127.0.0.1:11434` (local Ollama server)

### How They Connect:

- OpenAI & Grok: External REST API calls (cloud-based)
- MedGemma: Local API calls to Ollama server (localhost)
- Backend sends requests with data (files/images/text)
- Services return JSON responses
- Backend processes and stores results in database
- Ollama must be running locally on the server

---

## 💡 Tips:

1. **Keep it simple**: Focus on the three services and their connections
2. **Use colors**: Different colors help distinguish each service
3. **Show flow**: Arrows make it clear how data moves
4. **Add labels**: Brief descriptions help understand each service

---

## 🎨 Expected Result:

The image should show:
- ✅ Three AI service boxes (OpenAI, Grok, MedGemma)
- ✅ Ollama server box prominently displayed with logo/sign
- ✅ Central backend hub
- ✅ Clear connection arrows
- ✅ MedGemma shown as LOCAL (different from external APIs)
- ✅ Two-stage process visualization for MedGemma
- ✅ Model details: "4 Billion Parameters" visible
- ✅ Simple, clean design
- ✅ Easy to understand at a glance
- ✅ Clear distinction between external APIs and local Ollama/MedGemma
