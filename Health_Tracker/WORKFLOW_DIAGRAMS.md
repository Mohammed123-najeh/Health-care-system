# Workflow Diagrams
## Health Tracker - Feature Workflows

**Project:** Health Tracker  
**Report Date:** January 2025  
**Purpose:** Comprehensive workflow diagrams for all major features

---

## Table of Contents

1. [Authentication & Registration Flow](#1-authentication--registration-flow)
2. [Lab Report Upload & Analysis Flow](#2-lab-report-upload--analysis-flow)
3. [Medication Tracking Flow](#3-medication-tracking-flow)
4. [AI Doctor Chat Flow](#4-ai-doctor-chat-flow)
5. [Emergency Access Flow](#5-emergency-access-flow)
6. [Social Features Flow](#6-social-features-flow)
7. [Notification Flow](#7-notification-flow)
8. [Profile Management Flow](#8-profile-management-flow)
9. [Hospital Integration Flow](#9-hospital-integration-flow)

---

## 1. Authentication & Registration Flow

### 1.1 User Registration Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                        REGISTRATION FLOW                         │
└─────────────────────────────────────────────────────────────────┘

┌─────────────┐
│  Welcome    │
│   Page      │
└──────┬──────┘
       │ User clicks "Create Account"
       ▼
┌──────────────────────┐
│ register_name.jsx    │ ──── Step 1: Personal Information
│ - First Name         │
│ - Last Name          │
└──────┬───────────────┘
       │ Continue
       ▼
┌──────────────────────┐
│ verification.jsx     │ ──── Step 2: Create Account
│ - Email              │
│ - Password           │
│ - Confirm Password   │
└──────┬───────────────┘
       │ Submit → API Call: POST /api/register
       ▼
┌──────────────────────────────────────────────────────┐
│                    BACKEND                            │
│  ┌────────────────────────────────────────────────┐  │
│  │ AuthController::register()                     │  │
│  │ 1. Validate input                              │  │
│  │ 2. Hash password                               │  │
│  │ 3. Create user in database                     │  │
│  │ 4. Generate Sanctum token                      │  │
│  │ 5. Return user + token                         │  │
│  └────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────┘
       │
       │ Response: { status: 'success', data: { user, token } }
       ▼
┌──────────────────────┐
│ register_OTP_verify  │ ──── Step 3: Email Verification
│ .jsx                 │
│ - OTP Code           │
└──────┬───────────────┘
       │ 1. Send OTP: POST /api/send-otp
       │ 2. Verify OTP: POST /api/verify-otp
       ▼
┌──────────────────────┐
│ profile_completion   │ ──── Step 4: Profile Choice
│ _choice.jsx          │
│ - Complete Now       │
│ - Skip for Later     │
└──────┬───────────────┘
       │
       ├──────────────────────────────┐
       │                              │
       ▼ "Let's Build Your Profile"   ▼ "Skip for Later"
┌──────────────────────┐      ┌──────────────────────┐
│ OPTIONAL FLOW        │      │ Navigate to Home     │
│ (6 Steps)            │      │ Profile incomplete   │
└──────────────────────┘      └──────────────────────┘
```

### 1.2 Optional Profile Completion Flow

```
┌─────────────────────────────────────────────────────────────────┐
│              OPTIONAL PROFILE COMPLETION FLOW                    │
└─────────────────────────────────────────────────────────────────┘

┌──────────────────────┐
│ register_phone.jsx   │ ──── Step 1/6
│ - Phone Number       │
│ - OTP Verification   │
└──────┬───────────────┘
       │ Continue
       ▼
┌──────────────────────┐
│ register_age.jsx     │ ──── Step 2/6
│ - Date of Birth      │
└──────┬───────────────┘
       │ Continue
       ▼
┌──────────────────────┐
│ register_gender.jsx  │ ──── Step 3/6
│ - Gender Selection   │
└──────┬───────────────┘
       │ Continue
       ▼
┌──────────────────────┐
│ register_weight      │ ──── Step 4/6
│ _height.jsx          │
│ - Height (cm)        │
│ - Weight (kg)        │
└──────┬───────────────┘
       │ Continue
       ▼
┌──────────────────────┐
│ register_allergies   │ ──── Step 5/6
│ .jsx                 │
│ - Allergies List     │
└──────┬───────────────┘
       │ Continue
       ▼
┌──────────────────────┐
│ register_conditions  │ ──── Step 6/6
│ .jsx                 │
│ - Medical Conditions │
└──────┬───────────────┘
       │ Submit → API Call: POST /api/user-profile
       ▼
┌──────────────────────────────────────────────────────┐
│                    BACKEND                            │
│  ┌────────────────────────────────────────────────┐  │
│  │ ProfileController::createProfile()             │  │
│  │ 1. Validate profile data                       │  │
│  │ 2. Create/Update UserProfile                   │  │
│  │ 3. Return success                              │  │
│  └────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────┘
       │
       │ Response: { status: 'success' }
       ▼
┌──────────────────────┐
│   Home/Dashboard     │
│   Profile Complete   │
└──────────────────────┘
```

### 1.3 Login Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                          LOGIN FLOW                              │
└─────────────────────────────────────────────────────────────────┘

┌─────────────┐
│  Welcome    │
│   Page      │
└──────┬──────┘
       │ User clicks "Login"
       ▼
┌──────────────────────┐
│ login.jsx            │
│ - Email              │
│ - Password           │
└──────┬───────────────┘
       │ Submit → API Call: POST /api/login
       ▼
┌──────────────────────────────────────────────────────┐
│                    BACKEND                            │
│  ┌────────────────────────────────────────────────┐  │
│  │ AuthController::login()                        │  │
│  │ 1. Validate credentials                        │  │
│  │ 2. Check password (Hash::check)                │  │
│  │ 3. Generate Sanctum token                      │  │
│  │ 4. Return user + token                         │  │
│  └────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────┘
       │
       │ Response: { status: 'success', data: { user, token } }
       ▼
┌──────────────────────────────────────────────────────┐
│                    FRONTEND                            │
│  ┌────────────────────────────────────────────────┐  │
│  │ authService.login()                            │  │
│  │ 1. Store token (Secure Store)                  │  │
│  │ 2. Store user data (AsyncStorage)              │  │
│  │ 3. Navigate to Home                            │  │
│  └────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────┘
       │
       ▼
┌──────────────────────┐
│   Home/Dashboard     │
└──────────────────────┘
```

### 1.4 Google OAuth Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                       GOOGLE OAUTH FLOW                          │
└─────────────────────────────────────────────────────────────────┘

┌──────────────────────┐
│ login.jsx            │
│ or register_name.jsx │
└──────┬───────────────┘
       │ User clicks "Sign in with Google"
       ▼
┌──────────────────────────────────────────────────────┐
│                    FRONTEND                            │
│  ┌────────────────────────────────────────────────┐  │
│  │ googleAuth.jsx                                 │  │
│  │ 1. Initialize Google OAuth                     │  │
│  │ 2. Request Google ID token                     │  │
│  │ 3. Get user info (name, email, picture)        │  │
│  └────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────┘
       │
       │ Send Google ID + user info
       ▼
┌──────────────────────────────────────────────────────┐
│                    BACKEND                            │
│  ┌────────────────────────────────────────────────┐  │
│  │ AuthController::googleAuth()                   │  │
│  │ 1. Validate Google ID token                    │  │
│  │ 2. Check if user exists (by email/Google ID)   │  │
│  │ 3. Create user if new                          │  │
│  │ 4. Update Google ID if missing                 │  │
│  │ 5. Generate Sanctum token                      │  │
│  │ 6. Return user + token                         │  │
│  └────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────┘
       │
       │ Response: { status: 'success', data: { user, token } }
       ▼
┌──────────────────────────────────────────────────────┐
│                    FRONTEND                            │
│  ┌────────────────────────────────────────────────┐  │
│  │ authService.googleAuth()                       │  │
│  │ 1. Store token                                 │  │
│  │ 2. Store user data                             │  │
│  │ 3. Navigate to Home                            │  │
│  └────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────┘
       │
       ▼
┌──────────────────────┐
│   Home/Dashboard     │
└──────────────────────┘
```

### 1.5 Password Reset Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                      PASSWORD RESET FLOW                         │
└─────────────────────────────────────────────────────────────────┘

┌──────────────────────┐
│ forgot-password.jsx  │
│ - Email Address      │
└──────┬───────────────┘
       │ Submit → API Call: POST /api/forgot-password
       ▼
┌──────────────────────────────────────────────────────┐
│                    BACKEND                            │
│  ┌────────────────────────────────────────────────┐  │
│  │ AuthController::sendPasswordResetOtp()         │  │
│  │ 1. Validate email                              │  │
│  │ 2. Check if user exists                        │  │
│  │ 3. Generate OTP (6-digit)                      │  │
│  │ 4. Store OTP (expires in 10 minutes)           │  │
│  │ 5. Send email via PasswordResetMail            │  │
│  └────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────┘
       │
       │ Email sent with OTP
       ▼
┌──────────────────────┐
│ reset-password.jsx   │
│ - Email              │
│ - OTP Code           │
│ - New Password       │
│ - Confirm Password   │
└──────┬───────────────┘
       │ Submit → API Call: POST /api/reset-password
       ▼
┌──────────────────────────────────────────────────────┐
│                    BACKEND                            │
│  ┌────────────────────────────────────────────────┐  │
│  │ AuthController::resetPassword()                │  │
│  │ 1. Validate OTP code                           │  │
│  │ 2. Check if OTP is valid and not expired       │  │
│  │ 3. Find user by email                          │  │
│  │ 4. Hash new password                           │  │
│  │ 5. Update user password                        │  │
│  │ 6. Mark OTP as used                            │  │
│  └────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────┘
       │
       │ Response: { status: 'success' }
       ▼
┌──────────────────────┐
│ login.jsx            │
│ (Password reset)     │
│ Login with new       │
│ password             │
└──────────────────────┘
```

---

## 2. Lab Report Upload & Analysis Flow

### 2.1 Lab Report Upload Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                 LAB REPORT UPLOAD FLOW                           │
└─────────────────────────────────────────────────────────────────┘

┌──────────────────────┐
│ upload-report.jsx    │
│ - Camera             │
│ - Gallery            │
│ - PDF Picker         │
└──────┬───────────────┘
       │ User selects file (PDF/Image)
       │ Validates: PDF, JPG, PNG, max 10MB
       ▼
┌──────────────────────────────────────────────────────┐
│                    FRONTEND                            │
│  ┌────────────────────────────────────────────────┐  │
│  │ labReportService.uploadReport()                │  │
│  │ 1. Create FormData with file                   │  │
│  │ 2. Show upload progress                        │  │
│  └────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────┘
       │
       │ POST /api/lab-reports/upload
       │ Headers: Authorization: Bearer {token}
       │ Body: FormData { file }
       ▼
┌──────────────────────────────────────────────────────┐
│                    BACKEND                            │
│  ┌────────────────────────────────────────────────┐  │
│  │ LabReportController::upload()                  │  │
│  │                                                 │  │
│  │ Step 1: Validation                             │  │
│  │ - File exists                                  │  │
│  │ - File type valid (pdf/jpg/jpeg/png)           │  │
│  │ - File size < 10MB                             │  │
│  │                                                 │  │
│  │ Step 2: Generate Filename                      │  │
│  │ - UUID + extension                             │  │
│  │ - Path: lab-reports/{user_id}/{filename}       │  │
│  │                                                 │  │
│  │ Step 3: Upload to AWS S3                       │  │
│  │ - Storage::disk('s3')->put(path, file)         │  │
│  │                                                 │  │
│  │ Step 4: Create Database Record                 │  │
│  │ - LabReport::create()                          │  │
│  │   - user_id                                    │  │
│  │   - original_file_url (S3 URL)                 │  │
│  │   - file_type                                  │  │
│  │   - file_size                                  │  │
│  │   - status: 'pending'                          │  │
│  │                                                 │  │
│  │ Step 5: Return Response                        │  │
│  │ - Report ID                                    │  │
│  │ - File URL                                     │  │
│  │ - Status                                       │  │
│  └────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────┘
       │
       │ Response: { status: 'success', data: { id, file_url, status } }
       ▼
┌──────────────────────┐
│   reports.jsx        │
│   Report List        │
│   Status: Pending    │
└──────────────────────┘
```

### 2.2 Lab Report Analysis Flow

```
┌─────────────────────────────────────────────────────────────────┐
│              LAB REPORT AI ANALYSIS FLOW                         │
└─────────────────────────────────────────────────────────────────┘

┌──────────────────────┐
│ report-detail.jsx    │
│ or reports.jsx       │
└──────┬───────────────┘
       │ User clicks "Analyze Report"
       │ OR automatic analysis triggered
       ▼
┌──────────────────────────────────────────────────────┐
│                    FRONTEND                            │
│  ┌────────────────────────────────────────────────┐  │
│  │ labReportService.analyzeReport(reportId)       │  │
│  │ 1. Show "Analyzing..." status                  │  │
│  │ 2. Poll for status updates                     │  │
│  └────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────┘
       │
       │ POST /api/lab-reports/{id}/analyze
       │ Headers: Authorization: Bearer {token}
       ▼
┌──────────────────────────────────────────────────────┐
│                    BACKEND                            │
│  ┌────────────────────────────────────────────────┐  │
│  │ LabReportController::analyze()                 │  │
│  │                                                 │  │
│  │ Step 1: Validate Report                        │  │
│  │ - Check if report exists                       │  │
│  │ - Check if status is 'pending'                 │  │
│  │ - Update status to 'analyzing'                 │  │
│  │                                                 │  │
│  │ Step 2: Call OpenAI Service                    │  │
│  │ ┌──────────────────────────────────────────┐  │  │
│  │ │ OpenAIService::analyzeMedicalReport()    │  │  │
│  │ │                                           │  │  │
│  │ │ Sub-step 1: Download from S3              │  │  │
│  │ │ - Download file to temp location          │  │  │
│  │ │                                           │  │  │
│  │ │ Sub-step 2: Upload to OpenAI              │  │  │
│  │ │ - POST /v1/files                           │  │  │
│  │ │ - Upload PDF/image to OpenAI Files API    │  │  │
│  │ │                                           │  │  │
│  │ │ Sub-step 3: Create Thread                 │  │  │
│  │ │ - POST /v1/threads                         │  │  │
│  │ │ - Attach file to thread                    │  │  │
│  │ │                                           │  │  │
│  │ │ Sub-step 4: Run Assistant                 │  │  │
│  │ │ - POST /v1/threads/{id}/runs              │  │  │
│  │ │ - Use Assistant API v2                     │  │  │
│  │ │ - Medical report analysis prompt           │  │  │
│  │ │                                           │  │  │
│  │ │ Sub-step 5: Poll for Completion           │  │  │
│  │ │ - GET /v1/threads/{id}/runs/{run_id}      │  │  │
│  │ │ - Wait for 'completed' status             │  │  │
│  │ │                                           │  │  │
│  │ │ Sub-step 6: Get Messages                  │  │  │
│  │ │ - GET /v1/threads/{id}/messages           │  │  │
│  │ │ - Extract structured JSON response        │  │  │
│  │ │                                           │  │  │
│  │ │ Returns: Structured Analysis              │  │  │
│  │ │ {                                         │  │  │
│  │ │   document_type,                          │  │  │
│  │ │   report_date,                            │  │  │
│  │ │   patient_friendly_summary,               │  │  │
│  │ │   extracted_labs: [...],                  │  │  │
│  │ │   vitals: {...},                          │  │  │
│  │ │   key_findings: [...],                    │  │  │
│  │ │   next_to_discuss: [...],                 │  │  │
│  │ │   comparisons: [...]                      │  │  │
│  │ │ }                                         │  │  │
│  │ └──────────────────────────────────────────┘  │  │
│  │                                                 │  │
│  │ Step 3: Parse and Store Results                │  │
│  │ - Parse report_date (multiple formats)         │  │
│  │ - Update LabReport:                            │  │
│  │   - structured_analysis (JSON)                 │  │
│  │   - patient_friendly_summary                   │  │
│  │   - recommendations                            │  │
│  │   - report_date                                │  │
│  │   - status: 'completed'                        │  │
│  │   - analyzed_at (timestamp)                    │  │
│  │                                                 │  │
│  │ Step 4: Cleanup                                │  │
│  │ - Delete temp files                            │  │
│  │                                                 │  │
│  │ Step 5: Return Response                        │  │
│  │ - Analysis results                             │  │
│  │ - Status: 'completed'                          │  │
│  └────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────┘
       │
       │ Response: { status: 'success', data: { analysis, status } }
       ▼
┌──────────────────────┐
│ report-detail.jsx    │
│ - Summary Card       │
│ - Lab Values         │
│ - Key Findings       │
│ - Recommendations    │
│ - Trends & Charts    │
└──────────────────────┘
```

### 2.3 Lab Report Chat Flow

```
┌─────────────────────────────────────────────────────────────────┐
│              LAB REPORT CHAT (AI Q&A) FLOW                       │
└─────────────────────────────────────────────────────────────────┘

┌──────────────────────┐
│ report-detail.jsx    │
│ ReportChatBot        │
└──────┬───────────────┘
       │ User asks question about report
       │ Optional: Select specific lab value
       ▼
┌──────────────────────────────────────────────────────┐
│                    FRONTEND                            │
│  ┌────────────────────────────────────────────────┐  │
│  │ labReportService.chat(reportId, question)     │  │
│  │ - Include lab context if selected              │  │
│  │ - Include language preference                  │  │
│  └────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────┘
       │
       │ POST /api/lab-reports/{id}/chat
       │ Body: { question, lab_context?, language? }
       ▼
┌──────────────────────────────────────────────────────┐
│                    BACKEND                            │
│  ┌────────────────────────────────────────────────┐  │
│  │ LabReportController::chat()                    │  │
│  │                                                 │  │
│  │ Step 1: Build Report Context                   │  │
│  │ - Get lab report data                          │  │
│  │ - Extract structured_analysis                  │  │
│  │ - Build context string with:                   │  │
│  │   - Report metadata                            │  │
│  │   - Patient-friendly summary                   │  │
│  │   - Lab values (normal/abnormal)               │  │
│  │   - Key findings                               │  │
│  │   - Recommendations                            │  │
│  │   - Specific lab context (if selected)         │  │
│  │                                                 │  │
│  │ Step 2: Call AI Doctor Service                 │  │
│  │ - AiDoctorController::chatAboutReport()        │  │
│  │ - Use Ollama/MedGemma                          │  │
│  │ - Question + report context                    │  │
│  │                                                 │  │
│  │ Step 3: Return AI Response                     │  │
│  │ - Answer to question                           │  │
│  │ - Suggested actions                            │  │
│  └────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────┘
       │
       │ Response: { status: 'success', data: { answer, suggested_actions } }
       ▼
┌──────────────────────┐
│ ReportChatBot        │
│ - Display answer     │
│ - Show actions       │
└──────────────────────┘
```

---

## 3. Medication Tracking Flow

### 3.1 Add Medication Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                    ADD MEDICATION FLOW                           │
└─────────────────────────────────────────────────────────────────┘

┌──────────────────────┐
│ medications.jsx      │
│ List View            │
└──────┬───────────────┘
       │ User clicks "+ Add Medication"
       ▼
┌──────────────────────┐
│ add-medication.jsx   │
│ - Name               │
│ - Dose               │
│ - Unit               │
│ - Purpose            │
│ - Start Date         │
│ - Times per Day      │
│ - Notes (optional)   │
└──────┬───────────────┘
       │ Submit → API Call: POST /api/medications
       ▼
┌──────────────────────────────────────────────────────┐
│                    BACKEND                            │
│  ┌────────────────────────────────────────────────┐  │
│  │ MedicationController::store()                  │  │
│  │                                                 │  │
│  │ Step 1: Validate Input                         │  │
│  │ - Required fields: name, dose, unit, purpose   │  │
│  │ - Times per day: array of HH:mm format         │  │
│  │ - Date validation                              │  │
│  │                                                 │  │
│  │ Step 2: Create Medication                      │  │
│  │ - Medication::create()                         │  │
│  │   - user_id                                    │  │
│  │   - name, dose, unit, purpose                  │  │
│  │   - start_date                                 │  │
│  │   - end_date (optional)                        │  │
│  │   - times_per_day (JSON array)                 │  │
│  │   - active: true                               │  │
│  │   - notifications_enabled: true                │  │
│  │                                                 │  │
│  │ Step 3: Generate Medication Logs               │  │
│  │ - Create logs for each scheduled time          │  │
│  │ - For next 7 days (or until end_date)          │  │
│  │ - Status: 'pending'                            │  │
│  │                                                 │  │
│  │ Step 4: Schedule Notifications                 │  │
│  │ - Create push notification schedules           │  │
│  │ - For each scheduled time                      │  │
│  │                                                 │  │
│  │ Step 5: Return Response                        │  │
│  │ - Created medication object                    │  │
│  └────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────┘
       │
       │ Response: { status: 'success', data: { medication } }
       ▼
┌──────────────────────┐
│ medications.jsx      │
│ Updated List         │
│ New medication shown │
└──────────────────────┘
```

### 3.2 Medication Schedule & Tracking Flow

```
┌─────────────────────────────────────────────────────────────────┐
│           MEDICATION SCHEDULE & TRACKING FLOW                    │
└─────────────────────────────────────────────────────────────────┘

┌──────────────────────┐
│ medications.jsx      │
│ Medication List      │
└──────┬───────────────┘
       │ User clicks medication card
       ▼
┌──────────────────────────────────────────────────────┐
│                    FRONTEND                            │
│  ┌────────────────────────────────────────────────┐  │
│  │ medicationService.getMedication(id)            │  │
│  │ medicationService.getSchedule(id)              │  │
│  └────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────┘
       │
       │ GET /api/medications/{id}
       │ GET /api/medications/{id}/schedule
       ▼
┌──────────────────────────────────────────────────────┐
│                    BACKEND                            │
│  ┌────────────────────────────────────────────────┐  │
│  │ MedicationController::schedule()               │  │
│  │                                                 │  │
│  │ Step 1: Get Medication                         │  │
│  │ - Find medication by ID                        │  │
│  │ - Ensure user owns medication                  │  │
│  │                                                 │  │
│  │ Step 2: Generate Weekly Schedule               │  │
│  │ - Get medication logs for next 7 days          │  │
│  │ - Group by date                                │  │
│  │ - Include:                                     │  │
│  │   - Scheduled time                             │  │
│  │   - Status (pending/taken/skipped)             │  │
│  │   - Taken timestamp (if taken)                 │  │
│  │                                                 │  │
│  │ Step 3: Return Schedule                        │  │
│  │ - Weekly view (7 days)                         │  │
│  │ - Daily doses with status                      │  │
│  └────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────┘
       │
       │ Response: { status: 'success', data: { schedule } }
       ▼
┌──────────────────────┐
│ medication-detail    │
│ .jsx                 │
│ - Weekly Schedule    │
│ - Time slots (circles│
│ - Status indicators  │
└──────┬───────────────┘
       │ User taps time slot to mark as taken
       ▼
┌──────────────────────────────────────────────────────┐
│                    FRONTEND                            │
│  ┌────────────────────────────────────────────────┐  │
│  │ medicationService.markTaken(id, logId)         │  │
│  └────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────┘
       │
       │ POST /api/medications/{id}/mark-taken
       │ Body: { log_id, taken_at }
       ▼
┌──────────────────────────────────────────────────────┐
│                    BACKEND                            │
│  ┌────────────────────────────────────────────────┐  │
│  │ MedicationController::markTaken()              │  │
│  │                                                 │  │
│  │ Step 1: Find Medication Log                    │  │
│  │ - Find log by ID                               │  │
│  │ - Ensure belongs to medication                 │  │
│  │ - Ensure belongs to user                       │  │
│  │                                                 │  │
│  │ Step 2: Update Log Status                      │  │
│  │ - Update status: 'taken'                       │  │
│  │ - Set taken_at: current timestamp              │  │
│  │                                                 │  │
│  │ Step 3: Return Success                         │  │
│  │ - Updated log object                           │  │
│  └────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────┘
       │
       │ Response: { status: 'success' }
       ▼
┌──────────────────────┐
│ medication-detail    │
│ .jsx                 │
│ Time slot turns      │
│ GREEN (✓ Taken)      │
└──────────────────────┘
```

### 3.3 Medication Notification Flow

```
┌─────────────────────────────────────────────────────────────────┐
│              MEDICATION NOTIFICATION FLOW                         │
└─────────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────┐
│                    BACKEND                            │
│  ┌────────────────────────────────────────────────┐  │
│  │ Scheduled Job (Cron)                           │  │
│  │ Runs every minute                              │  │
│  │                                                 │  │
│  │ Step 1: Find Due Medications                   │  │
│  │ - Query MedicationLogs                         │  │
│  │ - Status: 'pending'                            │  │
│  │ - scheduled_time <= now                        │  │
│  │ - Within last 5 minutes (grace period)         │  │
│  │                                                 │  │
│  │ Step 2: Check User Preferences                 │  │
│  │ - medication.notifications_enabled = true      │  │
│  │ - User has notification permissions            │  │
│  │                                                 │  │
│  │ Step 3: Send Push Notification                 │  │
│  │ - Title: "Time to take {medication_name}"     │  │
│  │ - Body: "Take {dose} {unit} of {name}"        │  │
│  │ - Data: {                                      │  │
│  │     type: 'medication_reminder',               │  │
│  │     medication_id,                             │  │
│  │     log_id                                      │  │
│  │   }                                            │  │
│  └────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────┘
       │
       │ Push Notification Sent
       ▼
┌──────────────────────────────────────────────────────┐
│                    FRONTEND                            │
│  ┌────────────────────────────────────────────────┐  │
│  │ NotificationListener                           │  │
│  │                                                 │  │
│  │ Step 1: Notification Received                  │  │
│  │ - expo-notifications listener                  │  │
│  │ - Foreground: Show alert                       │  │
│  │ - Background: Show notification                │  │
│  │                                                 │  │
│  │ Step 2: User Taps Notification                 │  │
│  │ - Check notification.data.type                 │  │
│  │ - If 'medication_reminder':                    │  │
│  │   - Navigate to medication-detail              │  │
│  │   - Open with medication_id                    │  │
│  │   - Highlight relevant time slot               │  │
│  │                                                 │  │
│  │ Step 3: Mark as Read                           │  │
│  │ - Add to notification history                  │  │
│  │ - Update UI if on notifications screen         │  │
│  └────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────┘
       │
       ▼
┌──────────────────────┐
│ medication-detail    │
│ .jsx                 │
│ Highlighted time     │
│ slot (PENDING)       │
└──────────────────────┘
```

---

## 4. AI Doctor Chat Flow

### 4.1 Gemini AI Doctor Chat Flow

```
┌─────────────────────────────────────────────────────────────────┐
│              GEMINI AI DOCTOR CHAT FLOW                          │
└─────────────────────────────────────────────────────────────────┘

┌──────────────────────┐
│ dr-gemini.jsx        │
│ Chat Interface       │
└──────┬───────────────┘
       │ User opens AI Doctor or sends message
       │ Optional: Attach image (symptoms, lab report)
       ▼
┌──────────────────────────────────────────────────────┐
│                    FRONTEND                            │
│  ┌────────────────────────────────────────────────┐  │
│  │ medicalChatService.sendMessage()               │  │
│  │ - Include message text                         │  │
│  │ - Include conversation history                 │  │
│  │ - Include image (if attached)                  │  │
│  │   - Upload image to S3 first                   │  │
│  └────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────┘
       │
       │ POST /api/medical-chat/chat
       │ Body: FormData { message, conversation_history, image? }
       ▼
┌──────────────────────────────────────────────────────┐
│                    BACKEND                            │
│  ┌────────────────────────────────────────────────┐  │
│  │ MedicalChatController::chat()                  │  │
│  │                                                 │  │
│  │ Step 1: Handle Image (if provided)             │  │
│  │ - Upload image to S3                           │  │
│  │ - Get S3 URL                                   │  │
│  │ - Convert to base64 if needed                  │  │
│  │                                                 │  │
│  │ Step 2: Build Conversation Context             │  │
│  │ - Parse conversation_history                   │  │
│  │ - Format for Gemini API                        │  │
│  │ - Add system prompt (medical assistant)        │  │
│  │                                                 │  │
│  │ Step 3: Call Gemini Service                    │  │
│  │ ┌──────────────────────────────────────────┐  │  │
│  │ │ GeminiService::conductMedicalInterview() │  │  │
│  │ │                                           │  │  │
│  │ │ Sub-step 1: Get Access Token              │  │  │
│  │ │ - If Vertex AI: JWT → OAuth token         │  │  │
│  │ │ - If Standard API: Use API key            │  │  │
│  │ │                                           │  │  │
│  │ │ Sub-step 2: Build Request                 │  │  │
│  │ │ - Model: gemini-1.5-flash                 │  │  │
│  │ │ - Messages: conversation history          │  │  │
│  │ │ - User message + context                  │  │  │
│  │ │ - Image parts (if provided)               │  │  │
│  │ │                                           │  │  │
│  │ │ Sub-step 3: API Call                      │  │  │
│  │ │ - POST /v1beta/models/{model}:generate    │  │  │
│  │ │ - Or Vertex AI endpoint                   │  │  │
│  │ │                                           │  │  │
│  │ │ Sub-step 4: Parse Response                │  │  │
│  │ │ - Extract assistant reply                 │  │  │
│  │ │ - Detect emergency situations             │  │  │
│  │ │ - Generate suggested actions              │  │  │
│  │ │                                           │  │  │
│  │ │ Returns: {                                 │  │  │
│  │ │   doctor_reply,                            │  │  │
│  │ │   suggested_actions: [...],                │  │  │
│  │ │   is_emergency: boolean,                   │  │  │
│  │ │   analysis_stage                           │  │  │
│  │ │ }                                          │  │  │
│  │ └──────────────────────────────────────────┘  │  │
│  │                                                 │  │
│  │ Step 4: Handle Emergency (if detected)         │  │
│  │ - Add emergency warning to response            │  │
│  │ - Suggest immediate actions                    │  │
│  │                                                 │  │
│  │ Step 5: Return Response                        │  │
│  │ - Doctor reply                                 │  │
│  │ - Suggested actions                            │  │
│  │ - Emergency flag                               │  │
│  └────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────┘
       │
       │ Response: { status: 'success', data: { doctor_reply, suggested_actions } }
       ▼
┌──────────────────────┐
│ dr-gemini.jsx        │
│ - Display reply      │
│ - Show actions       │
│ - Continue chat      │
└──────────────────────┘
```

### 4.2 MedGemma (Ollama) AI Doctor Chat Flow

```
┌─────────────────────────────────────────────────────────────────┐
│           MEDGEMMA (OLLAMA) AI DOCTOR CHAT FLOW                  │
└─────────────────────────────────────────────────────────────────┘

┌──────────────────────┐
│ dr-gemini.jsx        │
│ Chat Interface       │
│ (Uses MedGemma)      │
└──────┬───────────────┘
       │ User sends message
       │ Optional: Attach image
       ▼
┌──────────────────────────────────────────────────────┐
│                    FRONTEND                            │
│  ┌────────────────────────────────────────────────┐  │
│  │ medicalChatService.sendMessage()               │  │
│  │ - Message text                                 │  │
│  │ - Conversation history                         │  │
│  │ - Image (if attached)                          │  │
│  └────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────┘
       │
       │ POST /api/medical-chat/chat
       │ Body: { message, conversation_history, image? }
       ▼
┌──────────────────────────────────────────────────────┐
│                    BACKEND                            │
│  ┌────────────────────────────────────────────────┐  │
│  │ AiDoctorController::chat()                     │  │
│  │                                                 │  │
│  │ Step 1: Handle Image (if provided)             │  │
│  │ - Upload to S3                                 │  │
│  │ - Convert to base64                            │  │
│  │                                                 │  │
│  │ Step 2: Determine Pipeline                     │  │
│  │ - If image provided:                           │  │
│  │   → Use Hybrid Pipeline (text + vision)        │  │
│  │ - Else:                                        │  │
│  │   → Use Text Pipeline (MedGemma only)          │  │
│  │                                                 │  │
│  │ Step 3A: Text Pipeline (No Image)              │  │
│  │ ┌──────────────────────────────────────────┐  │  │
│  │ │ POST {ollama_url}/api/chat                │  │  │
│  │ │ {                                         │  │  │
│  │ │   model: "medgemma-4b-it-GGUF:Q4_K_M",   │  │  │
│  │ │   messages: [                             │  │  │
│  │ │     { role: "system", content: "..." },   │  │  │
│  │ │     ...conversation_history,              │  │  │
│  │ │     { role: "user", content: message }    │  │  │
│  │ │   ]                                        │  │  │
│  │ │ }                                          │  │  │
│  │ └──────────────────────────────────────────┘  │  │
│  │                                                 │  │
│  │ Step 3B: Hybrid Pipeline (With Image)          │  │
│  │ ┌──────────────────────────────────────────┐  │  │
│  │ │ Phase 1: Vision Model                     │  │  │
│  │ │ - POST {ollama_url}/api/chat              │  │  │
│  │ │ - Model: "minicpm-v"                      │  │  │
│  │ │ - Analyze image                           │  │  │
│  │ │ - Extract visual information              │  │  │
│  │ │                                           │  │  │
│  │ │ Phase 2: Medical Model                     │  │  │
│  │ │ - POST {ollama_url}/api/chat              │  │  │
│  │ │ - Model: "medgemma-4b-it-GGUF:Q4_K_M"    │  │  │
│  │ │ - Combine:                                │  │  │
│  │ │   - User message                          │  │  │
│  │ │   - Vision analysis                       │  │  │
│  │ │   - Conversation history                  │  │  │
│  │ │ - Generate medical response               │  │  │
│  │ └──────────────────────────────────────────┘  │  │
│  │                                                 │  │
│  │ Step 4: Save Session (Optional)                │  │
│  │ - Create/Update ConversationSession           │  │
│  │ - Store messages                              │  │
│  │                                                 │  │
│  │ Step 5: Parse Response                        │  │
│  │ - Extract assistant message                   │  │
│  │ - Detect emergency                            │  │
│  │ - Generate suggested actions                  │  │
│  │                                                 │  │
│  │ Step 6: Return Response                       │  │
│  │ - Doctor reply                                │  │
│  │ - Suggested actions                           │  │
│  │ - Emergency flag                              │  │
│  └────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────┘
       │
       │ Response: { status: 'success', data: { doctor_reply, suggested_actions } }
       ▼
┌──────────────────────┐
│ dr-gemini.jsx        │
│ - Display reply      │
│ - Continue chat      │
└──────────────────────┘
```

### 4.3 Conversation Report Generation Flow

```
┌─────────────────────────────────────────────────────────────────┐
│           CONVERSATION REPORT GENERATION FLOW                    │
└─────────────────────────────────────────────────────────────────┘

┌──────────────────────┐
│ dr-gemini.jsx        │
│ After conversation   │
└──────┬───────────────┘
       │ User clicks "Generate Report"
       ▼
┌──────────────────────────────────────────────────────┐
│                    FRONTEND                            │
│  ┌────────────────────────────────────────────────┐  │
│  │ conversationReportService.generateReport()     │  │
│  │ - Include session ID                           │  │
│  │ - Include conversation history                 │  │
│  └────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────┘
       │
       │ POST /api/medical-chat/generate-report
       │ Body: { session_id, conversation_history }
       ▼
┌──────────────────────────────────────────────────────┐
│                    BACKEND                            │
│  ┌────────────────────────────────────────────────┐  │
│  │ AiDoctorController::generateReport()           │  │
│  │                                                 │  │
│  │ Step 1: Get Conversation Session               │  │
│  │ - Load session by ID                           │  │
│  │ - Get all messages                             │  │
│  │                                                 │  │
│  │ Step 2: Analyze Conversation                   │  │
│  │ - Use AI to summarize conversation             │  │
│  │ - Extract key points                           │  │
│  │ - Identify recommendations                     │  │
│  │                                                 │  │
│  │ Step 3: Generate Report                        │  │
│  │ - Create ConversationReport                    │  │
│  │ - Store report_data (JSON):                    │  │
│  │   {                                            │  │
│  │     summary,                                   │  │
│  │     key_points: [...],                         │  │
│  │     recommendations: [...],                    │  │
│  │     conversation_excerpt,                      │  │
│  │     generated_at                               │  │
│  │   }                                            │  │
│  │                                                 │  │
│  │ Step 4: Return Report                          │  │
│  │ - Report ID                                    │  │
│  │ - Report data                                  │  │
│  └────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────┘
       │
       │ Response: { status: 'success', data: { report } }
       ▼
┌──────────────────────┐
│ conversation-reports │
│ .jsx                 │
│ - Report List        │
│ - View Report        │
│ - Share Report       │
└──────────────────────┘
```

---

## 5. Emergency Access Flow

### 5.1 Emergency Access Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                    EMERGENCY ACCESS FLOW                         │
└─────────────────────────────────────────────────────────────────┘

┌──────────────────────┐
│ home.jsx             │
│ Emergency Button     │
└──────┬───────────────┘
       │ User taps "Emergency Access"
       ▼
┌──────────────────────┐
│ emergency.jsx        │
│ Emergency Screen     │
└──────┬───────────────┘
       │ Loads user health information
       ▼
┌──────────────────────────────────────────────────────┐
│                    FRONTEND                            │
│  ┌────────────────────────────────────────────────┐  │
│  │ 1. Load User Profile                           │  │
│  │    - user_profile.jsx.getProfile()             │  │
│  │                                                 │  │
│  │ 2. Load Active Medications                     │  │
│  │    - medicationService.getMedications()        │  │
│  │                                                 │  │
│  │ 3. Load Recent Lab Reports                     │  │
│  │    - labReportService.getUserReports()         │  │
│  └────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────┘
       │
       │ API Calls: GET /api/user-profile
       │           GET /api/medications?active=true
       │           GET /api/lab-reports?limit=5
       ▼
┌──────────────────────────────────────────────────────┐
│                    BACKEND                            │
│  ┌────────────────────────────────────────────────┐  │
│  │ Returns:                                        │  │
│  │ - User profile data                            │  │
│  │ - Active medications list                      │  │
│  │ - Recent lab reports                           │  │
│  └────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────┘
       │
       │ Response data
       ▼
┌──────────────────────┐
│ emergency.jsx        │
│ Display:             │
│ - Personal Info      │
│   (Name, DOB, Blood) │
│ - Allergies          │
│ - Current Medications│
│ - Medical Conditions │
│ - Emergency Contacts │
│ - Recent Reports     │
│                      │
│ Actions:             │
│ - Share Profile      │
│ - Call Emergency     │
│ - Find Hospital      │
└──────────────────────┘
```

### 5.2 Send Health Profile to Hospital Flow

```
┌─────────────────────────────────────────────────────────────────┐
│          SEND HEALTH PROFILE TO HOSPITAL FLOW                    │
└─────────────────────────────────────────────────────────────────┘

┌──────────────────────┐
│ emergency.jsx        │
│ or quick-risk.jsx    │
└──────┬───────────────┘
       │ User clicks "Send to Hospital"
       │ Enters hospital email
       ▼
┌──────────────────────────────────────────────────────┐
│                    FRONTEND                            │
│  ┌────────────────────────────────────────────────┐  │
│  │ hospitalService.sendHealthProfile()            │  │
│  │ - Hospital email                               │  │
│  │ - Hospital name                                │  │
│  │ - Hospital address (optional)                  │  │
│  └────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────┘
       │
       │ POST /api/hospital/send-health-profile
       │ Body: { hospital_email, hospital_name, hospital_address? }
       ▼
┌──────────────────────────────────────────────────────┐
│                    BACKEND                            │
│  ┌────────────────────────────────────────────────┐  │
│  │ HospitalController::sendHealthProfile()        │  │
│  │                                                 │  │
│  │ Step 1: Gather Health Data                     │  │
│  │ - Get user profile                             │  │
│  │ - Get active medications                       │  │
│  │ - Compile health summary                       │  │
│  │                                                 │  │
│  │ Step 2: Send Email to Hospital                 │  │
│  │ - HealthProfileMail                            │  │
│  │ - Subject: "Health Profile for {name}"         │  │
│  │ - Body includes:                               │  │
│  │   - Personal information                       │  │
│  │   - Blood type, allergies                      │  │
│  │   - Medical conditions                         │  │
│  │   - Current medications                        │  │
│  │   - Emergency contacts                         │  │
│  │                                                 │  │
│  │ Step 3: Send Emergency Alerts                  │  │
│  │ - For each emergency contact with email        │  │
│  │ - EmergencyAlertMail                           │  │
│  │ - Subject: "🚨 URGENT: {name} Needs Help"     │  │
│  │ - More urgent tone                             │  │
│  │                                                 │  │
│  │ Step 4: Return Response                        │  │
│  │ - Emails sent count                            │  │
│  │ - Recipients list                              │  │
│  └────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────┘
       │
       │ Response: { status: 'success', data: { emails_sent, recipients } }
       ▼
┌──────────────────────┐
│ Success Message      │
│ "Health profile sent │
│ to {hospital_name}"  │
└──────────────────────┘
```

---

## 6. Social Features Flow

### 6.1 Follow User Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                      FOLLOW USER FLOW                            │
└─────────────────────────────────────────────────────────────────┘

┌──────────────────────┐
│ socialService        │
│ searchByPhone()      │
│ or profile screen    │
└──────┬───────────────┘
       │ User searches by phone or views profile
       │ User clicks "Follow"
       ▼
┌──────────────────────────────────────────────────────┐
│                    FRONTEND                            │
│  ┌────────────────────────────────────────────────┐  │
│  │ socialService.followUser(userId)               │  │
│  └────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────┘
       │
       │ POST /api/social/follow/{userId}
       │ Headers: Authorization: Bearer {token}
       ▼
┌──────────────────────────────────────────────────────┐
│                    BACKEND                            │
│  ┌────────────────────────────────────────────────┐  │
│  │ SocialController::followUser()                 │  │
│  │                                                 │  │
│  │ Step 1: Validate                               │  │
│  │ - Check if user exists                         │  │
│  │ - Check if not following self                  │  │
│  │ - Check if already following                   │  │
│  │                                                 │  │
│  │ Step 2: Create Follow Relationship             │  │
│  │ - UserFollow::create()                         │  │
│  │   - follower_id: current user                  │  │
│  │   - following_id: target user                  │  │
│  │                                                 │  │
│  │ Step 3: Return Success                         │  │
│  │ - Confirmation message                         │  │
│  └────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────┘
       │
       │ Response: { status: 'success', message: "You are now following..." }
       ▼
┌──────────────────────┐
│ Profile Updated      │
│ Button changes to    │
│ "Following"          │
└──────────────────────┘
```

### 6.2 Send Message Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                      SEND MESSAGE FLOW                            │
└─────────────────────────────────────────────────────────────────┘

┌──────────────────────┐
│ conversation.jsx     │
│ Chat Screen          │
└──────┬───────────────┘
       │ User types message
       │ User clicks "Send"
       ▼
┌──────────────────────────────────────────────────────┐
│                    FRONTEND                            │
│  ┌────────────────────────────────────────────────┐  │
│  │ socialService.sendMessage()                    │  │
│  │ - receiver_id                                  │  │
│  │ - message text                                 │  │
│  └────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────┘
       │
       │ POST /api/social/messages
       │ Body: { receiver_id, message }
       ▼
┌──────────────────────────────────────────────────────┐
│                    BACKEND                            │
│  ┌────────────────────────────────────────────────┐  │
│  │ SocialController::sendMessage()                │  │
│  │                                                 │  │
│  │ Step 1: Validate                               │  │
│  │ - Check receiver exists                        │  │
│  │ - Validate message not empty                   │  │
│  │                                                 │  │
│  │ Step 2: Create Message                         │  │
│  │ - UserMessage::create()                        │  │
│  │   - sender_id: current user                    │  │
│  │   - receiver_id: target user                   │  │
│  │   - message: text                              │  │
│  │   - read_at: null                              │  │
│  │                                                 │  │
│  │ Step 3: Send Push Notification (Optional)      │  │
│  │ - Notify receiver of new message               │  │
│  │                                                 │  │
│  │ Step 4: Return Message                         │  │
│  │ - Created message object                       │  │
│  └────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────┘
       │
       │ Response: { status: 'success', data: { message } }
       ▼
┌──────────────────────┐
│ conversation.jsx     │
│ Message appears in   │
│ chat bubble          │
│ Status: Sent         │
└──────────────────────┘
```

---

## 7. Notification Flow

### 7.1 Notification Delivery Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                  NOTIFICATION DELIVERY FLOW                      │
└─────────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────┐
│                    BACKEND                            │
│  ┌────────────────────────────────────────────────┐  │
│  │ Notification Trigger                           │  │
│  │ - Medication reminder                          │  │
│  │ - Lab report analysis complete                 │  │
│  │ - New message received                         │  │
│  │                                                 │  │
│  │ Step 1: Create Notification                    │  │
│  │ - Build notification payload                   │  │
│  │ - Include user token                           │  │
│  │                                                 │  │
│  │ Step 2: Send via Expo Push                     │  │
│  │ - POST https://exp.host/--/api/v2/push         │  │
│  │ - Target user's device token                   │  │
│  │                                                 │  │
│  │ Step 3: Store in History (Optional)            │  │
│  │ - Save notification record                     │  │
│  └────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────┘
       │
       │ Push Notification Sent
       ▼
┌──────────────────────────────────────────────────────┐
│                    DEVICE (iOS/Android)               │
│  ┌────────────────────────────────────────────────┐  │
│  │ Notification Received                          │  │
│  │ - If app is foreground: Show in-app            │  │
│  │ - If app is background: Show system            │  │
│  │ - If app is closed: Show system                │  │
│  └────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────┘
       │
       │ User sees notification
       ▼
┌──────────────────────────────────────────────────────┐
│                    FRONTEND                            │
│  ┌────────────────────────────────────────────────┐  │
│  │ NotificationListener                           │  │
│  │                                                 │  │
│  │ Step 1: Receive Notification                   │  │
│  │ - expo-notifications listener                  │  │
│  │ - Foreground: Show alert                       │  │
│  │                                                 │  │
│  │ Step 2: User Taps Notification                 │  │
│  │ - Check notification.data.type                 │  │
│  │                                                 │  │
│  │ Step 3: Navigate Based on Type                 │  │
│  │ - 'medication_reminder'                        │  │
│  │   → Navigate to medication-detail              │  │
│  │ - 'report_analysis_complete'                   │  │
│  │   → Navigate to report-detail                  │  │
│  │ - 'new_message'                                │  │
│  │   → Navigate to conversation                   │  │
│  │                                                 │  │
│  │ Step 4: Add to History                         │  │
│  │ - Save to AsyncStorage                         │  │
│  │ - Update notifications screen                  │  │
│  └────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────┘
       │
       ▼
┌──────────────────────┐
│ Appropriate Screen   │
│ Opens automatically  │
└──────────────────────┘
```

---

## 8. Profile Management Flow

### 8.1 Update Profile Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                    UPDATE PROFILE FLOW                           │
└─────────────────────────────────────────────────────────────────┘

┌──────────────────────┐
│ profile.jsx          │
│ Profile View         │
└──────┬───────────────┘
       │ User clicks "Edit Profile"
       ▼
┌──────────────────────┐
│ health-profile-edit  │
│ .jsx                 │
│ Edit Form            │
└──────┬───────────────┘
       │ User edits fields
       │ User clicks "Save"
       ▼
┌──────────────────────────────────────────────────────┐
│                    FRONTEND                            │
│  ┌────────────────────────────────────────────────┐  │
│  │ user_profile.jsx.updateProfile()               │  │
│  │ - Profile data                                 │  │
│  └────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────┘
       │
       │ POST /api/user-profile
       │ Body: { profile_data }
       ▼
┌──────────────────────────────────────────────────────┐
│                    BACKEND                            │
│  ┌────────────────────────────────────────────────┐  │
│  │ ProfileController::createProfile()             │  │
│  │                                                 │  │
│  │ Step 1: Validate Input                         │  │
│  │ - Validate profile fields                      │  │
│  │                                                 │  │
│  │ Step 2: Create/Update Profile                  │  │
│  │ - UserProfile::updateOrCreate()                │  │
│  │   - user_id                                    │  │
│  │   - date_of_birth                              │  │
│  │   - gender                                     │  │
│  │   - height, weight                             │  │
│  │   - blood_type                                 │  │
│  │   - allergies                                  │  │
│  │   - medical_conditions                         │  │
│  │   - family_history                             │  │
│  │   - emergency_contacts (JSON)                  │  │
│  │                                                 │  │
│  │ Step 3: Return Success                         │  │
│  │ - Updated profile object                       │  │
│  └────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────┘
       │
       │ Response: { status: 'success', data: { profile } }
       ▼
┌──────────────────────┐
│ health-profile.jsx   │
│ Updated Profile      │
│ Display              │
└──────────────────────┘
```

---

## 9. Hospital Integration Flow

### 9.1 Find Nearest Hospital Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                FIND NEAREST HOSPITAL FLOW                        │
└─────────────────────────────────────────────────────────────────┘

┌──────────────────────┐
│ home.jsx             │
│ "Find Nearest        │
│ Hospital" Button     │
└──────┬───────────────┘
       │ User taps button
       ▼
┌──────────────────────┐
│ quick-risk.jsx       │
│ Hospital Finder      │
└──────┬───────────────┘
       │ Loads with map
       ▼
┌──────────────────────────────────────────────────────┐
│                    FRONTEND                            │
│  ┌────────────────────────────────────────────────┐  │
│  │ 1. Request Location Permission                 │  │
│  │    - expo-location requestPermissionsAsync()   │  │
│  │                                                 │  │
│  │ 2. Get Current Location                        │  │
│  │    - expo-location getCurrentPositionAsync()   │  │
│  │                                                 │  │
│  │ 3. Search Nearby Hospitals                     │  │
│  │    - Google Places API                         │  │
│  │    - Query: "hospital near me"                 │  │
│  │    - Include distance, rating                  │  │
│  │                                                 │  │
│  │ 4. Display on Map                              │  │
│  │    - react-native-maps                         │  │
│  │    - Markers for each hospital                 │  │
│  │    - Show distance                             │  │
│  │                                                 │  │
│  │ 5. User Selects Hospital                       │  │
│  │    - Show hospital details                     │  │
│  │    - "Send Health Profile" button              │  │
│  │    - "Get Directions" button                   │  │
│  └────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────┘
       │
       │ If "Send Health Profile" clicked
       ▼
┌──────────────────────────────────────────────────────┐
│                    BACKEND                            │
│  ┌────────────────────────────────────────────────┐  │
│  │ HospitalController::sendHealthProfile()        │  │
│  │ (See Emergency Flow - Section 5.2)             │  │
│  └────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────┘
```

---

## 10. Complete System Architecture Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                  COMPLETE SYSTEM ARCHITECTURE                    │
└─────────────────────────────────────────────────────────────────┘

                    ┌─────────────────┐
                    │  Mobile App     │
                    │  (React Native) │
                    └────────┬────────┘
                             │
                             │ HTTPS/REST API
                             │ Bearer Token Auth
                             │
        ┌────────────────────┼────────────────────┐
        │                    │                    │
        ▼                    ▼                    ▼
┌───────────────┐  ┌───────────────┐  ┌───────────────┐
│   Laravel     │  │   AWS S3      │  │   AI Services │
│   Backend     │  │   Storage     │  │               │
│               │  │               │  │  - OpenAI     │
│  - API Routes │  │  - Lab Reports│  │  - Gemini     │
│  - Controllers│  │  - Images     │  │  - Grok       │
│  - Models     │  │  - Files      │  │  - Ollama     │
│  - Services   │  │               │  │               │
│  - Database   │  │               │  │               │
└───────┬───────┘  └───────────────┘  └───────┬───────┘
        │                                      │
        │                                      │
        ▼                                      │
┌───────────────┐                             │
│   Database    │                             │
│   (MySQL/     │                             │
│   PostgreSQL) │                             │
│               │                             │
│  - Users      │                             │
│  - Profiles   │                             │
│  - Reports    │                             │
│  - Medications│                             │
│  - Sessions   │                             │
│  - Messages   │                             │
└───────────────┘                             │
                                              │
                                              ▼
                                    ┌───────────────┐
                                    │ Email Service │
                                    │ (SMTP/Mailgun)│
                                    │               │
                                    │  - OTP        │
                                    │  - Alerts     │
                                    │  - Profiles   │
                                    └───────────────┘
```

---

## Legend

### Flowchart Symbols

- **┌───┐** - Process/Operation
- **▼** - Flow direction (down)
- **─** - Flow direction (horizontal)
- **│** - Flow direction (vertical)
- **├──** - Decision/Parallel paths
- **└──** - End of flow

### Status Indicators

- ✅ - Success/Completed
- ❌ - Error/Failed
- ⏳ - In Progress/Pending
- 🔄 - Retry/Repeat
- ⚠️ - Warning/Caution

---

**Document Version:** 1.0  
**Last Updated:** January 2025  
**Total Diagrams:** 20+ workflow diagrams
