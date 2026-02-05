# MedGemma Rename & Reports Feature - Implementation Plan

## Overview
This document outlines the implementation plan for renaming "Dr. Gemini" to "MedGemma" and adding comprehensive report generation features.

## Features to Implement

### 1. Rename "Dr. Gemini" to "MedGemma"
- **Files to update:**
  - `frontend/app/(tabs)/dr-gemini.jsx` → `medgemma.jsx` (rename file)
  - `frontend/app/(tabs)/_layout.jsx` (add new route)
  - `frontend/app/services/medicalChatService.jsx` (update comments)
  - `frontend/backend/app/Http/Controllers/AiDoctorController.php` (update prompts)
  - All references to "Dr. Gemini" / "د. جيميني" → "MedGemma" / "ميدجما"

### 2. User Profile Integration
- Fetch user profile (age, gender, family_history, medical_conditions) automatically
- Pass profile data to AI doctor in conversation context
- Update system prompts to use profile data

### 3. Report Generation System
- **Database Schema:**
  - `conversation_reports` table:
    - id, user_id, session_id, conversation_data (JSON)
    - human_readable_report (text)
    - fhir_report (JSON)
    - created_at, updated_at

- **Backend Endpoints:**
  - POST `/api/medical-chat/generate-report` - Generate report from conversation
  - GET `/api/medical-chat/reports` - Get user's reports
  - GET `/api/medical-chat/reports/{id}` - Get specific report
  - DELETE `/api/medical-chat/reports/{id}` - Delete report

- **FHIR Format:**
  - Generate FHIR Observation, Condition, Procedure resources
  - Follow FHIR R4 standard

### 4. Frontend UI
- "Generate Report" button in chat interface
- Report preview modal (human-readable and FHIR tabs)
- History page to view all reports
- Navigation to history from sidebar

### 5. Questionnaire System (Future)
- Detect pain mentions
- Show interactive questions
- Collect responses and send to AI

## Implementation Order
1. Rename "Dr. Gemini" to "MedGemma" (frontend + backend)
2. Add user profile integration
3. Create database migration for reports
4. Implement report generation (human-readable + FHIR)
5. Add Generate Report button
6. Create history page
7. Add questionnaire system (later)

