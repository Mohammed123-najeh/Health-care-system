<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\User;
use App\Models\UserProfile;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;

class ProfileController extends Controller
{
    /**
     * Create user profile (store health data)
     */
    public function createProfile(Request $request)
    {
        $request->validate([
            'phone_number' => 'nullable|string|max:20',
            'gender' => 'nullable|string|max:10',
            'date_of_birth' => 'nullable|date',
            'blood_type' => 'nullable|string|in:O-,O+,A-,A+,B-,B+,AB-,AB+',
            'height' => 'nullable|numeric|min:50|max:300',
            'weight' => 'nullable|numeric|min:20|max:500',
            'allergies' => 'nullable|string',
            'family_history' => 'nullable|string',
            'medical_conditions' => 'nullable|string',
            'emergency_contacts' => 'nullable|array',
            'emergency_contacts.*.name' => 'required_with:emergency_contacts|string|max:255',
            'emergency_contacts.*.phone' => 'nullable|string|max:20',
            'emergency_contacts.*.email' => 'nullable|email|max:255',
        ]);

        try {
            DB::beginTransaction();

            // Get the authenticated user
            $user = Auth::user();
            
            if (!$user) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'User not authenticated'
                ], 401);
            }

            // Update existing profile or create new one
            $profile = $user->profile;
            
            if ($profile) {
                // Update existing profile
                $profile->update([
                    'phone_number' => $request->phone_number ?? $profile->phone_number,
                    'gender' => $request->gender ?? $profile->gender,
                    'date_of_birth' => $request->date_of_birth ?? $profile->date_of_birth,
                    'blood_type' => $request->blood_type ?? $profile->blood_type,
                    'height' => $request->height ?? $profile->height,
                    'weight' => $request->weight ?? $profile->weight,
                    'allergies' => $request->allergies ?? $profile->allergies,
                    'family_history' => $request->family_history ?? $profile->family_history,
                    'medical_conditions' => $request->medical_conditions ?? $profile->medical_conditions,
                    'emergency_contacts' => $request->emergency_contacts ?? $profile->emergency_contacts,
                ]);
            } else {
                // Create new profile (date_of_birth optional - nullable in DB)
                $profile = $user->profile()->create([
                    'phone_number' => $request->phone_number,
                    'gender' => $request->gender,
                    'date_of_birth' => $request->filled('date_of_birth') ? $request->date_of_birth : null,
                    'blood_type' => $request->blood_type,
                    'height' => $request->height,
                    'weight' => $request->weight,
                    'allergies' => $request->allergies,
                    'family_history' => $request->family_history,
                    'medical_conditions' => $request->medical_conditions,
                    'emergency_contacts' => $request->emergency_contacts,
                ]);
            }

            DB::commit();

            return response()->json([
                'status' => 'success',
                'message' => $profile->wasRecentlyCreated ? 'Profile created successfully' : 'Profile updated successfully',
                'data' => [
                    'user' => $user,
                    'profile' => $profile
                ]
            ], $profile->wasRecentlyCreated ? 201 : 200);

        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to save profile: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get user profile
     */
    public function getProfile(Request $request)
    {
        try {
            $user = $request->user();
            
            if (!$user) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'User not authenticated'
                ], 401);
            }

            $profile = $user->profile;

            if (!$profile) {
                return response()->json([
                    'status' => 'success',
                    'message' => 'No profile found',
                    'data' => null
                ], 200);
            }

            return response()->json([
                'status' => 'success',
                'data' => $profile
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to fetch profile: ' . $e->getMessage()
            ], 500);
        }
    }
}