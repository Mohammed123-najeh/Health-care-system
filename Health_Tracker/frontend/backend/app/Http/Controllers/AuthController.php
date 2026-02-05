<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Storage;
use App\Models\User;
use App\Models\EmailOtp;
use App\Mail\OtpVerificationMail;
use App\Mail\PasswordResetMail;

class AuthController extends Controller
{
    public function register(Request $request)
    {
        try {
        $request->validate([
            'first_name' => 'required|string|max:255',
            'last_name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255|unique:users',
            'password' => 'required|string|min:8',
            'role' => 'nullable|in:user,doctor,admin', // Only allow these roles, default to 'user'
        ]);
        
        $user = User::create([
            'first_name' => $request->first_name,
            'last_name' => $request->last_name,
            'email' => $request->email,
            'password' => Hash::make($request->password),
            'role' => $request->role ?? 'user', // Default to 'user' if not provided
        ]);

            // Create token for newly registered user
            $token = $user->createToken('auth-token')->plainTextToken;

        return response()->json([
            'status' => 'success',
            'message' => 'User created successfully',
            'data' => [
                'user' => [
                    'id' => $user->id,
                    'first_name' => $user->first_name,
                    'last_name' => $user->last_name,
                    'email' => $user->email,
                    'role' => $user->role ?? 'user',
                    ],
                    'token' => $token
                ]
            ], 201, ['Content-Type' => 'application/json']);
            
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validation failed',
                'errors' => $e->errors()
            ], 422);
        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Registration failed',
            ], 500);
        }
    }

    public function login(Request $request)
    {
          
        try {
            $request->validate( [
                'email' => 'required|email',
                'password' => 'required',
            ]);

            if (!Auth::attempt($request->only('email', 'password'))) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Invalid credentials'
                ], 401, ['Content-Type' => 'application/json']);
            }

            $user = Auth::user();
            
            // Update last login timestamp
            $user->last_login_at = now();
            $user->save();
            
            $token = $user->createToken('auth-token')->plainTextToken;

            return response()->json([
                'status' => 'success',
                'message' => 'Login successful',
                'data' => [
                    'user' => [
                        'id' => $user->id,
                        'first_name' => $user->first_name,
                        'last_name' => $user->last_name,
                        'email' => $user->email,
                        'role' => $user->role ?? 'user',
                        'phone_number' => $user->phone_number,
                        'profile_picture' => $user->profile_picture,
                    ],
                    'token' => $token
                ]
            ], 200, ['Content-Type' => 'application/json']);
            
        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Login failed: ' . $e->getMessage()
            ], 500, ['Content-Type' => 'application/json']);
        }
    }

    public function logout(Request $request)
    {
        try {
            $request->user()->currentAccessToken()->delete();

            return response()->json([
                'status' => 'success',
                'message' => 'Successfully logged out'
            ], 200, ['Content-Type' => 'application/json']);
            
        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Logout failed: ' . $e->getMessage()
            ], 500, ['Content-Type' => 'application/json']);
        }
    }

    public function changePassword(Request $request)
    {
        $request->validate([
            'current_password' => 'required|string',
            'new_password' => 'required|string|min:8|confirmed',
        ]);

        try {
            $user = $request->user();

            if (!Hash::check($request->current_password, $user->password)) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Current password is incorrect',
                ], 422, ['Content-Type' => 'application/json']);
            }

            $user->password = Hash::make($request->new_password);
            $user->save();

            return response()->json([
                'status' => 'success',
                'message' => 'Password updated successfully',
            ], 200, ['Content-Type' => 'application/json']);
        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to update password: ' . $e->getMessage(),
            ], 500, ['Content-Type' => 'application/json']);
        }
    }

    /**
     * Handle Google OAuth login/registration
     */
    public function googleAuth(Request $request)
    {
        try {
            $request->validate([
                'googleId' => 'required|string',
                'email' => 'required|string|email',
                'firstName' => 'required|string|max:255',
                'lastName' => 'required|string|max:255',
                'profilePicture' => 'nullable|string|url',
            ]);

            // Check if user already exists by email or Google ID
            $user = User::where('email', $request->email)
                       ->orWhere('google_id', $request->googleId)
                       ->first();

            if ($user) {
                // Update Google ID if not set
                if (!$user->google_id) {
                    $user->update(['google_id' => $request->googleId]);
                }
                
                // Update profile picture if provided
                if ($request->profilePicture && !$user->profile_picture) {
                    $user->update(['profile_picture' => $request->profilePicture]);
                }
            } else {
                // Create new user
                $user = User::create([
                    'first_name' => $request->firstName,
                    'last_name' => $request->lastName,
                    'email' => $request->email,
                    'google_id' => $request->googleId,
                    'profile_picture' => $request->profilePicture,
                    'email_verified_at' => now(), // Google accounts are pre-verified
                    'password' => Hash::make(uniqid()), // Random password since Google handles auth
                    'role' => $request->role ?? 'user', // Default to 'user' if not provided
                ]);
            }
            
            // Update last login timestamp
            $user->last_login_at = now();
            $user->save();

            // Create token for user
            $token = $user->createToken('auth-token')->plainTextToken;

            return response()->json([
                'status' => 'success',
                'message' => 'Google authentication successful',
                'data' => [
                    'user' => [
                        'id' => $user->id,
                        'first_name' => $user->first_name,
                        'last_name' => $user->last_name,
                        'email' => $user->email,
                        'profile_picture' => $user->profile_picture,
                        'google_id' => $user->google_id,
                        'role' => $user->role ?? 'user',
                    ],
                    'token' => $token
                ]
            ], 200, ['Content-Type' => 'application/json']);

        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validation failed',
                'errors' => $e->errors()
            ], 422, ['Content-Type' => 'application/json']);

        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Google authentication failed: ' . $e->getMessage()
            ], 500, ['Content-Type' => 'application/json']);
        }
    }

    /**
     * Send OTP verification email
     */
    public function sendOtp(Request $request)
    {
        try {
            $request->validate([
                'email' => 'required|email|max:255',
            ]);

            $email = $request->email;

            // Generate OTP
            $otp = EmailOtp::generateOtp($email, 10); // 10 minutes expiry

            // Send email
            Mail::to($email)->send(new OtpVerificationMail($otp->otp_code, $email));

            return response()->json([
                'status' => 'success',
                'message' => 'OTP sent successfully to your email',
                'data' => [
                    'email' => $email,
                    'expires_in_minutes' => 10
                ]
            ], 200, ['Content-Type' => 'application/json']);

        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validation failed',
                'errors' => $e->errors()
            ], 422, ['Content-Type' => 'application/json']);

        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to send OTP: ' . $e->getMessage()
            ], 500, ['Content-Type' => 'application/json']);
        }
    }

    /**
     * Verify OTP code
     */
    public function verifyOtp(Request $request)
    {
        try {
            $request->validate([
                'email' => 'required|email|max:255',
                'otp_code' => 'required|string|size:6',
            ]);

            $email = $request->email;
            $otpCode = $request->otp_code;

            // Verify OTP
            if (EmailOtp::verifyOtp($email, $otpCode)) {
                return response()->json([
                    'status' => 'success',
                    'message' => 'OTP verified successfully',
                    'data' => [
                        'email' => $email,
                        'verified' => true
                    ]
                ], 200, ['Content-Type' => 'application/json']);
            } else {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Invalid or expired OTP code'
                ], 400, ['Content-Type' => 'application/json']);
            }

        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validation failed',
                'errors' => $e->errors()
            ], 422, ['Content-Type' => 'application/json']);

        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'OTP verification failed: ' . $e->getMessage()
            ], 500, ['Content-Type' => 'application/json']);
        }
    }

    public function sendPasswordResetOtp(Request $request)
    {
        try {
            $request->validate([
                'email' => 'required|email|exists:users,email',
            ]);

            $email = $request->email;

            $otp = EmailOtp::generateOtp($email, 10);

            Mail::to($email)->send(new PasswordResetMail($otp->otp_code, $email));

            return response()->json([
                'status' => 'success',
                'message' => 'Password reset code sent to your email address',
            ], 200, ['Content-Type' => 'application/json']);
        } catch (\Illuminate\Validation\ValidationException $e) {
            $errors = $e->errors();
            $message = $errors['email'][0] ?? 'Validation failed';

            return response()->json([
                'status' => 'error',
                'message' => $message,
                'errors' => $e->errors()
            ], 422, ['Content-Type' => 'application/json']);
        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to send reset code: ' . $e->getMessage(),
            ], 500, ['Content-Type' => 'application/json']);
        }
    }

    public function resetPassword(Request $request)
    {
        try {
            $request->validate([
                'email' => 'required|email|exists:users,email',
                'otp_code' => 'required|string|size:6',
                'password' => 'required|string|min:8|confirmed',
            ]);

            $email = $request->email;
            $otpCode = $request->otp_code;

            if (!EmailOtp::verifyOtp($email, $otpCode)) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Invalid or expired reset code',
                ], 400, ['Content-Type' => 'application/json']);
            }

            $user = User::where('email', $email)->first();

            if (!$user) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'User not found',
                ], 404, ['Content-Type' => 'application/json']);
            }

            $user->password = Hash::make($request->password);
            $user->save();

            return response()->json([
                'status' => 'success',
                'message' => 'Password reset successfully',
            ], 200, ['Content-Type' => 'application/json']);
        } catch (\Illuminate\Validation\ValidationException $e) {
            $errors = $e->errors();
            $message = collect($errors)->flatten()->first() ?? 'Validation failed';
            return response()->json([
                'status' => 'error',
                'message' => $message,
                'errors' => $e->errors()
            ], 422, ['Content-Type' => 'application/json']);
        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to reset password: ' . $e->getMessage(),
            ], 500, ['Content-Type' => 'application/json']);
        }
    }

    public function updateProfilePicture(Request $request)
    {
        try {
            $request->validate([
                'profile_picture' => 'required|image|mimes:jpeg,png,jpg|max:5120', // 5MB max
            ]);

            $user = Auth::user();
            
            if ($request->hasFile('profile_picture')) {
                $file = $request->file('profile_picture');
                $filename = 'profile_' . $user->id . '_' . time() . '.' . $file->getClientOriginalExtension();
                $path = $file->storeAs('profile_pictures', $filename, 'public');
                
                // Get full URL using Storage facade (more reliable)
                $url = Storage::disk('public')->url($path);
                
                // Update user profile_picture field
                $user->profile_picture = $url;
                $user->save();

                // Reload user to get fresh data
                $user->refresh();

                return response()->json([
                    'status' => 'success',
                    'message' => 'Profile picture updated successfully',
                    'data' => [
                        'profile_picture' => $user->profile_picture,
                        'user' => $user, // Return full user object
                    ],
                ], 200, ['Content-Type' => 'application/json']);
            }

            return response()->json([
                'status' => 'error',
                'message' => 'No file uploaded',
            ], 400, ['Content-Type' => 'application/json']);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validation failed',
                'errors' => $e->errors(),
            ], 422, ['Content-Type' => 'application/json']);
        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to update profile picture: ' . $e->getMessage(),
            ], 500, ['Content-Type' => 'application/json']);
        }
    }
}
    











