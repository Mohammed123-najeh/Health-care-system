<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\LabReportController;
use App\Http\Controllers\MedicationController;
use App\Http\Controllers\HospitalController;
use App\Http\Controllers\MedicalChatController;
use App\Http\Controllers\AiDoctorController;
use App\Http\Controllers\SocialController;
use App\Http\Controllers\ConversationShareController;
use App\Http\Controllers\DoctorVisitController;
use App\Http\Controllers\AdminController;
use App\Http\Controllers\AdminAnalyticsController;
use App\Http\Controllers\DoctorController;
use App\Http\Controllers\DoctorConnectionController;
use App\Http\Controllers\DoctorMessageController;
use App\Http\Controllers\DoctorPatientDataController;
use App\Http\Controllers\PrescriptionController;
use App\Http\Controllers\AppointmentController;
use App\Http\Controllers\NotificationController;

// Public routes (no authentication required)
Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login']);
Route::post('/google-auth', [AuthController::class, 'googleAuth']);
Route::post('/send-otp', [AuthController::class, 'sendOtp']);
Route::post('/verify-otp', [AuthController::class, 'verifyOtp']);
Route::post('/forgot-password', [AuthController::class, 'sendPasswordResetOtp']);
Route::post('/reset-password', [AuthController::class, 'resetPassword']);

// Public doctor routes
Route::get('/doctors/search', [DoctorController::class, 'search']);
Route::get('/doctors/{id}/profile', [DoctorController::class, 'getPublicProfile']);
Route::post('/doctors/register', [DoctorController::class, 'register']); // Public registration

// Protected routes (authentication required)
Route::middleware('auth:sanctum')->group(function () {

    Route::get('/broadcasting/config', function (Request $request) {
        $host = $request->header('X-Forwarded-Host') ?: $request->getHost();
        return response()->json([
            'status' => 'success',
            'data' => [
                'key' => env('REVERB_APP_KEY'),
                'host' => env('REVERB_CLIENT_HOST', $host),
                'port' => (int) env('REVERB_PORT', 8080),
                'scheme' => env('REVERB_SCHEME', 'http'),
                'useTLS' => env('REVERB_SCHEME', 'http') === 'https',
            ],
        ]);
    });

    Route::post('/logout', [AuthController::class, 'logout']);
    Route::post('/change-password', [AuthController::class, 'changePassword']);
    
    
    Route::post('/user-profile', [ProfileController::class, 'createProfile']);
    Route::get('/user-profile', [ProfileController::class, 'getProfile']);
    
   
    Route::get('/user', function (Request $request) {
        $user = $request->user();
        $user->load('profile');
        return $user;
    });
    
    Route::post('/user/update-profile-picture', [AuthController::class, 'updateProfilePicture']);

    // Lab Reports routes
    Route::prefix('lab-reports')->group(function () {
        Route::post('/upload', [LabReportController::class, 'upload']);
        Route::post('/{id}/analyze', [LabReportController::class, 'analyze']);
        Route::post('/{id}/chat', [LabReportController::class, 'chat']);
        Route::post('/overall-health-analysis', [LabReportController::class, 'overallHealthAnalysis']);
        Route::get('/', [LabReportController::class, 'getUserReports']);
        Route::get('/stats', [LabReportController::class, 'getStats']);
        Route::get('/{id}', [LabReportController::class, 'getReport']);
        Route::get('/{id}/signed-url', [LabReportController::class, 'getSignedUrl']);
        Route::delete('/{id}', [LabReportController::class, 'delete']);
    });

    // Medications routes
    Route::prefix('medications')->group(function () {
        Route::get('/upcoming', [MedicationController::class, 'upcoming']);
        Route::get('/', [MedicationController::class, 'index']);
        Route::post('/', [MedicationController::class, 'store']);
        Route::post('/upload-prescription', [MedicationController::class, 'uploadPrescription']);
        Route::post('/chat', [MedicationController::class, 'chat']);
        Route::get('/analysis-history', [MedicationController::class, 'history']);
        Route::get('/prescription/{id}/signed-url', [MedicationController::class, 'getPrescriptionSignedUrl']);
        Route::get('/{id}', [MedicationController::class, 'show']);
        Route::put('/{id}', [MedicationController::class, 'update']);
        Route::delete('/{id}', [MedicationController::class, 'destroy']);
        Route::get('/{id}/schedule', [MedicationController::class, 'schedule']);
        Route::post('/{id}/mark-taken', [MedicationController::class, 'markTaken']);
    });

    // Hospital routes
    Route::post('/hospital/send-health-profile', [HospitalController::class, 'sendHealthProfile']);

    // Medical Chat routes (AI Doctor - Ollama)
    Route::prefix('medical-chat')->group(function () {
        Route::post('/start', [AiDoctorController::class, 'startSession']);
        Route::post('/chat', [AiDoctorController::class, 'chat']);
        Route::post('/generate-report', [AiDoctorController::class, 'generateReport']);
        Route::get('/reports', [AiDoctorController::class, 'getReports']);
        Route::get('/reports/{id}', [AiDoctorController::class, 'getReport']);
        Route::delete('/reports/{id}', [AiDoctorController::class, 'deleteReport']);
        
        // Conversation Sessions Management
        Route::post('/sessions', [AiDoctorController::class, 'saveSession']);
        Route::get('/sessions', [AiDoctorController::class, 'getSessions']);
        Route::get('/sessions/{sessionId}', [AiDoctorController::class, 'getSession']);
        Route::delete('/sessions/{sessionId}', [AiDoctorController::class, 'deleteSession']);
        Route::post('/sessions/{sessionId}/archive', [AiDoctorController::class, 'toggleArchiveSession']);
        
        // Share conversation
        Route::post('/sessions/{sessionId}/share', [ConversationShareController::class, 'shareConversation']);
    });

    // Social Features Routes
    Route::prefix('social')->group(function () {
        // User search
        Route::get('/search', [SocialController::class, 'searchByPhone']);
        Route::get('/shareable-users', [ConversationShareController::class, 'getShareableUsers']);
        
        // User profile
        Route::get('/profile/{userId?}', [SocialController::class, 'getUserProfile']);
        
        // Follow/Unfollow
        Route::post('/follow/{userId}', [SocialController::class, 'followUser']);
        Route::delete('/unfollow/{userId}', [SocialController::class, 'unfollowUser']);
        
        // Followers/Following
        Route::get('/followers/{userId?}', [SocialController::class, 'getFollowers']);
        Route::get('/following/{userId?}', [SocialController::class, 'getFollowing']);
        
        // Messaging
        Route::post('/messages', [SocialController::class, 'sendMessage']);
        Route::get('/conversations', [SocialController::class, 'getConversations']);
        Route::get('/conversation/{userId}', [SocialController::class, 'getConversation']);
    });

    // Doctor Visits routes
    Route::prefix('doctor-visits')->group(function () {
        Route::post('/upload-audio', [DoctorVisitController::class, 'uploadAudio']);
        Route::get('/', [DoctorVisitController::class, 'index']);
        Route::get('/{id}', [DoctorVisitController::class, 'show']);
        Route::post('/{id}/transcribe', [DoctorVisitController::class, 'transcribeAudio']);
        Route::post('/{id}/analyze', [DoctorVisitController::class, 'analyzeTranscript']);
        Route::post('/{id}/save-for-later', [DoctorVisitController::class, 'saveForLater']);
        Route::delete('/{id}', [DoctorVisitController::class, 'destroy']);
    });

    // Doctor Profile routes (registration is public, above)
    Route::prefix('doctors')->group(function () {
        Route::post('/complete-profile', [DoctorController::class, 'completeProfile']);
        Route::get('/profile', [DoctorController::class, 'getProfile']);
        Route::put('/profile', [DoctorController::class, 'updateProfile']);
    });

    // Doctor-Patient Connection routes
    Route::prefix('doctor-connections')->group(function () {
        Route::post('/request', [DoctorConnectionController::class, 'sendRequest']);
        Route::get('/pending', [DoctorConnectionController::class, 'getPendingRequests']);
        Route::post('/{id}/accept', [DoctorConnectionController::class, 'acceptRequest']);
        Route::post('/{id}/decline', [DoctorConnectionController::class, 'declineRequest']);
        Route::get('/patients', [DoctorConnectionController::class, 'getConnectedPatients']);
        Route::get('/doctors', [DoctorConnectionController::class, 'getConnectedDoctors']);
        Route::delete('/{id}', [DoctorConnectionController::class, 'revokeConnection']);
        Route::put('/{id}/permissions', [DoctorConnectionController::class, 'updatePermissions']);
        Route::get('/search-patients', [DoctorConnectionController::class, 'searchPatients']);
        Route::get('/search-doctors', [DoctorConnectionController::class, 'searchDoctors']);
    });

    // Doctor Messaging routes
    Route::prefix('doctor-messages')->group(function () {
        Route::post('/send', [DoctorMessageController::class, 'sendMessage']);
        Route::get('/conversation/{userId}', [DoctorMessageController::class, 'getConversation']);
        Route::get('/conversations', [DoctorMessageController::class, 'getConversations']);
        Route::post('/typing', [DoctorMessageController::class, 'setTyping']);
        Route::get('/typing/{userId}', [DoctorMessageController::class, 'getTyping']);
        Route::post('/{id}/read', [DoctorMessageController::class, 'markAsRead']);
        Route::post('/conversation/{userId}/read-all', [DoctorMessageController::class, 'markConversationAsRead']);
        Route::post('/upload-attachment', [DoctorMessageController::class, 'uploadAttachment']);
        Route::delete('/{id}', [DoctorMessageController::class, 'deleteMessage']);
    });

    // Doctor Patient Data Access routes (protected by connection middleware)
    Route::prefix('doctors/patients/{patientId}')->middleware(['doctor.patient.connection'])->group(function () {
        Route::get('/profile', [DoctorPatientDataController::class, 'getPatientProfile']);
        Route::get('/lab-reports', [DoctorPatientDataController::class, 'getPatientLabReports']);
        Route::get('/lab-reports/{reportId}', [DoctorPatientDataController::class, 'getPatientLabReport']);
        Route::post('/lab-reports/{reportId}/notes', [DoctorPatientDataController::class, 'addReportNote']);
        Route::get('/medications', [DoctorPatientDataController::class, 'getPatientMedications']);
        Route::get('/visits', [DoctorPatientDataController::class, 'getPatientDoctorVisits']);
        Route::get('/conversations', [DoctorPatientDataController::class, 'getPatientConversations']);
        Route::get('/summary', [DoctorPatientDataController::class, 'getPatientSummary']);
    });

    // Prescription routes
    Route::prefix('prescriptions')->group(function () {
        Route::post('/', [PrescriptionController::class, 'store']);
        Route::get('/', [PrescriptionController::class, 'index']);
        Route::get('/{id}', [PrescriptionController::class, 'show']);
        Route::put('/{id}', [PrescriptionController::class, 'update']);
        Route::delete('/{id}', [PrescriptionController::class, 'destroy']);
        Route::get('/patient/{patientId}', [PrescriptionController::class, 'getPatientPrescriptions']);
        Route::post('/{id}/refill', [PrescriptionController::class, 'refill']);
    });

    // Appointment routes
    Route::prefix('appointments')->group(function () {
        Route::post('/', [AppointmentController::class, 'store']);
        Route::get('/', [AppointmentController::class, 'index']);
        Route::get('/upcoming', [AppointmentController::class, 'getUpcoming']);
        Route::post('/{id}/confirm', [AppointmentController::class, 'confirm']);
        Route::post('/{id}/cancel', [AppointmentController::class, 'cancel']);
        Route::post('/{id}/complete', [AppointmentController::class, 'complete']);
        Route::get('/doctors/{doctorId}/availability', [AppointmentController::class, 'getDoctorAvailability']);
        // IMPORTANT: keep static paths BEFORE "/{id}" to avoid routing "availability" as an ID
        Route::put('/availability', [AppointmentController::class, 'setAvailability']);
        Route::get('/{id}', [AppointmentController::class, 'show']);
        Route::put('/{id}', [AppointmentController::class, 'update']);
    });

    // Notification routes
    Route::prefix('notifications')->group(function () {
        Route::get('/', [NotificationController::class, 'index']);
        Route::get('/unread-count', [NotificationController::class, 'getUnreadCount']);
        Route::post('/{id}/read', [NotificationController::class, 'markAsRead']);
        Route::post('/read-all', [NotificationController::class, 'markAllAsRead']);
        Route::delete('/{id}', [NotificationController::class, 'destroy']);
    });

    // Admin routes (protected by auth:sanctum AND admin middleware)
    Route::prefix('admin')->middleware(['admin'])->group(function () {
        // User Management
        Route::get('/users', [AdminController::class, 'index']);
        Route::get('/users/{id}', [AdminController::class, 'show']);
        Route::post('/users/{id}/suspend', [AdminController::class, 'suspend']);
        Route::post('/users/{id}/activate', [AdminController::class, 'activate']);
        Route::put('/users/{id}/role', [AdminController::class, 'updateRole']);
        Route::delete('/users/{id}', [AdminController::class, 'destroy']);

        // Analytics
        Route::prefix('analytics')->group(function () {
            Route::get('/dashboard', [AdminAnalyticsController::class, 'dashboard']);
            Route::get('/user-growth', [AdminAnalyticsController::class, 'userGrowth']);
            Route::get('/feature-usage', [AdminAnalyticsController::class, 'featureUsage']);
            Route::get('/health-trends', [AdminAnalyticsController::class, 'healthTrends']);
            Route::get('/system-metrics', [AdminAnalyticsController::class, 'systemMetrics']);
            Route::get('/ai-usage', [AdminAnalyticsController::class, 'aiUsage']);
        });
    });
});
