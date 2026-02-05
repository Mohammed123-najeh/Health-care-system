<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Log;
use App\Mail\HealthProfileMail;
use App\Mail\EmergencyAlertMail;
use App\Models\User;
use App\Models\UserProfile;
use App\Models\Medication;

class HospitalController extends Controller
{
    /**
     * Send health profile to hospital email
     */
    public function sendHealthProfile(Request $request)
    {
        $request->validate([
            'hospital_email' => 'required|email',
            'hospital_name' => 'required|string|max:255',
            'hospital_address' => 'nullable|string',
        ]);

        try {
            $user = Auth::user();
            
            if (!$user) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'User not authenticated'
                ], 401);
            }

            // Get user profile
            $profile = $user->profile;
            
            // Get active medications
            $medications = Medication::where('user_id', $user->id)
                ->where('active', true)
                ->get();

            // Prepare health profile data
            $healthProfileData = [
                'user' => [
                    'name' => $user->first_name . ' ' . $user->last_name,
                    'email' => $user->email,
                ],
                'profile' => $profile ? [
                    'blood_type' => $profile->blood_type,
                    'date_of_birth' => $profile->date_of_birth ? $profile->date_of_birth->format('Y-m-d') : null,
                    'gender' => $profile->gender,
                    'height' => $profile->height,
                    'weight' => $profile->weight,
                    'allergies' => $profile->allergies,
                    'medical_conditions' => $profile->medical_conditions,
                    'family_history' => $profile->family_history,
                    'phone_number' => $profile->phone_number,
                ] : null,
                'medications' => $medications->map(function ($med) {
                    return [
                        'name' => $med->name,
                        'purpose' => $med->purpose,
                        'dose' => $med->dose,
                        'unit' => $med->unit,
                        'times_per_day' => $med->times_per_day,
                        'notes' => $med->notes,
                    ];
                })->toArray(),
                'hospital' => [
                    'name' => $request->hospital_name,
                    'email' => $request->hospital_email,
                    'address' => $request->hospital_address,
                ],
            ];

            $emailsSent = 0;
            $recipients = [];

            // Send email to hospital
            try {
                Mail::to($request->hospital_email)->send(
                    new HealthProfileMail($healthProfileData)
                );
                $emailsSent++;
                $recipients[] = $request->hospital_name;
            } catch (\Exception $e) {
                \Log::error('Failed to send email to hospital: ' . $e->getMessage());
            }

            // Send emergency alert email to all emergency contacts (relatives) that have email addresses
            if ($profile && $profile->emergency_contacts && is_array($profile->emergency_contacts)) {
                foreach ($profile->emergency_contacts as $contact) {
                    if (!empty($contact['email']) && filter_var($contact['email'], FILTER_VALIDATE_EMAIL)) {
                        try {
                            // Send emergency alert (different from hospital email - more urgent)
                            Mail::to($contact['email'])->send(
                                new EmergencyAlertMail($healthProfileData, $request->hospital_name)
                            );
                            $emailsSent++;
                            $recipients[] = $contact['name'] ?? $contact['email'];
                        } catch (\Exception $e) {
                            \Log::error('Failed to send email to emergency contact ' . ($contact['email'] ?? 'unknown') . ': ' . $e->getMessage());
                        }
                    }
                }
            }

            $message = 'Health profile sent successfully';
            if ($emailsSent > 0) {
                $message .= ' to ' . $emailsSent . ' recipient(s): ' . implode(', ', $recipients);
            } else {
                $message .= ' (but no emails were sent - check email configuration)';
            }

            return response()->json([
                'status' => 'success',
                'message' => $message,
                'data' => [
                    'emails_sent' => $emailsSent,
                    'recipients' => $recipients,
                ],
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to send health profile: ' . $e->getMessage()
            ], 500);
        }
    }
}

