<!-- 6a1764b5-d5a8-4f3e-add2-3886c9be3434 34be46b7-ae03-45c1-852b-530ee3440043 -->
# Medical Report Analysis Feature Implementation Plan

## Overview

Build a complete medical report analysis system where users can upload lab reports (images/files), store them in AWS S3, analyze them with ChatGPT API, and view simplified results with recommendations in a sidebar navigation.

## Key Components

### 1. Backend Setup (Laravel)

#### Database Migration (lab_reports table)

File: `Health_Tracker/frontend/backend/database/migrations/2025_10_11_194845_create_lab_report.php`

- Add columns: `original_file_url`, `file_type`, `file_size`, `analysis_result` (JSON), `simplified_summary` (text), `recommendations` (JSON), `status` (pending/analyzing/completed/failed), `analyzed_at` (timestamp)

#### Environment Configuration

File: `Health_Tracker/frontend/backend/.env`

- Add AWS credentials: `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_DEFAULT_REGION`, `AWS_BUCKET`
- Add OpenAI API key: `OPENAI_API_KEY`

#### Install Required Packages

```bash
composer require league/flysystem-aws-s3-v3
composer require guzzlehttp/guzzle
```

#### LabReport Model

File: `Health_Tracker/frontend/backend/app/Models/LabReport.php`

- Create with relationships to User
- Cast `analysis_result` and `recommendations` as JSON
- Add fillable fields and scopes for user reports

#### LabReportController

File: `Health_Tracker/frontend/backend/app/Http/Controllers/LabReportController.php`

- `upload()`: Handle file upload to AWS S3, create database record
- `analyze()`: Send report to OpenAI API for analysis
- `getUserReports()`: Get all reports for authenticated user
- `getReport($id)`: Get single report details
- `delete($id)`: Delete report from S3 and database

#### OpenAI Service

File: `Health_Tracker/frontend/backend/app/Services/OpenAIService.php`

- `analyzeLabReport()`: Send image/text to GPT-4 Vision API
- Parse response into simplified summary and recommendations

#### AWS S3 Configuration

File: `Health_Tracker/frontend/backend/config/filesystems.php`

- Configure S3 disk with credentials from .env

#### API Routes

File: `Health_Tracker/frontend/backend/routes/api.php`

```php
Route::middleware('auth:sanctum')->group(function () {
    Route::post('/lab-reports/upload', [LabReportController::class, 'upload']);
    Route::post('/lab-reports/{id}/analyze', [LabReportController::class, 'analyze']);
    Route::get('/lab-reports', [LabReportController::class, 'getUserReports']);
    Route::get('/lab-reports/{id}', [LabReportController::class, 'getReport']);
    Route::delete('/lab-reports/{id}', [LabReportController::class, 'delete']);
});
```

### 2. Frontend Setup (React Native/Expo)

#### Install Required Packages

```bash
npm install expo-image-picker expo-document-picker
```

#### Lab Report Service

File: `Health_Tracker/frontend/app/services/labReportService.jsx`

- `uploadReport(fileUri, fileType)`: Upload file to backend
- `analyzeReport(reportId)`: Trigger analysis
- `getUserReports()`: Fetch all reports
- `getReportDetails(reportId)`: Fetch single report
- `deleteReport(reportId)`: Delete report

#### Update API Service for File Uploads

File: `Health_Tracker/frontend/app/services/api.jsx`

- Add `uploadFile()` method with FormData support

#### Home Screen with Sidebar

File: `Health_Tracker/frontend/app/(tabs)/home.jsx`

- Add state for sidebar visibility
- Add hamburger menu button in header
- Create animated sidebar component with navigation items:
  - Dashboard (current view)
  - Lab Reports (new section)
  - Profile Settings
- Add "Reports" section with icon and badge showing report count

#### Lab Reports List Screen

File: `Health_Tracker/frontend/app/(tabs)/reports.jsx`

- Display list of uploaded reports with status badges
- Show upload date, file type, analysis status
- Floating action button to upload new report
- Pull-to-refresh functionality

#### Upload Report Screen

File: `Health_Tracker/frontend/app/(tabs)/upload-report.jsx`

- Two options: "Take Photo" and "Upload File"
- Camera integration with expo-image-picker
- Document picker for file uploads
- Upload progress indicator
- Automatic navigation to analysis after upload

#### Report Detail Screen

File: `Health_Tracker/frontend/app/(tabs)/report-detail.jsx`

- Display original report (image preview)
- Show simplified summary in beautiful card
- Display recommendations as interactive cards with icons
- Health metrics visualization (if extracted from report)
- Share and delete options

#### Components

**Sidebar Component**

File: `Health_Tracker/frontend/app/components/Sidebar.jsx`

- Animated slide-in sidebar
- Navigation items with icons
- User profile section at top
- Logout button at bottom

**Report Card Component**

File: `Health_Tracker/frontend/app/components/ReportCard.jsx`

- Reusable card for report list
- Status badge (Analyzing, Completed, Failed)
- Date and file type display

**Summary Card Component**

File: `Health_Tracker/frontend/app/components/SummaryCard.jsx`

- Beautiful gradient background
- Large text for readability
- Icon indicators for key findings

**Recommendation Card Component**

File: `Health_Tracker/frontend/app/components/RecommendationCard.jsx`

- Color-coded by urgency (green/yellow/red)
- Icon for each recommendation type
- Action buttons

### 3. UI Design Guidelines

#### Color Scheme

- Primary: #3b82f6 (blue)
- Success: #10b981 (green)
- Warning: #f59e0b (amber)
- Danger: #ef4444 (red)
- Background: Gradients similar to existing home screen

#### Typography

- Headers: Bold, large (text-2xl, text-xl)
- Body: Regular, readable (text-base, text-sm)
- Use existing font styles for consistency

#### Components Style

- Rounded corners (rounded-2xl, rounded-3xl)
- Soft shadows for depth
- White cards on gradient backgrounds
- Material Icons for consistency

### 4. Implementation Flow

1. User logs in and navigates to home screen
2. Opens sidebar and selects "Lab Reports"
3. Presses FAB to upload new report
4. Chooses camera or file picker
5. File uploads to AWS S3 (progress shown)
6. Backend creates database record with S3 URL
7. User sees "Analyzing..." status
8. Backend sends file to OpenAI API
9. OpenAI returns simplified analysis
10. Backend saves analysis and recommendations
11. User sees notification "Analysis Complete"
12. User views detailed report with summary and recommendations

### 5. OpenAI Prompt Strategy

For GPT-4 Vision API analysis:

```
You are a medical assistant helping patients understand their lab reports. Analyze this medical report and provide:
1. A simple, easy-to-understand summary (2-3 sentences)
2. Key findings with normal/abnormal indicators
3. 3-5 actionable recommendations based on the results

Format response as JSON:
{
  "summary": "...",
  "findings": [{"name": "...", "value": "...", "status": "normal|high|low"}],
  "recommendations": [{"title": "...", "description": "...", "priority": "low|medium|high"}]
}
```

## Dependencies

### Backend

- Laravel Sanctum (already installed)
- AWS SDK for PHP (`league/flysystem-aws-s3-v3`)
- Guzzle HTTP (`guzzlehttp/guzzle`)

### Frontend

- expo-image-picker
- expo-document-picker
- React Navigation (expo-router already installed)

## Security Considerations

- All routes protected with Sanctum authentication
- File type validation (jpg, png, pdf only)
- File size limit (10MB max)
- S3 bucket private with signed URLs
- User can only access their own reports

## Testing Requirements

- Test file upload with images and PDFs
- Test OpenAI API error handling
- Test report list pagination
- Test delete functionality
- Test unauthorized access prevention

### To-dos

- [ ] Complete lab_reports migration with all required columns
- [ ] Add AWS and OpenAI credentials to .env file
- [ ] Install AWS SDK and configure S3 in filesystems.php
- [ ] Create LabReport model with relationships and JSON casting
- [ ] Create OpenAIService for GPT-4 Vision API integration
- [ ] Create LabReportController with upload, analyze, list, detail, delete methods
- [ ] Add API routes for lab reports endpoints
- [ ] Install expo-image-picker and expo-document-picker
- [ ] Update api.jsx with file upload support (FormData)
- [ ] Create labReportService.jsx for all report operations
- [ ] Create Sidebar component with navigation and animation
- [ ] Update home.jsx to include sidebar with hamburger menu
- [ ] Create reports.jsx screen to display user's reports list
- [ ] Create upload-report.jsx with camera and file picker
- [ ] Create report-detail.jsx with summary and recommendations display
- [ ] Create ReportCard, SummaryCard, and RecommendationCard components
- [ ] Run php artisan migrate to create lab_reports table
- [ ] Test file upload flow from mobile to S3
- [ ] Test OpenAI analysis with sample lab report
- [ ] Test complete UI flow from upload to viewing recommendations