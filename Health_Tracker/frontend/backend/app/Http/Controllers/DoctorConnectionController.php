<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Models\DoctorPatientRelationship;
use App\Models\Notification;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Validator;

class DoctorConnectionController extends Controller
{
    /**
     * Send connection request
     */
    public function sendRequest(Request $request)
    {
        try {
            $request->validate([
                'target_user_id' => 'required|exists:users,id',
                'requested_by' => 'required|in:doctor,patient',
                'connection_notes' => 'nullable|string|max:500',
                'permissions' => 'nullable|in:full_access,limited_access,emergency_only',
            ]);

            $currentUser = $request->user();
            $targetUserId = $request->input('target_user_id');
            $targetUser = User::findOrFail($targetUserId);

            // Check if user is doctor or patient
            if ($request->input('requested_by') === 'doctor' && !$currentUser->isDoctor()) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Only doctors can send requests as doctor'
                ], 403);
            }

            // Allow patients: role is 'user', 'patient', null, or empty (default to patient)
            // Only block if role is explicitly 'doctor'
            if ($request->input('requested_by') === 'patient' && $currentUser->role === 'doctor') {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Only patients can send requests as patient'
                ], 403);
            }

            // Check target is opposite role
            // Allow patients whose role is null/empty/'patient'/'user' (default patient).
            // Only block if target is explicitly a doctor.
            if ($request->input('requested_by') === 'doctor' && $targetUser->role === 'doctor') {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Can only connect with patients'
                ], 400);
            }

            if ($request->input('requested_by') === 'patient' && !$targetUser->isDoctor()) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Can only connect with doctors'
                ], 400);
            }

            // Determine doctor_id and patient_id
            $doctorId = $request->input('requested_by') === 'doctor' ? $currentUser->id : $targetUserId;
            $patientId = $request->input('requested_by') === 'doctor' ? $targetUserId : $currentUser->id;

            // One relationship per doctor-patient pair (unique constraint).
            // If a relationship exists but is declined/revoked, allow re-request by resetting to pending.
            $existing = DoctorPatientRelationship::where('doctor_id', $doctorId)
                ->where('patient_id', $patientId)
                ->first();

            if ($existing) {
                if (in_array($existing->status, ['pending', 'active'])) {
                    return response()->json([
                        'status' => 'error',
                        'message' => 'Connection request already exists'
                    ], 400);
                }

                // Reset declined/revoked back to pending so user can connect again
                $existing->update([
                    'status' => 'pending',
                    'requested_by' => $request->input('requested_by'),
                    'permissions' => $request->input('permissions', 'full_access'),
                    'connection_notes' => $request->input('connection_notes'),
                    'connected_at' => null,
                    'revoked_at' => null,
                    'revoked_reason' => null,
                ]);

                $relationship = $existing;
            } else {
                $relationship = DoctorPatientRelationship::create([
                    'doctor_id' => $doctorId,
                    'patient_id' => $patientId,
                    'status' => 'pending',
                    'requested_by' => $request->input('requested_by'),
                    'permissions' => $request->input('permissions', 'full_access'),
                    'connection_notes' => $request->input('connection_notes'),
                ]);
            }

            $relationship->load(['doctor:id,first_name,last_name,profile_picture', 'patient:id,first_name,last_name,profile_picture']);

            // Create notification for doctor when patient sends request
            if ($request->input('requested_by') === 'patient') {
                try {
                    $patient = $currentUser;
                    $doctor = $targetUser;
                    
                    Notification::create([
                        'user_id' => $doctorId,
                        'type' => 'connection_request',
                        'title' => 'New Connection Request',
                        'message' => "{$patient->first_name} {$patient->last_name} wants to connect with you" . 
                                    ($request->input('connection_notes') ? ": {$request->input('connection_notes')}" : ''),
                        'data' => [
                            'relationship_id' => $relationship->id,
                            'patient_id' => $patientId,
                            'patient_name' => "{$patient->first_name} {$patient->last_name}",
                            'connection_notes' => $request->input('connection_notes'),
                            'permissions' => $request->input('permissions', 'full_access'),
                        ],
                        'read' => false,
                    ]);
                    
                    Log::info('Notification created for doctor', [
                        'doctor_id' => $doctorId,
                        'patient_id' => $patientId,
                        'relationship_id' => $relationship->id,
                    ]);
                } catch (\Exception $e) {
                    // Log error but don't fail the request
                    Log::error('Failed to create notification for connection request: ' . $e->getMessage());
                }
            }

            return response()->json([
                'status' => 'success',
                'message' => 'Connection request sent successfully',
                'data' => $relationship
            ], 201);

        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validation failed',
                'errors' => $e->errors()
            ], 422);
        } catch (\Exception $e) {
            Log::error('Failed to send connection request: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to send connection request: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get pending requests
     */
    public function getPendingRequests(Request $request)
    {
        try {
            $user = $request->user();

            if ($user->isDoctor()) {
                $requests = DoctorPatientRelationship::where('doctor_id', $user->id)
                    ->where('status', 'pending')
                    ->with('patient:id,first_name,last_name,email,profile_picture,phone_number')
                    ->orderBy('created_at', 'desc')
                    ->paginate(15);
            } else {
                $requests = DoctorPatientRelationship::where('patient_id', $user->id)
                    ->where('status', 'pending')
                    ->with('doctor:id,first_name,last_name,email,profile_picture,phone_number')
                    ->with('doctor.doctorProfile:id,user_id,specialization,clinic_name')
                    ->orderBy('created_at', 'desc')
                    ->paginate(15);
            }

            return response()->json([
                'status' => 'success',
                'data' => [
                    'requests' => $requests->items(),
                    'pagination' => [
                        'current_page' => $requests->currentPage(),
                        'last_page' => $requests->lastPage(),
                        'per_page' => $requests->perPage(),
                        'total' => $requests->total(),
                    ]
                ]
            ], 200);

        } catch (\Exception $e) {
            Log::error('Failed to get pending requests: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to get pending requests: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Accept connection request
     */
    public function acceptRequest(Request $request, $id)
    {
        try {
            $user = $request->user();
            $relationship = DoctorPatientRelationship::findOrFail($id);

            // Check if request is for current user
            if ($relationship->doctor_id !== $user->id && $relationship->patient_id !== $user->id) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Unauthorized'
                ], 403);
            }

            if ($relationship->status !== 'pending') {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Request is not pending'
                ], 400);
            }

            $relationship->update([
                'status' => 'active',
                'connected_at' => now(),
            ]);

            $relationship->load(['doctor:id,first_name,last_name,profile_picture', 'patient:id,first_name,last_name,profile_picture']);

            return response()->json([
                'status' => 'success',
                'message' => 'Connection request accepted',
                'data' => $relationship
            ], 200);

        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Connection request not found'
            ], 404);
        } catch (\Exception $e) {
            Log::error('Failed to accept connection request: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to accept request: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Decline connection request
     */
    public function declineRequest(Request $request, $id)
    {
        try {
            $user = $request->user();
            $relationship = DoctorPatientRelationship::findOrFail($id);

            // Check if request is for current user
            if ($relationship->doctor_id !== $user->id && $relationship->patient_id !== $user->id) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Unauthorized'
                ], 403);
            }

            if ($relationship->status !== 'pending') {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Request is not pending'
                ], 400);
            }

            $relationship->update([
                'status' => 'declined',
            ]);

            return response()->json([
                'status' => 'success',
                'message' => 'Connection request declined'
            ], 200);

        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Connection request not found'
            ], 404);
        } catch (\Exception $e) {
            Log::error('Failed to decline connection request: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to decline request: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get doctor's connected patients
     */
    public function getConnectedPatients(Request $request)
    {
        try {
            $doctor = $request->user();

            if (!$doctor->isDoctor()) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Only doctors can view connected patients'
                ], 403);
            }

            $query = DoctorPatientRelationship::where('doctor_id', $doctor->id)
                ->where('status', 'active')
                ->with('patient:id,first_name,last_name,email,profile_picture,phone_number')
                ->with('patient.profile:id,user_id,date_of_birth,gender');

            // Search filter
            if ($request->has('search')) {
                $search = $request->input('search');
                $query->whereHas('patient', function ($q) use ($search) {
                    $q->where('first_name', 'like', "%{$search}%")
                      ->orWhere('last_name', 'like', "%{$search}%")
                      ->orWhere('email', 'like', "%{$search}%")
                      ->orWhere('phone_number', 'like', "%{$search}%");
                });
            }

            // Sort
            $sort = $request->input('sort', 'connected_at');
            $direction = $request->input('direction', 'desc');
            $query->orderBy($sort, $direction);

            $relationships = $query->paginate($request->input('per_page', 15));

            return response()->json([
                'status' => 'success',
                'data' => [
                    'patients' => $relationships->items(),
                    'pagination' => [
                        'current_page' => $relationships->currentPage(),
                        'last_page' => $relationships->lastPage(),
                        'per_page' => $relationships->perPage(),
                        'total' => $relationships->total(),
                    ]
                ]
            ], 200);

        } catch (\Exception $e) {
            Log::error('Failed to get connected patients: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to get connected patients: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get patient's connected doctors
     */
    public function getConnectedDoctors(Request $request)
    {
        try {
            $patient = $request->user();

            // Allow patients whose role is null/empty/'patient'/'user' (default patient).
            // Only block doctors.
            if ($patient->role === 'doctor' || $patient->isDoctor()) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Only patients can view connected doctors'
                ], 403);
            }

            $relationships = DoctorPatientRelationship::where('patient_id', $patient->id)
                ->where('status', 'active')
                ->with('doctor:id,first_name,last_name,email,profile_picture,phone_number')
                ->with('doctor.doctorProfile:id,user_id,specialization,clinic_name,consultation_fee,verification_status')
                ->orderBy('connected_at', 'desc')
                ->paginate($request->input('per_page', 15));

            return response()->json([
                'status' => 'success',
                'data' => [
                    'doctors' => $relationships->items(),
                    'pagination' => [
                        'current_page' => $relationships->currentPage(),
                        'last_page' => $relationships->lastPage(),
                        'per_page' => $relationships->perPage(),
                        'total' => $relationships->total(),
                    ]
                ]
            ], 200);

        } catch (\Exception $e) {
            Log::error('Failed to get connected doctors: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to get connected doctors: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Revoke connection
     */
    public function revokeConnection(Request $request, $id)
    {
        try {
            $request->validate([
                'revoked_reason' => 'nullable|string|max:500',
            ]);

            $user = $request->user();
            $relationship = DoctorPatientRelationship::findOrFail($id);

            // Check user is either doctor or patient in relationship
            if ($relationship->doctor_id !== $user->id && $relationship->patient_id !== $user->id) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Unauthorized'
                ], 403);
            }

            // Allow revoking active connections and cancelling pending requests.
            // Make idempotent: if already revoked, return success.
            if ($relationship->status === 'revoked') {
                return response()->json([
                    'status' => 'success',
                    'message' => 'Connection revoked successfully'
                ], 200);
            }

            if (!in_array($relationship->status, ['active', 'pending'])) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Connection cannot be revoked'
                ], 400);
            }

            $relationship->update([
                'status' => 'revoked',
                'revoked_at' => now(),
                'revoked_reason' => $request->input('revoked_reason'),
                'connected_at' => null,
            ]);

            return response()->json([
                'status' => 'success',
                'message' => 'Connection revoked successfully'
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
                'message' => 'Connection not found'
            ], 404);
        } catch (\Exception $e) {
            Log::error('Failed to revoke connection: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to revoke connection: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Update connection permissions
     */
    public function updatePermissions(Request $request, $id)
    {
        try {
            $request->validate([
                'permissions' => 'required|in:full_access,limited_access,emergency_only',
            ]);

            $user = $request->user();
            $relationship = DoctorPatientRelationship::findOrFail($id);

            // Check user is doctor in relationship
            if ($relationship->doctor_id !== $user->id) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Only the doctor can update permissions'
                ], 403);
            }

            if ($relationship->status !== 'active') {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Connection is not active'
                ], 400);
            }

            $relationship->update([
                'permissions' => $request->input('permissions'),
            ]);

            return response()->json([
                'status' => 'success',
                'message' => 'Permissions updated successfully',
                'data' => $relationship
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
                'message' => 'Connection not found'
            ], 404);
        } catch (\Exception $e) {
            Log::error('Failed to update permissions: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to update permissions: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Doctor search for patients
     */
    public function searchPatients(Request $request)
    {
        try {
            $doctor = $request->user();

            if (!$doctor->isDoctor()) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Only doctors can search for patients'
                ], 403);
            }

            $request->validate([
                'search' => 'required|string|min:1',
            ]);

            $search = $request->input('search');

            // Get already connected patient IDs
            $connectedPatientIds = DoctorPatientRelationship::where('doctor_id', $doctor->id)
                ->where('status', 'active')
                ->pluck('patient_id')
                ->toArray();

            $patients = User::where('role', 'user')
                ->where(function ($q) use ($search) {
                    $q->where('first_name', 'like', "%{$search}%")
                      ->orWhere('last_name', 'like', "%{$search}%")
                      ->orWhere('email', 'like', "%{$search}%")
                      ->orWhere('phone_number', 'like', "%{$search}%");
                })
                ->whereNotIn('id', $connectedPatientIds)
                ->select('id', 'first_name', 'last_name', 'email', 'phone_number', 'profile_picture')
                ->with('profile:id,user_id,date_of_birth,gender')
                ->limit(20)
                ->get();

            return response()->json([
                'status' => 'success',
                'data' => $patients
            ], 200);

        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validation failed',
                'errors' => $e->errors()
            ], 422);
        } catch (\Exception $e) {
            Log::error('Failed to search patients: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to search patients: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Patient search for doctors
     */
    public function searchDoctors(Request $request)
    {
        try {
            $patient = $request->user();

            // Allow patients whose role is null/empty/'patient'/'user' (default patient).
            // Only block doctors.
            if ($patient->role === 'doctor' || $patient->isDoctor()) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Only patients can search for doctors'
                ], 403);
            }

            $request->validate([
                'search' => 'nullable|string',
                'specialization' => 'nullable|string',
            ]);

            // Get already connected doctor IDs
            $connectedDoctorIds = DoctorPatientRelationship::where('patient_id', $patient->id)
                ->where('status', 'active')
                ->pluck('doctor_id')
                ->toArray();

            $query = User::where('role', 'doctor')
                ->whereHas('doctorProfile', function ($q) {
                    $q->where('verification_status', 'verified');
                })
                ->whereNotIn('id', $connectedDoctorIds)
                ->with('doctorProfile:id,user_id,specialization,clinic_name,consultation_fee');

            // Search by name or license
            if ($request->has('search')) {
                $search = $request->input('search');
                $query->where(function ($q) use ($search) {
                    $q->where('first_name', 'like', "%{$search}%")
                      ->orWhere('last_name', 'like', "%{$search}%")
                      ->orWhereHas('doctorProfile', function ($profileQuery) use ($search) {
                          $profileQuery->where('license_number', 'like', "%{$search}%");
                      });
                });
            }

            // Filter by specialization
            if ($request->has('specialization')) {
                $specialization = $request->input('specialization');
                $query->whereHas('doctorProfile', function ($q) use ($specialization) {
                    $q->whereJsonContains('specialization', $specialization);
                });
            }

            $doctors = $query->select('id', 'first_name', 'last_name', 'email', 'profile_picture')
                ->limit(20)
                ->get();

            return response()->json([
                'status' => 'success',
                'data' => $doctors
            ], 200);

        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validation failed',
                'errors' => $e->errors()
            ], 422);
        } catch (\Exception $e) {
            Log::error('Failed to search doctors: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to search doctors: ' . $e->getMessage()
            ], 500);
        }
    }
}
