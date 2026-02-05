<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Models\DoctorProfile;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Validator;

class DoctorController extends Controller
{
    /**
     * Register a new doctor user
     */
    public function register(Request $request)
    {
        try {
            $request->validate([
                'first_name' => 'required|string|max:255',
                'last_name' => 'required|string|max:255',
                'email' => 'required|string|email|max:255|unique:users',
                'password' => 'required|string|min:8',
                'phone_number' => 'nullable|string|max:20',
            ]);

            $user = User::create([
                'first_name' => $request->first_name,
                'last_name' => $request->last_name,
                'email' => $request->email,
                'password' => Hash::make($request->password),
                'phone_number' => $request->phone_number,
                'role' => 'doctor',
            ]);

            // Create token for newly registered doctor
            $token = $user->createToken('auth-token')->plainTextToken;

            return response()->json([
                'status' => 'success',
                'message' => 'Doctor account created successfully',
                'data' => [
                    'user' => [
                        'id' => $user->id,
                        'first_name' => $user->first_name,
                        'last_name' => $user->last_name,
                        'email' => $user->email,
                        'role' => $user->role,
                    ],
                    'token' => $token
                ]
            ], 201);

        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validation failed',
                'errors' => $e->errors()
            ], 422);
        } catch (\Exception $e) {
            Log::error('Doctor registration failed: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Registration failed: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Complete doctor profile
     */
    public function completeProfile(Request $request)
    {
        try {
            $user = $request->user();

            if (!$user->isDoctor()) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Only doctors can complete doctor profile'
                ], 403);
            }

            $request->validate([
                'license_number' => 'required|string|unique:doctor_profiles,license_number',
                'specialization' => 'required|array|min:1',
                'specialization.*' => 'required|string',
                'years_of_experience' => 'nullable|integer|min:0',
                'medical_school' => 'nullable|string|max:255',
                'board_certifications' => 'nullable|array',
                'board_certifications.*' => 'string',
                'clinic_name' => 'nullable|string|max:255',
                'clinic_address' => 'nullable|string',
                'clinic_phone' => 'nullable|string|max:20',
                'consultation_fee' => 'nullable|numeric|min:0',
                'languages' => 'nullable|array',
                'languages.*' => 'string',
                'bio' => 'nullable|string',
                'office_hours' => 'nullable|array',
                'city' => 'nullable|string|max:255',
                'area' => 'nullable|string|max:255',
                'latitude' => 'nullable|numeric',
                'longitude' => 'nullable|numeric',
                'works_online' => 'nullable|boolean',
            ]);

            $profile = DoctorProfile::updateOrCreate(
                ['user_id' => $user->id],
                [
                    'license_number' => $request->license_number,
                    'specialization' => $request->specialization,
                    'years_of_experience' => $request->years_of_experience,
                    'medical_school' => $request->medical_school,
                    'board_certifications' => $request->board_certifications,
                    'clinic_name' => $request->clinic_name,
                    'clinic_address' => $request->clinic_address,
                    'clinic_phone' => $request->clinic_phone,
                    'consultation_fee' => $request->consultation_fee,
                    'languages' => $request->languages,
                    'bio' => $request->bio,
                    'office_hours' => $request->office_hours,
                    'city' => $request->city,
                    'area' => $request->area,
                    'latitude' => $request->latitude,
                    'longitude' => $request->longitude,
                    'works_online' => $request->boolean('works_online', false),
                    'work_schedule' => $request->work_schedule,
                    'slot_duration' => $request->input('slot_duration', 30),
                    'advance_booking_days' => $request->input('advance_booking_days', 30),
                    'verification_status' => 'pending',
                ]
            );

            $profile->load('user');

            return response()->json([
                'status' => 'success',
                'message' => 'Doctor profile completed successfully',
                'data' => $profile
            ], $profile->wasRecentlyCreated ? 201 : 200);

        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validation failed',
                'errors' => $e->errors()
            ], 422);
        } catch (\Exception $e) {
            Log::error('Failed to complete doctor profile: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to complete profile: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get doctor's own profile
     */
    public function getProfile(Request $request)
    {
        try {
            $user = $request->user();
            $user->load('doctorProfile');

            if (!$user->doctorProfile) {
                return response()->json([
                    'status' => 'success',
                    'message' => 'Profile not completed yet',
                    'data' => null
                ], 200);
            }

            return response()->json([
                'status' => 'success',
                'data' => [
                    'user' => $user,
                    'profile' => $user->doctorProfile
                ]
            ], 200);

        } catch (\Exception $e) {
            Log::error('Failed to get doctor profile: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to get profile: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Update doctor profile
     */
    public function updateProfile(Request $request)
    {
        try {
            $user = $request->user();

            if (!$user->isDoctor()) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Only doctors can update doctor profile'
                ], 403);
            }

            $request->validate([
                'license_number' => 'sometimes|string|unique:doctor_profiles,license_number,' . $user->id . ',user_id',
                'specialization' => 'sometimes|array|min:1',
                'specialization.*' => 'string',
                'years_of_experience' => 'nullable|integer|min:0',
                'medical_school' => 'nullable|string|max:255',
                'board_certifications' => 'nullable|array',
                'board_certifications.*' => 'string',
                'clinic_name' => 'nullable|string|max:255',
                'clinic_address' => 'nullable|string',
                'clinic_phone' => 'nullable|string|max:20',
                'consultation_fee' => 'nullable|numeric|min:0',
                'languages' => 'nullable|array',
                'languages.*' => 'string',
                'bio' => 'nullable|string',
                'office_hours' => 'nullable|array',
                'city' => 'nullable|string|max:255',
                'area' => 'nullable|string|max:255',
                'latitude' => 'nullable|numeric',
                'longitude' => 'nullable|numeric',
                'works_online' => 'nullable|boolean',
                'work_schedule' => 'nullable|array',
                'slot_duration' => 'nullable|integer|min:15|max:240',
                'advance_booking_days' => 'nullable|integer|min:1|max:365',
            ]);

            $profile = $user->doctorProfile;

            if (!$profile) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Profile not found. Please complete your profile first.'
                ], 404);
            }

            $originalLicenseNumber = $profile->license_number;
            $profile->fill($request->only([
                'license_number', 'specialization', 'years_of_experience', 'medical_school',
                'board_certifications', 'clinic_name', 'clinic_address', 'clinic_phone',
                'consultation_fee', 'languages', 'bio', 'office_hours',
                'city', 'area', 'latitude', 'longitude', 'works_online',
                'work_schedule', 'slot_duration', 'advance_booking_days'
            ]));
            
            // Handle works_online boolean
            if ($request->has('works_online')) {
                $profile->works_online = $request->boolean('works_online');
            }

            // If license number changed, reset verification status
            if ($request->has('license_number') && $request->license_number !== $originalLicenseNumber) {
                $profile->verification_status = 'pending';
                $profile->verified_at = null;
                $profile->verified_by = null;
                $profile->rejection_reason = null;
            }

            $profile->save();
            $profile->load('user');

            return response()->json([
                'status' => 'success',
                'message' => 'Profile updated successfully',
                'data' => $profile
            ], 200);

        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validation failed',
                'errors' => $e->errors()
            ], 422);
        } catch (\Exception $e) {
            Log::error('Failed to update doctor profile: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to update profile: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Search doctors (public or authenticated)
     */
    public function search(Request $request)
    {
        try {
            $query = DoctorProfile::with('user:id,first_name,last_name,email,profile_picture');
            
            // Filter by verification status
            // When verified_only is explicitly false, show all doctors (verified + pending)
            // When verified_only is true or not provided, show only verified doctors
            $verifiedOnlyParam = $request->input('verified_only');
            $hasVerifiedOnlyParam = $request->has('verified_only');
            
            \Log::info('Verification filter', [
                'has_param' => $hasVerifiedOnlyParam,
                'raw_value' => $verifiedOnlyParam,
                'type' => gettype($verifiedOnlyParam),
                'boolean_value' => $request->boolean('verified_only'),
                'all_params' => $request->all(),
            ]);
            
            if ($hasVerifiedOnlyParam) {
                // Check if it's explicitly false (string "false", boolean false, "0", or 0)
                $isExplicitlyFalse = in_array($verifiedOnlyParam, [false, 'false', '0', 0, null], true) ||
                                    (is_string($verifiedOnlyParam) && strtolower(trim($verifiedOnlyParam)) === 'false');
                
                if ($isExplicitlyFalse) {
                    // Show all doctors (verified and pending) - don't filter by verification status
                    \Log::info('✅ Showing all doctors (verified + pending) - no verification filter applied');
                } else {
                    // Show only verified doctors
                    $query->where('verification_status', 'verified');
                    \Log::info('✅ Filtering to verified doctors only');
                }
            } else {
                // Default: show verified doctors only when parameter is not provided
                $query->where('verification_status', 'verified');
                \Log::info('✅ Default: showing verified doctors only (no verified_only param provided)');
            }

            // Search by name, license, clinic name, or city (case-insensitive)
            if ($request->has('search') && !empty($request->input('search'))) {
                $search = trim($request->input('search'));
                \Log::info('Search term', ['search' => $search]);
                
                // Test direct queries for debugging (before any filters)
                $allDoctorsWithClinic = DoctorProfile::whereNotNull('clinic_name')->get(['id', 'clinic_name', 'verification_status']);
                \Log::info('All doctors with clinic_name', $allDoctorsWithClinic->toArray());
                
                $clinicNameMatch = DoctorProfile::where('clinic_name', 'like', "%{$search}%")->count();
                $clinicNameMatchCaseInsensitive = DoctorProfile::whereRaw('LOWER(clinic_name) LIKE ?', ['%' . strtolower($search) . '%'])->count();
                \Log::info('Direct clinic_name search test', [
                    'term' => $search,
                    'matches_case_sensitive' => $clinicNameMatch,
                    'matches_case_insensitive' => $clinicNameMatchCaseInsensitive
                ]);
                
                // Use case-insensitive search
                $searchLower = strtolower($search);
                $query->where(function ($q) use ($search, $searchLower) {
                    $q->whereRaw('LOWER(license_number) LIKE ?', ["%{$searchLower}%"])
                      ->orWhereRaw('LOWER(clinic_name) LIKE ?', ["%{$searchLower}%"])
                      ->orWhereRaw('LOWER(clinic_address) LIKE ?', ["%{$searchLower}%"])
                      ->orWhereRaw('LOWER(city) LIKE ?', ["%{$searchLower}%"])
                      ->orWhereRaw('LOWER(area) LIKE ?', ["%{$searchLower}%"])
                      ->orWhereHas('user', function ($userQuery) use ($searchLower) {
                          $userQuery->whereRaw('LOWER(first_name) LIKE ?', ["%{$searchLower}%"])
                                   ->orWhereRaw('LOWER(last_name) LIKE ?', ["%{$searchLower}%"])
                                   ->orWhereRaw('LOWER(email) LIKE ?', ["%{$searchLower}%"]);
                      });
                });
            }

            // Filter by specialization
            if ($request->has('specialization')) {
                $specialization = $request->input('specialization');
                $query->whereJsonContains('specialization', $specialization);
            }

            // City name mapping (English to Arabic) for Palestine cities
            $cityMapping = [
                'ramallah' => ['رام الله', 'ramallah'],
                'nablus' => ['نابلس', 'nablus'],
                'salfeet' => ['سلفيت', 'سلفیت', 'salfeet'],
                'jenin' => ['جنين', 'jenin'],
                'tulkarm' => ['طولكرم', 'tulkarm'],
                'qalqilya' => ['قلقيلية', 'qalqilya'],
                'hebron' => ['الخليل', 'hebron'],
                'bethlehem' => ['بيت لحم', 'bethlehem'],
                'jericho' => ['أريحا', 'jericho'],
                'jerusalem' => ['القدس', 'jerusalem'],
                'gaza' => ['غزة', 'gaza'],
                'khan yunis' => ['خان يونس', 'khan yunis'],
                'rafah' => ['رفح', 'rafah'],
                'deir al-balah' => ['دير البلح', 'deir al-balah'],
                'beit jala' => ['بيت جالا', 'beit jala'],
                'beit sahour' => ['بيت ساحور', 'beit sahour'],
                'tubas' => ['طوباس', 'tubas'],
                'ariha' => ['أريحا', 'ariha'],
                'yatta' => ['يطا', 'yatta'],
                'dura' => ['دورا', 'dura'],
                'halhul' => ['حلحول', 'halhul'],
                'bani na\'im' => ['بني نعيم', 'bani na\'im'],
            ];

            // Helper function to get all city name variations
            $getCityVariations = function($cityName) use ($cityMapping) {
                $cityTrimmed = trim($cityName);
                $cityLower = mb_strtolower($cityTrimmed, 'UTF-8');
                $variations = [$cityTrimmed, $cityLower]; // Include both original and lowercase
                
                // Check if we have a mapping for this city
                foreach ($cityMapping as $english => $variants) {
                    // Check if the input matches the English name
                    if ($english === $cityLower) {
                        $variations = array_merge($variations, $variants);
                        break;
                    }
                    // Check if the input matches any variant (case-insensitive)
                    foreach ($variants as $variant) {
                        if (mb_strtolower($variant, 'UTF-8') === $cityLower || $variant === $cityTrimmed) {
                            $variations = array_merge($variations, $variants);
                            $variations[] = $english; // Also add English name
                            break 2; // Break both loops
                        }
                    }
                }
                
                // Remove duplicates while preserving array keys for proper iteration
                $uniqueVariations = [];
                foreach ($variations as $var) {
                    if (!in_array($var, $uniqueVariations, true)) {
                        $uniqueVariations[] = $var;
                    }
                }
                
                \Log::info('City variations generated', ['input' => $cityName, 'output' => $uniqueVariations]);
                
                return $uniqueVariations;
            };

            // Filter by location (city, area, or clinic address) - case insensitive, bilingual
            if ($request->has('location') && !empty($request->input('location'))) {
                $location = trim($request->input('location'));
                $locationVariations = $getCityVariations($location);
                
                \Log::info('Location search variations', ['original' => $location, 'variations' => $locationVariations]);
                
                $query->where(function ($q) use ($locationVariations) {
                    $first = true;
                    foreach ($locationVariations as $variation) {
                        if ($first) {
                            $q->where(function($subQ) use ($variation) {
                                $subQ->where('city', 'LIKE', "%{$variation}%")
                                     ->orWhere('area', 'LIKE', "%{$variation}%")
                                     ->orWhere('clinic_address', 'LIKE', "%{$variation}%");
                            });
                            $first = false;
                        } else {
                            $q->orWhere(function($subQ) use ($variation) {
                                $subQ->where('city', 'LIKE', "%{$variation}%")
                                     ->orWhere('area', 'LIKE', "%{$variation}%")
                                     ->orWhere('clinic_address', 'LIKE', "%{$variation}%");
                            });
                        }
                    }
                });
            }
            
            // Filter by city - also search in clinic_address for backward compatibility, bilingual
            if ($request->has('city') && !empty($request->input('city'))) {
                $city = trim($request->input('city'));
                $cityVariations = $getCityVariations($city);
                
                \Log::info('City search variations', ['original' => $city, 'variations' => $cityVariations]);
                
                // Build the query: (city LIKE var1 OR clinic_address LIKE var1) OR (city LIKE var2 OR clinic_address LIKE var2) ...
                $query->where(function ($q) use ($cityVariations) {
                    $first = true;
                    foreach ($cityVariations as $variation) {
                        if ($first) {
                            $q->where(function($subQ) use ($variation) {
                                $subQ->where('city', 'LIKE', "%{$variation}%")
                                     ->orWhere('clinic_address', 'LIKE', "%{$variation}%");
                            });
                            $first = false;
                        } else {
                            $q->orWhere(function($subQ) use ($variation) {
                                $subQ->where('city', 'LIKE', "%{$variation}%")
                                     ->orWhere('clinic_address', 'LIKE', "%{$variation}%");
                            });
                        }
                    }
                });
                
                // Also try a simpler direct search as fallback
                \Log::info('Testing direct city search', [
                    'city_field' => DoctorProfile::where('city', 'LIKE', "%{$city}%")->count(),
                    'address_field' => DoctorProfile::where('clinic_address', 'LIKE', "%{$city}%")->count(),
                ]);
            }
            
            // Filter by area - also search in clinic_address
            if ($request->has('area') && !empty($request->input('area'))) {
                $area = trim($request->input('area'));
                $query->where(function ($q) use ($area) {
                    $q->where('area', 'LIKE', "%{$area}%")
                      ->orWhere('clinic_address', 'LIKE', "%{$area}%");
                });
            }
            
            // Filter online doctors
            if ($request->has('online_only')) {
                $onlineOnly = $request->boolean('online_only');
                if ($onlineOnly) {
                    $query->where('works_online', true);
                }
            }

            // Log the query for debugging
            \Log::info('Doctor search query', [
                'params' => $request->all(),
                'sql' => $query->toSql(),
                'bindings' => $query->getBindings(),
            ]);

            // Get total count before pagination for debugging
            $totalCount = $query->count();
            \Log::info('Total doctors matching criteria (before pagination): ' . $totalCount);
            
            // Debug: Test each filter separately
            if ($totalCount === 0) {
                $baseQuery = DoctorProfile::with('user:id,first_name,last_name,email,profile_picture');
                if ($request->has('verified_only')) {
                    $verifiedOnly = $request->boolean('verified_only');
                    if (!$verifiedOnly) {
                        // Don't filter
                    } else {
                        $baseQuery->where('verification_status', 'verified');
                    }
                } else {
                    $baseQuery->where('verification_status', 'verified');
                }
                $baseCount = $baseQuery->count();
                \Log::info('Doctors without location/specialization filters: ' . $baseCount);
                
                // Test city search directly
                if ($request->has('city')) {
                    $testCity = DoctorProfile::where('city', 'LIKE', '%' . $request->input('city') . '%')
                        ->orWhere('clinic_address', 'LIKE', '%' . $request->input('city') . '%')
                        ->count();
                    \Log::info('Direct city search test (simple LIKE): ' . $testCity);
                }
            }

            $doctors = $query->orderBy('created_at', 'desc')
                ->paginate($request->input('per_page', 15));

            // Log results for debugging
            \Log::info('Doctor search results', [
                'total' => $doctors->total(),
                'count' => count($doctors->items()),
                'current_page' => $doctors->currentPage(),
            ]);
            
            // If no results, log all doctors for debugging
            if ($doctors->total() === 0) {
                $allDoctors = DoctorProfile::select('id', 'user_id', 'city', 'area', 'clinic_address', 'verification_status', 'specialization')
                    ->get();
                \Log::warning('No doctors found! All doctors in database:', $allDoctors->toArray());
                
                // Also test query without filters
                $testQuery = DoctorProfile::with('user:id,first_name,last_name,email,profile_picture');
                if ($request->has('verified_only')) {
                    $verifiedOnly = $request->boolean('verified_only');
                    if (!$verifiedOnly) {
                        // Don't filter by verification status
                    } else {
                        $testQuery->where('verification_status', 'verified');
                    }
                } else {
                    $testQuery->where('verification_status', 'verified');
                }
                $testCount = $testQuery->count();
                \Log::info('Total doctors without location filters: ' . $testCount);
            }

            return response()->json([
                'status' => 'success',
                'data' => [
                    'doctors' => $doctors->items(),
                    'pagination' => [
                        'current_page' => $doctors->currentPage(),
                        'last_page' => $doctors->lastPage(),
                        'per_page' => $doctors->perPage(),
                        'total' => $doctors->total(),
                    ]
                ]
            ], 200);

        } catch (\Exception $e) {
            Log::error('Failed to search doctors: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to search doctors: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get public doctor profile
     */
    public function getPublicProfile($id)
    {
        try {
            $profile = DoctorProfile::with('user:id,first_name,last_name,email,profile_picture')
                ->where('user_id', $id)
                ->where('verification_status', 'verified')
                ->firstOrFail();

            // Return limited fields for public view
            return response()->json([
                'status' => 'success',
                'data' => [
                    'id' => $profile->id,
                    'name' => $profile->full_name,
                    'specialization' => $profile->specialization,
                    'bio' => $profile->bio,
                    'clinic_name' => $profile->clinic_name,
                    'clinic_address' => $profile->clinic_address,
                    'clinic_phone' => $profile->clinic_phone,
                    'consultation_fee' => $profile->consultation_fee,
                    'languages' => $profile->languages,
                    'office_hours' => $profile->office_hours,
                    'years_of_experience' => $profile->years_of_experience,
                    'profile_picture' => $profile->user->profile_picture ?? null,
                ]
            ], 200);

        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Doctor profile not found'
            ], 404);
        } catch (\Exception $e) {
            Log::error('Failed to get public doctor profile: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to get doctor profile: ' . $e->getMessage()
            ], 500);
        }
    }
}
