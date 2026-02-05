<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use App\Models\User;
use App\Models\LabReport;
use App\Models\Medication;
use App\Models\DoctorVisit;
use App\Models\ConversationSession;
use Carbon\Carbon;
use Laravel\Sanctum\PersonalAccessToken;

class AdminController extends Controller
{
    /**
     * List all users with filters and pagination
     */
    public function index(Request $request): JsonResponse
    {
        try {
            $query = User::query();

            // Search filter
            if ($request->has('search') && $request->search) {
                $search = $request->search;
                $query->where(function ($q) use ($search) {
                    $q->where('first_name', 'like', "%{$search}%")
                      ->orWhere('last_name', 'like', "%{$search}%")
                      ->orWhere('email', 'like', "%{$search}%")
                      ->orWhere('phone_number', 'like', "%{$search}%");
                });
            }

            // Role filter
            if ($request->has('role') && $request->role) {
                $query->where('role', $request->role);
            }

            // Status filter (active/suspended)
            if ($request->has('status') && $request->status) {
                if ($request->status === 'active') {
                    $query->where('is_active', true)->whereNull('suspended_at');
                } elseif ($request->status === 'suspended') {
                    $query->where(function ($q) {
                        $q->where('is_active', false)->orWhereNotNull('suspended_at');
                    });
                }
            }

            // Sort
            $sortBy = $request->get('sort', 'created_at');
            $sortOrder = $request->get('order', 'desc');
            $query->orderBy($sortBy, $sortOrder);

            // Pagination
            $perPage = $request->get('per_page', 20);
            $users = $query->withCount(['labReports', 'medications'])
                          ->with('profile:id,user_id,gender,date_of_birth')
                          ->paginate($perPage);

            // Transform data
            $transformedUsers = $users->map(function ($user) {
                return [
                    'id' => $user->id,
                    'name' => "{$user->first_name} {$user->last_name}",
                    'email' => $user->email,
                    'phone' => $user->phone_number,
                    'role' => $user->role ?? 'user',
                    'status' => $user->isSuspended() ? 'suspended' : ($user->isActive() ? 'active' : 'inactive'),
                    'registration_date' => $user->created_at->toDateString(),
                    'last_login' => $user->last_login_at ? $user->last_login_at->toDateString() : null,
                    'total_reports' => $user->lab_reports_count ?? 0,
                    'total_medications' => $user->medications_count ?? 0,
                ];
            });

            return response()->json([
                'status' => 'success',
                'data' => [
                    'users' => $transformedUsers,
                    'pagination' => [
                        'current_page' => $users->currentPage(),
                        'last_page' => $users->lastPage(),
                        'per_page' => $users->perPage(),
                        'total' => $users->total(),
                    ]
                ]
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to fetch users: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get user details
     */
    public function show($id): JsonResponse
    {
        try {
            $user = User::withCount(['medications', 'labReports', 'doctorVisits', 'conversationSessions'])
                      ->with('profile')
                      ->findOrFail($id);

            // Get statistics
            $totalMedications = $user->medications_count ?? 0;
            $totalLabReports = $user->lab_reports_count ?? 0;
            $totalDoctorVisits = $user->doctor_visits_count ?? 0;
            $totalConversations = $user->conversation_sessions_count ?? 0;

            // Get recent activity
            $lastReport = LabReport::where('user_id', $user->id)->latest()->first();
            $lastMedication = Medication::where('user_id', $user->id)->latest()->first();

            return response()->json([
                'status' => 'success',
                'data' => [
                    'basic_info' => [
                        'id' => $user->id,
                        'name' => "{$user->first_name} {$user->last_name}",
                        'email' => $user->email,
                        'phone' => $user->phone_number,
                        'role' => $user->role,
                        'status' => $user->isSuspended() ? 'suspended' : ($user->isActive() ? 'active' : 'inactive'),
                        'created_at' => $user->created_at->toISOString(),
                    ],
                    'profile' => $user->profile,
                    'statistics' => [
                        'total_medications' => $totalMedications,
                        'total_lab_reports' => $totalLabReports,
                        'total_doctor_visits' => $totalDoctorVisits,
                        'total_conversations' => $totalConversations,
                    ],
                    'recent_activity' => [
                        'last_login' => $user->last_login_at ? $user->last_login_at->toISOString() : null,
                        'last_report_upload' => $lastReport ? $lastReport->created_at->toISOString() : null,
                        'last_medication_added' => $lastMedication ? $lastMedication->created_at->toISOString() : null,
                    ],
                    'account_status' => [
                        'created_at' => $user->created_at->toISOString(),
                        'suspended_at' => $user->suspended_at ? $user->suspended_at->toISOString() : null,
                        'suspended_reason' => $user->suspended_reason,
                    ]
                ]
            ], 200);
        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'User not found'
            ], 404);
        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to fetch user details: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Suspend a user
     */
    public function suspend(Request $request, $id): JsonResponse
    {
        try {
            $request->validate([
                'reason' => 'required|string|max:500',
            ]);

            $user = User::findOrFail($id);
            $admin = Auth::user();

            // Prevent admin from suspending themselves
            if ($user->id === $admin->id) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'You cannot suspend your own account'
                ], 403);
            }

            // Suspend user
            $user->is_active = false;
            $user->suspended_at = now();
            $user->suspended_reason = $request->reason;
            $user->save();

            // Revoke all active tokens
            PersonalAccessToken::where('tokenable_id', $user->id)
                ->where('tokenable_type', User::class)
                ->delete();

            return response()->json([
                'status' => 'success',
                'message' => 'User suspended successfully'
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
                'message' => 'User not found'
            ], 404);
        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to suspend user: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Activate a suspended user
     */
    public function activate($id): JsonResponse
    {
        try {
            $user = User::findOrFail($id);

            $user->is_active = true;
            $user->suspended_at = null;
            $user->suspended_reason = null;
            $user->save();

            return response()->json([
                'status' => 'success',
                'message' => 'User activated successfully'
            ], 200);
        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'User not found'
            ], 404);
        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to activate user: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Delete a user
     */
    public function destroy($id): JsonResponse
    {
        try {
            $user = User::findOrFail($id);
            $admin = Auth::user();

            // Prevent admin from deleting themselves
            if ($user->id === $admin->id) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'You cannot delete your own account'
                ], 403);
            }

            // Hard delete user (cascade will handle related records)
            $user->delete();

            return response()->json([
                'status' => 'success',
                'message' => 'User deleted successfully'
            ], 200);
        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'User not found'
            ], 404);
        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to delete user: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Update user role
     */
    public function updateRole(Request $request, $id): JsonResponse
    {
        try {
            $request->validate([
                'role' => 'required|in:user,doctor,admin',
            ]);

            $user = User::findOrFail($id);
            $admin = Auth::user();

            // Prevent admin from changing their own role
            if ($user->id === $admin->id) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'You cannot change your own role'
                ], 403);
            }

            $user->role = $request->role;
            $user->save();

            return response()->json([
                'status' => 'success',
                'message' => 'User role updated successfully',
                'data' => [
                    'user_id' => $user->id,
                    'new_role' => $user->role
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
                'message' => 'User not found'
            ], 404);
        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to update user role: ' . $e->getMessage()
            ], 500);
        }
    }
}
