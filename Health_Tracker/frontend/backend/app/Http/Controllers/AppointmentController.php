<?php

namespace App\Http\Controllers;

use App\Models\Appointment;
use App\Models\DoctorProfile;
use App\Models\DoctorPatientRelationship;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Carbon\Carbon;

class AppointmentController extends Controller
{
    /**
     * Check for appointment conflicts
     */
    private function hasConflict($doctorId, $date, $time, $duration, $excludeId = null)
    {
        $newStart = Carbon::parse($date . ' ' . $time);
        $newEnd = $newStart->copy()->addMinutes($duration);

        $existingAppointments = Appointment::where('doctor_id', $doctorId)
            ->where('appointment_date', $date)
            ->whereIn('status', ['pending', 'confirmed']);

        if ($excludeId) {
            $existingAppointments->where('id', '!=', $excludeId);
        }

        $conflicts = $existingAppointments->get()->filter(function ($apt) use ($newStart, $newEnd) {
            $timeStr = is_string($apt->appointment_time) ? $apt->appointment_time : $apt->appointment_time;
            $existingStart = Carbon::parse($apt->appointment_date->format('Y-m-d') . ' ' . $timeStr);
            $existingEnd = $existingStart->copy()->addMinutes($apt->duration);

            // Check if time ranges overlap
            return $newStart->lt($existingEnd) && $newEnd->gt($existingStart);
        });

        return $conflicts->count() > 0;
    }

    /**
     * Create appointment request
     */
    public function store(Request $request)
    {
        try {
            $request->validate([
                'doctor_id' => 'required|exists:users,id',
                'appointment_date' => 'required|date|after_or_equal:today',
                'appointment_time' => 'required|date_format:H:i',
                'duration' => 'nullable|integer|min:15|max:240',
                'type' => 'nullable|in:in_person,video,phone',
                'reason' => 'nullable|string|max:500',
                'notes' => 'nullable|string|max:1000',
            ]);

            $patient = $request->user();

            // Only allow patients (non-doctors) to create appointments
            // This handles cases where role might be null, empty, or 'user'
            if ($patient->isDoctor()) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Only patients can create appointment requests'
                ], 403);
            }

            $doctorId = $request->input('doctor_id');
            $doctor = \App\Models\User::findOrFail($doctorId);

            if (!$doctor->isDoctor()) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Invalid doctor ID'
                ], 400);
            }

            // Check active connection
            $relationship = DoctorPatientRelationship::where('doctor_id', $doctorId)
                ->where('patient_id', $patient->id)
                ->where('status', 'active')
                ->first();

            if (!$relationship) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'You must have an active connection with this doctor'
                ], 403);
            }

            $date = $request->input('appointment_date');
            $time = $request->input('appointment_time');
            $duration = $request->input('duration', 30);

            // Check doctor availability (no conflicts)
            if ($this->hasConflict($doctorId, $date, $time, $duration)) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Doctor is not available at this time. Please choose another time slot.'
                ], 400);
            }

            $appointment = Appointment::create([
                'doctor_id' => $doctorId,
                'patient_id' => $patient->id,
                'appointment_date' => $date,
                'appointment_time' => $time, // Store as time string (H:i)
                'duration' => $duration,
                'type' => $request->input('type', 'in_person'),
                'reason' => $request->input('reason'),
                'notes' => $request->input('notes'),
                'status' => 'pending',
            ]);

            $appointment->load(['doctor:id,first_name,last_name', 'patient:id,first_name,last_name']);

            // TODO: Send notification to doctor

            return response()->json([
                'status' => 'success',
                'message' => 'Appointment request created successfully',
                'data' => $appointment
            ], 201);

        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validation failed',
                'errors' => $e->errors()
            ], 422);
        } catch (\Exception $e) {
            Log::error('Failed to create appointment: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to create appointment: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get appointments
     */
    public function index(Request $request)
    {
        try {
            $user = $request->user();

            if ($user->isDoctor()) {
                $query = Appointment::where('doctor_id', $user->id);
            } else {
                $query = Appointment::where('patient_id', $user->id);
            }

            // Filters
            if ($request->has('status')) {
                $query->where('status', $request->input('status'));
            }

            if ($request->has('date_from')) {
                $query->where('appointment_date', '>=', $request->input('date_from'));
            }

            if ($request->has('date_to')) {
                $query->where('appointment_date', '<=', $request->input('date_to'));
            }

            if ($request->has('upcoming_only') && $request->boolean('upcoming_only')) {
                $query->upcoming();
            }

            $appointments = $query->with(['doctor:id,first_name,last_name,profile_picture', 'patient:id,first_name,last_name,profile_picture'])
                ->orderBy('appointment_date', 'asc')
                ->orderBy('appointment_time', 'asc')
                ->paginate($request->input('per_page', 15));

            return response()->json([
                'status' => 'success',
                'data' => [
                    'appointments' => $appointments->items(),
                    'pagination' => [
                        'current_page' => $appointments->currentPage(),
                        'last_page' => $appointments->lastPage(),
                        'per_page' => $appointments->perPage(),
                        'total' => $appointments->total(),
                    ]
                ]
            ], 200);

        } catch (\Exception $e) {
            Log::error('Failed to get appointments: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to get appointments: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get specific appointment
     */
    public function show(Request $request, $id)
    {
        try {
            $user = $request->user();
            $appointment = Appointment::findOrFail($id);

            // Check user is doctor or patient in appointment
            if ($appointment->doctor_id !== $user->id && $appointment->patient_id !== $user->id) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Unauthorized'
                ], 403);
            }

            $appointment->load([
                'doctor:id,first_name,last_name,email,profile_picture',
                'doctor.doctorProfile:id,user_id,clinic_name,clinic_address,clinic_phone',
                'patient:id,first_name,last_name,email,profile_picture'
            ]);

            return response()->json([
                'status' => 'success',
                'data' => $appointment
            ], 200);

        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Appointment not found'
            ], 404);
        } catch (\Exception $e) {
            Log::error('Failed to get appointment: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to get appointment: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Update appointment
     */
    public function update(Request $request, $id)
    {
        try {
            $request->validate([
                'appointment_date' => 'sometimes|date|after_or_equal:today',
                'appointment_time' => 'sometimes|date_format:H:i',
                'duration' => 'nullable|integer|min:15|max:240',
                'type' => 'nullable|in:in_person,video,phone',
                'reason' => 'nullable|string|max:500',
                'notes' => 'nullable|string|max:1000',
            ]);

            $user = $request->user();
            $appointment = Appointment::findOrFail($id);

            // Check user is doctor or patient
            if ($appointment->doctor_id !== $user->id && $appointment->patient_id !== $user->id) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Unauthorized'
                ], 403);
            }

            if (!in_array($appointment->status, ['pending', 'confirmed'])) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Can only update pending or confirmed appointments'
                ], 400);
            }

            $date = $request->input('appointment_date', $appointment->appointment_date->format('Y-m-d'));
            $time = $request->input('appointment_time', $appointment->appointment_time->format('H:i'));
            $duration = $request->input('duration', $appointment->duration);

            // Check no conflicts
            if ($this->hasConflict($appointment->doctor_id, $date, $time, $duration, $id)) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Doctor is not available at this time. Please choose another time slot.'
                ], 400);
            }

            $appointment->update([
                'appointment_date' => $date,
                'appointment_time' => $time, // Store as time string (H:i)
                'duration' => $duration,
                'type' => $request->input('type', $appointment->type),
                'reason' => $request->input('reason', $appointment->reason),
                'notes' => $request->input('notes', $appointment->notes),
            ]);

            $appointment->load(['doctor:id,first_name,last_name', 'patient:id,first_name,last_name']);

            // TODO: Notify other party

            return response()->json([
                'status' => 'success',
                'message' => 'Appointment updated successfully',
                'data' => $appointment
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
                'message' => 'Appointment not found'
            ], 404);
        } catch (\Exception $e) {
            Log::error('Failed to update appointment: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to update appointment: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Confirm appointment (doctor action)
     */
    public function confirm(Request $request, $id)
    {
        try {
            $doctor = $request->user();
            $appointment = Appointment::findOrFail($id);

            // Check user is doctor
            if ($appointment->doctor_id !== $doctor->id) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Only the doctor can confirm appointments'
                ], 403);
            }

            if ($appointment->status !== 'pending') {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Can only confirm pending appointments'
                ], 400);
            }

            $appointment->update([
                'status' => 'confirmed'
            ]);

            // TODO: Notify patient

            return response()->json([
                'status' => 'success',
                'message' => 'Appointment confirmed successfully',
                'data' => $appointment
            ], 200);

        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Appointment not found'
            ], 404);
        } catch (\Exception $e) {
            Log::error('Failed to confirm appointment: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to confirm appointment: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Cancel appointment
     */
    public function cancel(Request $request, $id)
    {
        try {
            $request->validate([
                'cancellation_reason' => 'nullable|string|max:500',
            ]);

            $user = $request->user();
            $appointment = Appointment::findOrFail($id);

            // Check user is doctor or patient
            if ($appointment->doctor_id !== $user->id && $appointment->patient_id !== $user->id) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Unauthorized'
                ], 403);
            }

            if ($appointment->status === 'completed') {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Cannot cancel completed appointments'
                ], 400);
            }

            $appointment->update([
                'status' => 'cancelled',
                'cancelled_at' => now(),
                'cancellation_reason' => $request->input('cancellation_reason'),
            ]);

            // TODO: Notify other party

            return response()->json([
                'status' => 'success',
                'message' => 'Appointment cancelled successfully'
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
                'message' => 'Appointment not found'
            ], 404);
        } catch (\Exception $e) {
            Log::error('Failed to cancel appointment: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to cancel appointment: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Mark appointment as completed (doctor action)
     */
    public function complete(Request $request, $id)
    {
        try {
            $doctor = $request->user();
            $appointment = Appointment::findOrFail($id);

            // Check user is doctor
            if ($appointment->doctor_id !== $doctor->id) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Only the doctor can mark appointments as completed'
                ], 403);
            }

            if ($appointment->status !== 'confirmed') {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Can only complete confirmed appointments'
                ], 400);
            }

            $appointment->update([
                'status' => 'completed'
            ]);

            return response()->json([
                'status' => 'success',
                'message' => 'Appointment marked as completed'
            ], 200);

        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Appointment not found'
            ], 404);
        } catch (\Exception $e) {
            Log::error('Failed to complete appointment: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to complete appointment: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get upcoming appointments
     */
    public function getUpcoming(Request $request)
    {
        try {
            $user = $request->user();

            if ($user->isDoctor()) {
                $query = Appointment::where('doctor_id', $user->id);
            } else {
                $query = Appointment::where('patient_id', $user->id);
            }

            $appointments = $query->upcoming()
                ->with(['doctor:id,first_name,last_name,profile_picture', 'patient:id,first_name,last_name,profile_picture'])
                ->orderBy('appointment_date', 'asc')
                ->orderBy('appointment_time', 'asc')
                ->paginate($request->input('per_page', 15));

            return response()->json([
                'status' => 'success',
                'data' => [
                    'appointments' => $appointments->items(),
                    'pagination' => [
                        'current_page' => $appointments->currentPage(),
                        'last_page' => $appointments->lastPage(),
                        'per_page' => $appointments->perPage(),
                        'total' => $appointments->total(),
                    ]
                ]
            ], 200);

        } catch (\Exception $e) {
            Log::error('Failed to get upcoming appointments: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to get upcoming appointments: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Set doctor availability
     */
    public function setAvailability(Request $request)
    {
        try {
            $request->validate([
                'availability' => 'required|array',
            ]);

            $doctor = $request->user();

            if (!$doctor->isDoctor()) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Only doctors can set availability'
                ], 403);
            }

            $profile = $doctor->doctorProfile;

            if (!$profile) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Doctor profile not found. Please complete your profile first.'
                ], 404);
            }

            $profile->update([
                'work_schedule' => $request->input('availability'),
                'slot_duration' => $request->input('slot_duration', 30),
                'advance_booking_days' => $request->input('advance_booking_days', 30),
            ]);

            return response()->json([
                'status' => 'success',
                'message' => 'Availability updated successfully',
                'data' => [
                    'work_schedule' => $profile->work_schedule,
                    'slot_duration' => $profile->slot_duration,
                    'advance_booking_days' => $profile->advance_booking_days,
                ]
            ], 200);

        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validation failed',
                'errors' => $e->errors()
            ], 422);
        } catch (\Exception $e) {
            Log::error('Failed to set availability: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to set availability: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get doctor availability
     */
    public function getDoctorAvailability(Request $request, $doctorId)
    {
        try {
            $doctor = \App\Models\User::findOrFail($doctorId);

            if (!$doctor->isDoctor()) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Invalid doctor ID'
                ], 400);
            }

            $profile = $doctor->doctorProfile;

            if (!$profile) {
                return response()->json([
                    'status' => 'success',
                    'data' => [
                        'office_hours' => null,
                        'available_slots' => []
                    ]
                ], 200);
            }

            $workSchedule = $profile->work_schedule ?? [];
            $slotDuration = $profile->slot_duration ?? 30;

            // Calculate available time slots for specific date if provided
            $availableSlots = [];
            if ($request->has('date')) {
                $date = $request->input('date');
                $dayOfWeek = strtolower(Carbon::parse($date)->format('l')); // monday, tuesday, etc.

                if (isset($workSchedule[$dayOfWeek]) && $workSchedule[$dayOfWeek]['available']) {
                    $startTime = $workSchedule[$dayOfWeek]['start'] ?? '09:00';
                    $endTime = $workSchedule[$dayOfWeek]['end'] ?? '17:00';

                    // Get existing appointments for this date
                    $existingAppointments = Appointment::where('doctor_id', $doctorId)
                        ->where('appointment_date', $date)
                        ->whereIn('status', ['pending', 'confirmed'])
                        ->get()
                        ->map(function ($apt) {
                            $timeStr = is_string($apt->appointment_time) ? $apt->appointment_time : $apt->appointment_time;
                            return [
                                'start' => Carbon::parse($apt->appointment_date->format('Y-m-d') . ' ' . $timeStr),
                                'end' => Carbon::parse($apt->appointment_date->format('Y-m-d') . ' ' . $timeStr)->addMinutes($apt->duration)
                            ];
                        });

                    // Generate time slots
                    $current = Carbon::parse($date . ' ' . $startTime);
                    $end = Carbon::parse($date . ' ' . $endTime);

                    while ($current->lt($end)) {
                        $slotEnd = $current->copy()->addMinutes($slotDuration);
                        
                        // Check if slot conflicts with existing appointments
                        $hasConflict = $existingAppointments->contains(function ($apt) use ($current, $slotEnd) {
                            return $current->lt($apt['end']) && $slotEnd->gt($apt['start']);
                        });

                        if (!$hasConflict && $current->isFuture()) {
                            $availableSlots[] = $current->format('H:i');
                        }

                        $current->addMinutes($slotDuration);
                    }
                }
            }

            return response()->json([
                'status' => 'success',
                'data' => [
                    'work_schedule' => $workSchedule,
                    'slot_duration' => $slotDuration,
                    'advance_booking_days' => $profile->advance_booking_days ?? 30,
                    'available_slots' => $availableSlots,
                    'works_online' => $profile->works_online ?? false,
                ]
            ], 200);

        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Doctor not found'
            ], 404);
        } catch (\Exception $e) {
            Log::error('Failed to get doctor availability: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to get doctor availability: ' . $e->getMessage()
            ], 500);
        }
    }
}
