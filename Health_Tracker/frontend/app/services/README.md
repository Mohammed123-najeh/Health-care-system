# API Services Documentation

## Overview
This folder contains all API service files that act as a **bridge** connecting the frontend React Native app to the Laravel backend API. This architecture pattern is also known as the **API Service Layer** or **Repository Pattern**.

## What is the Services Folder?

Think of the services folder as a **translator** and **bridge** between two different worlds:
- **Frontend (React Native)**: User interface and UI components
- **Backend (Laravel API)**: Server, database, and external services (OpenAI, AWS S3)

The services layer **isolates** the frontend from API implementation details, making code:
- ✅ More maintainable
- ✅ Easier to test
- ✅ Reusable across components
- ✅ Independent of backend changes

---

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                    FRONTEND (React Native)                       │
├─────────────────────────────────────────────────────────────────┤
│                                                                   │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐          │
│  │   Screen 1   │  │   Screen 2   │  │   Screen 3   │  ...     │
│  │ (Components) │  │ (Components) │  │ (Components) │          │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘          │
│         │                 │                 │                  │
│         └─────────────────┼─────────────────┘                  │
│                           │                                    │
│                  ┌────────▼─────────┐                          │
│                  │  SERVICES LAYER  │  ← Bridge/Translator     │
│                  │                  │                          │
│                  │  • authService   │                          │
│                  │  • labReportSvc  │                          │
│                  │  • medicationSvc │                          │
│                  │  • api.jsx (base)│                          │
│                  └────────┬─────────┘                          │
└───────────────────────────┼──────────────────────────────────┘
                            │ HTTP Requests
                            │ (with Auth Token)
┌───────────────────────────▼──────────────────────────────────┐
│                    BACKEND (Laravel API)                       │
├───────────────────────────────────────────────────────────────┤
│                                                               │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐       │
│  │ AuthController│  │ LabReportCtrl│ │MedicationCtrl│  ...  │
│  └──────────────┘  └──────────────┘  └──────────────┘       │
│         │                 │                 │                │
│         └─────────────────┼─────────────────┘                │
│                           │                                  │
│                  ┌────────▼─────────┐                        │
│                  │    DATABASE      │                        │
│                  │  (MySQL/MariaDB) │                        │
│                  └──────────────────┘                        │
│                                                               │
│         ┌────────────┐  ┌──────────────┐                    │
│         │   OpenAI   │  │  AWS S3      │                    │
│         │    API     │  │  Storage     │                    │
│         └────────────┘  └──────────────┘                    │
└───────────────────────────────────────────────────────────────┘
```

---

## Files Structure

### 1. `api.jsx` (Base Service)
**Purpose**: Foundation of all API communication

**Features**:
- Base URL management (`http://192.168.10.107:8000/api`)
- Automatic token injection in headers
- Error handling (401 = logout)
- HTTP methods: `get()`, `post()`, `put()`, `delete()`, `uploadFile()`

**Key Responsibilities**:
```javascript
✓ Adds Authorization: Bearer {token} to every request
✓ Handles 401 errors by clearing storage
✓ Parses JSON responses
✓ Logs API errors consistently
```

---

### 2. `authService.jsx` (Authentication)
**Purpose**: User authentication and authorization

**Methods**:
- `register(userData)` - Create new user
- `login(email, password)` - User login
- `logout()` - User logout
- `getCurrentUser()` - Get stored user
- `isAuthenticated()` - Check auth status
- `fetchCurrentUser()` - Get user from API

**Data Transformation**:
```javascript
// Frontend format (camelCase)
{ firstName: "John", lastName: "Doe" }

// Transformed to backend format (snake_case)
{ first_name: "John", last_name: "Doe" }
```

---

### 3. `labReportService.jsx` (Lab Reports)
**Purpose**: Medical lab report upload, analysis, and retrieval

**Methods**:
- `uploadReport(fileUri, fileType)` - Upload PDF/image
- `analyzeReport(reportId)` - Trigger OpenAI analysis
- `getUserReports(params)` - Get all reports
- `getReportDetails(reportId)` - Get specific report
- `deleteReport(reportId)` - Delete report
- `getLabTrends(analyte)` - Get trend data
- `getHealthSummary()` - Dashboard summary

**Feature Highlight**: Automatic retry on analysis failure

---

### 4. `medicationService.jsx` (Medications)
**Purpose**: Medication tracking and schedules

**Methods**:
- `getMedications()` - List all medications
- `createMedication(data)` - Add new medication
- `updateMedication(id, data)` - Edit medication
- `deleteMedication(id)` - Remove medication
- `markAsTaken(id, date, time)` - Record dose taken
- `getTodaysMedications()` - Today's schedule

---

### 5. `user_profile.jsx` (User Profile)
**Purpose**: User profile management

**Methods**:
- Profile CRUD operations
- Update user information

---

### 6. `notificationService.jsx` (Notifications)
**Purpose**: Push notifications and reminders

**Methods**:
- Schedule medication reminders
- Cancel notifications

---

### 7. `googleAuth.jsx` (Google OAuth)
**Purpose**: Google sign-in integration

**Methods**:
- Google authentication flow
- OAuth token management

---

## How It Works: Real Example

Let's trace a complete flow:

### **User Uploads a Lab Report**

```javascript
// 1. USER ACTION (Frontend Screen)
// File: upload-report.jsx

const handleUpload = async () => {
  const file = { uri: '...', type: 'image/jpeg' };
  
  // Call service method
  const result = await labReportService.uploadReport(
    file.uri, 
    file.type
  );
};
```

```javascript
// 2. SERVICE LAYER TRANSFORMS REQUEST
// File: labReportService.jsx

async uploadReport(fileUri, fileType, onProgress) {
  console.log('📤 Uploading...');
  
  // Calls base API service
  const response = await apiService.uploadFile(
    '/lab-reports/upload',  // Endpoint
    fileUri,                 // File data
    fileType,               // MIME type
    onProgress              // Progress callback
  );
  
  return response;
}
```

```javascript
// 3. BASE API SERVICE SENDS HTTP REQUEST
// File: api.jsx

async uploadFile(endpoint, fileUri, fileType, onProgress) {
  const url = 'http://192.168.10.107:8000/api/lab-reports/upload';
  
  const token = await storage.getToken(); // Get auth token
  
  const formData = new FormData();
  formData.append('file', { uri: fileUri, type: fileType });
  
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`, // ✅ Auto-added
      'Accept': 'application/json'
    },
    body: formData
  });
  
  return response.json();
}
```

```
// 4. BACKEND PROCESSES REQUEST
// File: LabReportController.php

public function upload(Request $request) {
    $user = Auth::user();  // Token validated
  
    $file = $request->file('file');
    
    // Upload to AWS S3
    $path = Storage::disk('s3')->put('lab-reports', $file);
    
    // Save to database
    $report = LabReport::create([
        'user_id' => $user->id,
        'original_file_url' => $path,
        'status' => 'pending'
    ]);
    
    return response()->json([
        'status' => 'success',
        'data' => ['id' => $report->id]
    ]);
}
```

```javascript
// 5. RESPONSE TRAVELS BACK
// Frontend receives success response
// User sees "Upload successful" message
```

---

## Benefits of This Architecture

### 1. **Separation of Concerns**
- UI components don't know about API endpoints
- Easy to change API without touching screens

### 2. **Reusability**
```javascript
// One service method used in multiple screens
labReportService.getUserReports()
  ├─ home.jsx (dashboard)
  ├─ reports.jsx (list view)
  └─ profile.jsx (user stats)
```

### 3. **Automatic Token Management**
Every request automatically includes:
```javascript
headers: {
  'Authorization': 'Bearer eyJ0eXAiOiJKV1QiLCJhbGc...'
}
```

### 4. **Consistent Error Handling**
```javascript
// api.jsx handles all errors consistently
if (response.status === 401) {
  await storage.clearAll(); // Auto-logout
  throw new Error('Session expired');
}
```

### 5. **Data Transformation**
```javascript
// Frontend camelCase → Backend snake_case
firstName → first_name
lastName → last_name
```

---

## Error Handling Improvements

### Recent Changes
We've improved error handling in the upload/analysis flow:

**Frontend Changes** (`upload-report.jsx`):
- Better error messages for different failure types
- Retry button for failed analyses
- Clearer user feedback

**Backend Changes** (`LabReportController.php`):
- Catch-specific exception types (GuzzleClientException)
- Better logging with stack traces
- Return helpful error messages to frontend

**Error Scenarios Handled**:
1. OpenAI API key invalid → Clear message
2. File upload fails → Network error message
3. Analysis timeout → Retry option
4. Authentication error → Auto-logout

---

## Testing the Services

### Test Authentication
```javascript
import authService from './services/authService';

// Test login
const result = await authService.login('user@example.com', 'password');
console.log(result); // { status: 'success', data: {...} }
```

### Test Upload
```javascript
import labReportService from './services/labReportService';

// Upload test file
const result = await labReportService.uploadReport(
  '/path/to/file.jpg',
  'image/jpeg'
);
console.log(result.data.id); // Report ID
```

---

## API Endpoints Reference

### Authentication
- `POST /api/register` - Register new user
- `POST /api/login` - User login
- `POST /api/logout` - User logout

### Lab Reports
- `POST /api/lab-reports/upload` - Upload file
- `POST /api/lab-reports/{id}/analyze` - Trigger analysis
- `GET /api/lab-reports` - List reports
- `GET /api/lab-reports/{id}` - Get specific report
- `DELETE /api/lab-reports/{id}` - Delete report

### Medications
- `GET /api/medications` - List medications
- `POST /api/medications` - Create medication
- `PUT /api/medications/{id}` - Update medication
- `DELETE /api/medications/{id}` - Delete medication

---

## Common Naming in Industry

This pattern is called by different names across the industry:

| Name | Usage | Examples |
|------|-------|----------|
| **services/** | Angular, Vue, React | This project ✅ |
| **api/** | Next.js, Modern React | Meta, Vercel |
| **lib/api/** | Next.js | Popular in TypeScript |
| **repositories/** | Laravel-influenced | Enterprise apps |
| **adapters/** | Clean Architecture | Advanced projects |

Your current naming is **industry-standard** and follows best practices! 🎉

---

## Summary

The services folder is:
- **Bridge** between frontend and backend
- **Translator** for data formats
- **Coordinator** for authentication
- **Error handler** for failures
- **Reusable** across all screens

Think of it as a **trusted messenger** that:
1. ✅ Knows where to go (API endpoints)
2. ✅ Speaks both languages (camelCase ↔ snake_case)
3. ✅ Carries credentials (auth tokens)
4. ✅ Handles problems (errors, retries)
5. ✅ Reports back to you (response data)

This architecture makes your code cleaner, more maintainable, and easier to test! 🚀

