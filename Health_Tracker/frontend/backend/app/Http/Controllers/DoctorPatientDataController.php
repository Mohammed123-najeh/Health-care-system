<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Models\LabReport;
use App\Models\Medication;
use App\Models\DoctorVisit;
use App\Models\ConversationSession;
use App\Models\ConversationReport;
use App\Models\DoctorPatientRelationship;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Carbon\Carbon;

class DoctorPatientDataController extends Controller
{
    /**
     * Check if doctor has active connection with patient and permissions
     */
    private function checkConnectionAndPermissions($doctor, $patientId, $requiredPermission = 'full_access')
    {
        $relationship = DoctorPatientRelationship::where('doctor_id', $doctor->id)
            ->where('patient_id', $patientId)
            ->where('status', 'active')
            ->first();

        if (!$relationship) {
            return [
                'allowed' => false,
                'message' => 'No active connection with this patient'
            ];
        }

        if (!$relationship->canAccess($requiredPermission)) {
            return [
                'allowed' => false,
                'message' => 'Insufficient permissions to access this data'
            ];
        }

        return [
            'allowed' => true,
            'relationship' => $relationship
        ];
    }

    /**
     * Get patient health profile
     */
    public function getPatientProfile(Request $request, $patientId)
    {
        try {
            $doctor = $request->user();

            if (!$doctor->isDoctor()) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Only doctors can access patient data'
                ], 403);
            }

            $check = $this->checkConnectionAndPermissions($doctor, $patientId);
            if (!$check['allowed']) {
                return response()->json([
                    'status' => 'error',
                    'message' => $check['message']
                ], 403);
            }

            $patient = User::with('profile')
                ->findOrFail($patientId);

            return response()->json([
                'status' => 'success',
                'data' => [
                    'patient' => [
                        'id' => $patient->id,
                        'first_name' => $patient->first_name,
                        'last_name' => $patient->last_name,
                        'email' => $patient->email,
                        'phone_number' => $patient->phone_number,
                        'profile_picture' => $patient->profile_picture,
                    ],
                    'profile' => $patient->profile ? [
                        'gender' => $patient->profile->gender,
                        'date_of_birth' => $patient->profile->date_of_birth,
                        'age' => $patient->profile->age,
                        'blood_type' => $patient->profile->blood_type,
                        'height' => $patient->profile->height,
                        'weight' => $patient->profile->weight,
                        'allergies' => $patient->profile->allergies,
                        'medical_conditions' => $patient->profile->medical_conditions,
                        'family_history' => $patient->profile->family_history,
                        'emergency_contacts' => $patient->profile->emergency_contacts,
                    ] : null
                ]
            ], 200);

        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Patient not found'
            ], 404);
        } catch (\Exception $e) {
            Log::error('Failed to get patient profile: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to get patient profile: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get patient lab reports
     */
    public function getPatientLabReports(Request $request, $patientId)
    {
        try {
            $doctor = $request->user();

            if (!$doctor->isDoctor()) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Only doctors can access patient data'
                ], 403);
            }

            $check = $this->checkConnectionAndPermissions($doctor, $patientId);
            if (!$check['allowed']) {
                return response()->json([
                    'status' => 'error',
                    'message' => $check['message']
                ], 403);
            }

            $query = LabReport::where('user_id', $patientId);

            // Filters
            if ($request->has('status')) {
                $query->where('status', $request->input('status'));
            }

            if ($request->has('date_from')) {
                $query->where('created_at', '>=', $request->input('date_from'));
            }

            if ($request->has('date_to')) {
                $query->where('created_at', '<=', $request->input('date_to'));
            }

            // Sort
            $sort = $request->input('sort', 'created_at');
            $direction = $request->input('direction', 'desc');
            $query->orderBy($sort, $direction);

            $reports = $query->paginate($request->input('per_page', 15));

            return response()->json([
                'status' => 'success',
                'data' => [
                    'reports' => $reports->items(),
                    'pagination' => [
                        'current_page' => $reports->currentPage(),
                        'last_page' => $reports->lastPage(),
                        'per_page' => $reports->perPage(),
                        'total' => $reports->total(),
                    ]
                ]
            ], 200);

        } catch (\Exception $e) {
            Log::error('Failed to get patient lab reports: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to get patient lab reports: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get specific patient lab report
     */
    public function getPatientLabReport(Request $request, $patientId, $reportId)
    {
        try {
            $doctor = $request->user();

            if (!$doctor->isDoctor()) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Only doctors can access patient data'
                ], 403);
            }

            $check = $this->checkConnectionAndPermissions($doctor, $patientId);
            if (!$check['allowed']) {
                return response()->json([
                    'status' => 'error',
                    'message' => $check['message']
                ], 403);
            }

            $report = LabReport::where('id', $reportId)
                ->where('user_id', $patientId)
                ->firstOrFail();

            // Generate signed URL for file access
            $signedUrl = null;
            if ($report->original_file_url) {
                try {
                    $path = str_replace(config('filesystems.disks.s3.url') . '/', '', $report->original_file_url);
                    $signedUrl = Storage::disk('s3')->temporaryUrl($path, now()->addMinutes(60));
                } catch (\Exception $e) {
                    Log::warning('Failed to generate signed URL: ' . $e->getMessage());
                }
            }

            return response()->json([
                'status' => 'success',
                'data' => [
                    'report' => $report,
                    'signed_url' => $signedUrl,
                    'doctor_notes' => $report->doctor_notes ?? []
                ]
            ], 200);

        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Lab report not found'
            ], 404);
        } catch (\Exception $e) {
            Log::error('Failed to get patient lab report: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to get patient lab report: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Add doctor note to lab report
     */
    public function addReportNote(Request $request, $patientId, $reportId)
    {
        try {
            $request->validate([
                'note' => 'required|string|max:1000',
            ]);

            $doctor = $request->user();

            if (!$doctor->isDoctor()) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Only doctors can add notes'
                ], 403);
            }

            $check = $this->checkConnectionAndPermissions($doctor, $patientId);
            if (!$check['allowed']) {
                return response()->json([
                    'status' => 'error',
                    'message' => $check['message']
                ], 403);
            }

            $report = LabReport::where('id', $reportId)
                ->where('user_id', $patientId)
                ->firstOrFail();

            $report->addDoctorNote($doctor->id, $request->input('note'));

            return response()->json([
                'status' => 'success',
                'message' => 'Note added successfully',
                'data' => [
                    'doctor_notes' => $report->fresh()->doctor_notes
                ]
            ], 200);

        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validation failed',
                'errors' => $e->errors()
            ], 422);
        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Lab report not found'
            ], 404);
        } catch (\Exception $e) {
            Log::error('Failed to add report note: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to add note: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get patient medications
     */
    public function getPatientMedications(Request $request, $patientId)
    {
        try {
            $doctor = $request->user();

            if (!$doctor->isDoctor()) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Only doctors can access patient data'
                ], 403);
            }

            $check = $this->checkConnectionAndPermissions($doctor, $patientId);
            if (!$check['allowed']) {
                return response()->json([
                    'status' => 'error',
                    'message' => $check['message']
                ], 403);
            }

            $query = Medication::where('user_id', $patientId);

            if ($request->has('active_only') && $request->boolean('active_only')) {
                $query->where('active', true);
            }

            $medications = $query->with('logs')
                ->orderBy('created_at', 'desc')
                ->get();

            // Add adherence data
            $medications->each(function ($medication) {
                $today = Carbon::today();
                $medication->pending_today = $medication->logs()
                    ->where('scheduled_date', $today)
                    ->where('status', 'pending')
                    ->count();
                $medication->taken_today = $medication->logs()
                    ->where('scheduled_date', $today)
                    ->where('status', 'taken')
                    ->count();
                $medication->missed_today = $medication->logs()
                    ->where('scheduled_date', $today)
                    ->where('status', 'missed')
                    ->count();
            });

            return response()->json([
                'status' => 'success',
                'data' => $medications
            ], 200);

        } catch (\Exception $e) {
            Log::error('Failed to get patient medications: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to get patient medications: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get patient doctor visits
     */
    public function getPatientDoctorVisits(Request $request, $patientId)
    {
        try {
            $doctor = $request->user();

            if (!$doctor->isDoctor()) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Only doctors can access patient data'
                ], 403);
            }

            $check = $this->checkConnectionAndPermissions($doctor, $patientId);
            if (!$check['allowed']) {
                return response()->json([
                    'status' => 'error',
                    'message' => $check['message']
                ], 403);
            }

            $visits = DoctorVisit::where('user_id', $patientId)
                ->orderBy('visit_date', 'desc')
                ->orderBy('created_at', 'desc')
                ->get();

            return response()->json([
                'status' => 'success',
                'data' => $visits
            ], 200);

        } catch (\Exception $e) {
            Log::error('Failed to get patient doctor visits: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to get patient doctor visits: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get patient AI conversations
     */
    public function getPatientConversations(Request $request, $patientId)
    {
        try {
            $doctor = $request->user();

            if (!$doctor->isDoctor()) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Only doctors can access patient data'
                ], 403);
            }

            $check = $this->checkConnectionAndPermissions($doctor, $patientId);
            if (!$check['allowed']) {
                return response()->json([
                    'status' => 'error',
                    'message' => $check['message']
                ], 403);
            }

            $sessions = ConversationSession::where('user_id', $patientId)
                ->orderBy('last_message_at', 'desc')
                ->get();

            $reports = ConversationReport::where('user_id', $patientId)
                ->orderBy('created_at', 'desc')
                ->get();

            return response()->json([
                'status' => 'success',
                'data' => [
                    'sessions' => $sessions,
                    'reports' => $reports
                ]
            ], 200);

        } catch (\Exception $e) {
            Log::error('Failed to get patient conversations: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to get patient conversations: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get comprehensive patient summary
     */
    public function getPatientSummary(Request $request, $patientId)
    {
        try {
            $doctor = $request->user();

            if (!$doctor->isDoctor()) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Only doctors can access patient data'
                ], 403);
            }

            $check = $this->checkConnectionAndPermissions($doctor, $patientId);
            if (!$check['allowed']) {
                return response()->json([
                    'status' => 'error',
                    'message' => $check['message']
                ], 403);
            }

            $patient = User::with('profile')->findOrFail($patientId);

            // Recent lab reports (last 3)
            $recentReports = LabReport::where('user_id', $patientId)
                ->where('status', 'completed')
                ->orderBy('created_at', 'desc')
                ->limit(3)
                ->get();

            // Current medications
            $currentMedications = Medication::where('user_id', $patientId)
                ->where('active', true)
                ->get();

            // Recent visits (last 3)
            $recentVisits = DoctorVisit::where('user_id', $patientId)
                ->orderBy('visit_date', 'desc')
                ->limit(3)
                ->get();

            // Recent AI conversations (last 3)
            $recentSessions = ConversationSession::where('user_id', $patientId)
                ->orderBy('last_message_at', 'desc')
                ->limit(3)
                ->get();

            // Key health metrics
            $totalReports = LabReport::where('user_id', $patientId)->count();
            $totalMedications = Medication::where('user_id', $patientId)->count();
            $totalVisits = DoctorVisit::where('user_id', $patientId)->count();

            return response()->json([
                'status' => 'success',
                'data' => [
                    'patient' => [
                        'id' => $patient->id,
                        'name' => $patient->first_name . ' ' . $patient->last_name,
                        'age' => $patient->profile->age ?? null,
                        'gender' => $patient->profile->gender ?? null,
                        'blood_type' => $patient->profile->blood_type ?? null,
                    ],
                    'recent_lab_reports' => $recentReports,
                    'current_medications' => $currentMedications,
                    'recent_visits' => $recentVisits,
                    'recent_conversations' => $recentSessions,
                    'health_metrics' => [
                        'total_reports' => $totalReports,
                        'total_medications' => $totalMedications,
                        'total_visits' => $totalVisits,
                    ]
                ]
            ], 200);

        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Patient not found'
            ], 404);
        } catch (\Exception $e) {
            Log::error('Failed to get patient summary: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to get patient summary: ' . $e->getMessage()
            ], 500);
        }
    }
}
