# 🏗️ Optimized System Architecture Diagram Prompt

## Prompt for Clean, Optimized Architecture (No AWS Infrastructure)

Copy and paste this prompt into Gemini to generate an optimized system architecture diagram:

---

## 📝 PROMPT (Copy This):

```
Create a clean, optimized system architecture diagram for a Health Care System. Use a modern, professional design with clear layers and connections. DO NOT include AWS RDS or AWS EC2 - focus on the actual system components.

LAYER 1 - CLIENT LAYER (Top):
Show two mobile applications side by side:

- Patient Mobile App (React Native - Blue theme)
  * Authentication
  * Health Profile
  * Lab Reports
  * Medications
  * Doctor Connection
  * Chat & Appointments

- Doctor Mobile App (React Native - Green theme)
  * Doctor Dashboard
  * Patient Management
  * MedGemma AI Assistant
  * Prescriptions
  * Appointments
  * Patient Chat

Both apps connect to Backend API via REST API (show arrows)

LAYER 2 - APPLICATION LAYER (Middle):

CENTER - Laravel Backend API:
- RESTful API Server
- Authentication (Laravel Sanctum)
- API Controllers
- Business Logic Services
- Request/Response Handling

LEFT SIDE - AI Services Integration:

1. External AI Services:
   - OpenAI API (Blue box)
     * Lab Report Analysis
     * External Cloud Service
   
   - Grok API (Purple box)
     * Prescription Analysis
     * External Cloud Service

2. Local AI Service:
   - Ollama Server (Orange box with Ollama logo/sign)
     * Local Server (localhost:11434)
     * Hosts MedGemma 4B Model
     * Two-Stage Processing
   
   - MedGemma 4B (Green/Teal box)
     * 4 Billion Parameters
     * Medical Chat Assistant
     * Runs locally via Ollama

RIGHT SIDE - Background Processing:
- Redis Queue (Orange box)
  * Job Queue (Database 0)
  * Cache Storage (Database 1)
  * Background Workers

- Queue Workers (Small boxes)
  * AnalyzeLabReportJob
  * AnalyzePrescriptionJob
  * Email Jobs

LAYER 3 - DATA LAYER (Bottom):

LEFT - Database:
- MySQL/SQLite Database (Gray box)
  * User Data
  * Medical Records
  * Lab Reports
  * Medications
  * Doctor-Patient Relationships
  * Appointments & Prescriptions
  * NOT AWS RDS - Local Database

CENTER - File Storage:
- File Storage (Light Gray box)
  * Medical Documents (PDFs/Images)
  * Prescription Images
  * Profile Pictures
  * Can be local storage or cloud storage

RIGHT - Cache & Sessions:
- Redis Cache (Orange box)
  * Application Cache
  * Session Data
  * NOT on AWS - Local Redis

CONNECTIONS & DATA FLOW:

Show arrows with labels:
1. Mobile Apps → Laravel API (REST API calls)
2. Laravel API → OpenAI (External API - Lab Reports)
3. Laravel API → Grok (External API - Prescriptions)
4. Laravel API → Ollama → MedGemma (Local API - Medical Chat)
5. Laravel API → Redis Queue (Job Dispatch)
6. Redis Queue → Queue Workers (Job Processing)
7. Queue Workers → OpenAI/Grok (Background AI Calls)
8. Laravel API → Database (Data Storage)
9. Laravel API → File Storage (File Uploads)
10. Laravel API → Redis Cache (Cache Operations)

OPTIMIZATIONS TO SHOW:

1. Local Services (Not Cloud):
   - Database: Local MySQL/SQLite (not AWS RDS)
   - Redis: Local server (not AWS ElastiCache)
   - Ollama: Local server (not cloud-based)
   - File Storage: Local or simple cloud (not AWS S3 emphasis)

2. Efficient Architecture:
   - Direct API connections (no unnecessary layers)
   - Background job processing (async operations)
   - Local AI processing (MedGemma via Ollama)
   - Caching layer (Redis for performance)

3. Clear Separation:
   - External APIs (OpenAI, Grok) - clearly marked
   - Local Services (Database, Redis, Ollama) - clearly marked
   - Background Processing - separate layer

VISUAL STYLE:

- Use layered architecture (3-4 layers)
- Color coding:
  * Blue: Patient App, OpenAI
  * Green: Doctor App, MedGemma
  * Purple: Grok
  * Orange: Redis, Ollama
  * Gray: Backend, Database, Storage
- Show Ollama logo/sign prominently
- Use arrows with labels for data flow
- Keep it clean and uncluttered
- No AWS infrastructure boxes (RDS, EC2, etc.)
- Focus on actual system components
- Professional, modern design
- Suitable for technical documentation

KEY POINTS TO EMPHASIZE:

- ✅ Local database (not AWS RDS)
- ✅ Local Redis (not AWS ElastiCache)
- ✅ Local Ollama server (not cloud)
- ✅ Direct connections (optimized)
- ✅ Background processing (efficient)
- ✅ Clear service separation
- ✅ Modern, scalable architecture
```

---

## 🎯 Simplified Version (If needed):

```
Create an optimized system architecture diagram for a Health Care System:

TOP LAYER - Mobile Apps:
- Patient App (Blue) and Doctor App (Green)
- Both connect to Backend API

MIDDLE LAYER - Backend & Services:
- Laravel API (Center - Gray)
- AI Services (Left):
  * OpenAI (Blue - External)
  * Grok (Purple - External)
  * Ollama + MedGemma (Orange + Green - Local)
- Background Processing (Right):
  * Redis Queue + Workers (Orange)

BOTTOM LAYER - Data Storage:
- Database (Gray - Local MySQL/SQLite, NOT AWS RDS)
- File Storage (Light Gray)
- Redis Cache (Orange - Local, NOT AWS)

Show connections with arrows. NO AWS RDS or AWS EC2. Focus on local services and direct connections. Clean, optimized design.
```

---

## 📋 Key Optimizations to Highlight:

### What to Remove:
- ❌ AWS RDS (Database)
- ❌ AWS EC2 (Server)
- ❌ AWS ElastiCache (if mentioned)
- ❌ Complex AWS infrastructure

### What to Show Instead:
- ✅ Local MySQL/SQLite Database
- ✅ Laravel API Server (can be on any hosting)
- ✅ Local Redis Server
- ✅ Local Ollama Server
- ✅ Direct API connections
- ✅ Efficient background processing

### Architecture Benefits:
- **Simpler**: Fewer moving parts
- **Cost-effective**: No AWS infrastructure costs
- **Faster**: Local services reduce latency
- **Flexible**: Can deploy anywhere
- **Scalable**: Can add services as needed

---

## 💡 Additional Notes for Gemini:

If the image needs refinement, you can ask:

1. "Make the local services (Database, Redis, Ollama) more prominent"
2. "Remove any AWS infrastructure references"
3. "Show clearer separation between external APIs and local services"
4. "Optimize the layout for better readability"
5. "Add more detail to the background processing layer"

---

## 🎨 Expected Result:

The optimized diagram should show:
- ✅ Clean, layered architecture
- ✅ No AWS RDS or EC2
- ✅ Local services clearly marked
- ✅ External APIs clearly separated
- ✅ Efficient data flow
- ✅ Background processing visible
- ✅ Ollama/MedGemma prominently shown
- ✅ Professional, modern design
- ✅ Optimized for clarity and simplicity
