<?php

namespace App\Http\Controllers;

use App\Models\Prescription;
use App\Models\DoctorPatientRelationship;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Validator;
use Carbon\Carbon;

class PrescriptionController extends Controller
{
    /**
     * Create prescription
     */
    public function store(Request $request)
    {
        try {
            $request->validate([
                'patient_id' => 'required|exists:users,id',
                'medications' => 'required|array|min:1',
                'medications.*.name' => 'required|string|max:255',
                'medications.*.dosage' => 'required|string|max:100',
                'medications.*.unit' => 'required|string|max:50',
                'medications.*.frequency' => 'required|string|max:255',
                'medications.*.duration' => 'required|string|max:255',
                'medications.*.quantity' => 'nullable|string|max:255',
                'medications.*.instructions' => 'nullable|string|max:500',
                'instructions' => 'nullable|string',
                'notes' => 'nullable|string',
                'valid_until' => 'nullable|date|after:today',
            ]);

            $doctor = $request->user();

            if (!$doctor->isDoctor()) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Only doctors can create prescriptions'
                ], 403);
            }

            $patientId = $request->input('patient_id');

            // Check active connection
            $relationship = DoctorPatientRelationship::where('doctor_id', $doctor->id)
                ->where('patient_id', $patientId)
                ->where('status', 'active')
                ->first();

            if (!$relationship) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'You must have an active connection with this patient'
                ], 403);
            }

            $prescription = Prescription::create([
                'doctor_id' => $doctor->id,
                'patient_id' => $patientId,
                'medications' => $request->input('medications'),
                'instructions' => $request->input('instructions'),
                'notes' => $request->input('notes'),
                'prescription_date' => $request->input('prescription_date', now()->toDateString()),
                'valid_until' => $request->input('valid_until'),
                'status' => 'active',
                'digital_signature' => $doctor->first_name . ' ' . $doctor->last_name,
            ]);

            $prescription->load(['doctor:id,first_name,last_name', 'patient:id,first_name,last_name']);

            return response()->json([
                'status' => 'success',
                'message' => 'Prescription created successfully',
                'data' => $prescription
            ], 201);

        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validation failed',
                'errors' => $e->errors()
            ], 422);
        } catch (\Exception $e) {
            Log::error('Failed to create prescription: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to create prescription: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get prescriptions
     */
    public function index(Request $request)
    {
        try {
            $user = $request->user();

            if ($user->isDoctor()) {
                $query = Prescription::where('doctor_id', $user->id);
            } else {
                $query = Prescription::where('patient_id', $user->id);
            }

            // Filters
            if ($request->has('status')) {
                $query->where('status', $request->input('status'));
            }

            if ($request->has('patient_id') && $user->isDoctor()) {
                $query->where('patient_id', $request->input('patient_id'));
            }

            if ($request->has('date_from')) {
                $query->where('prescription_date', '>=', $request->input('date_from'));
            }

            if ($request->has('date_to')) {
                $query->where('prescription_date', '<=', $request->input('date_to'));
            }

            $prescriptions = $query->with(['doctor:id,first_name,last_name', 'patient:id,first_name,last_name'])
                ->orderBy('prescription_date', 'desc')
                ->paginate($request->input('per_page', 15));

            return response()->json([
                'status' => 'success',
                'data' => [
                    'prescriptions' => $prescriptions->items(),
                    'pagination' => [
                        'current_page' => $prescriptions->currentPage(),
                        'last_page' => $prescriptions->lastPage(),
                        'per_page' => $prescriptions->perPage(),
                        'total' => $prescriptions->total(),
                    ]
                ]
            ], 200);

        } catch (\Exception $e) {
            Log::error('Failed to get prescriptions: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to get prescriptions: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get specific prescription
     */
    public function show(Request $request, $id)
    {
        try {
            $user = $request->user();
            $prescription = Prescription::findOrFail($id);

            // Check user is doctor or patient in prescription
            if ($prescription->doctor_id !== $user->id && $prescription->patient_id !== $user->id) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Unauthorized'
                ], 403);
            }

            $prescription->load(['doctor:id,first_name,last_name,email', 'patient:id,first_name,last_name,email']);

            return response()->json([
                'status' => 'success',
                'data' => $prescription
            ], 200);

        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Prescription not found'
            ], 404);
        } catch (\Exception $e) {
            Log::error('Failed to get prescription: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to get prescription: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Update prescription
     */
    public function update(Request $request, $id)
    {
        try {
            $request->validate([
                'medications' => 'sometimes|array|min:1',
                'medications.*.name' => 'required|string|max:255',
                'medications.*.dosage' => 'required|string|max:100',
                'medications.*.unit' => 'required|string|max:50',
                'medications.*.frequency' => 'required|string|max:255',
                'medications.*.duration' => 'required|string|max:255',
                'medications.*.quantity' => 'nullable|string|max:255',
                'medications.*.instructions' => 'nullable|string|max:500',
                'instructions' => 'nullable|string',
                'notes' => 'nullable|string',
                'valid_until' => 'nullable|date|after:today',
            ]);

            $doctor = $request->user();
            $prescription = Prescription::findOrFail($id);

            // Check user is doctor
            if ($prescription->doctor_id !== $doctor->id) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Only the prescribing doctor can update this prescription'
                ], 403);
            }

            if ($prescription->status !== 'active') {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Can only update active prescriptions'
                ], 400);
            }

            $prescription->update($request->only([
                'medications', 'instructions', 'notes', 'valid_until'
            ]));

            $prescription->load(['doctor:id,first_name,last_name', 'patient:id,first_name,last_name']);

            return response()->json([
                'status' => 'success',
                'message' => 'Prescription updated successfully',
                'data' => $prescription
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
                'message' => 'Prescription not found'
            ], 404);
        } catch (\Exception $e) {
            Log::error('Failed to update prescription: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to update prescription: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Cancel prescription
     */
    public function destroy(Request $request, $id)
    {
        try {
            $doctor = $request->user();
            $prescription = Prescription::findOrFail($id);

            // Check user is doctor
            if ($prescription->doctor_id !== $doctor->id) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Only the prescribing doctor can cancel this prescription'
                ], 403);
            }

            $prescription->update([
                'status' => 'cancelled'
            ]);

            return response()->json([
                'status' => 'success',
                'message' => 'Prescription cancelled successfully'
            ], 200);

        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Prescription not found'
            ], 404);
        } catch (\Exception $e) {
            Log::error('Failed to cancel prescription: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to cancel prescription: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get prescriptions for specific patient
     */
    public function getPatientPrescriptions(Request $request, $patientId)
    {
        try {
            $doctor = $request->user();

            if (!$doctor->isDoctor()) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Only doctors can view patient prescriptions'
                ], 403);
            }

            // Check active connection
            $relationship = DoctorPatientRelationship::where('doctor_id', $doctor->id)
                ->where('patient_id', $patientId)
                ->where('status', 'active')
                ->first();

            if (!$relationship) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'You must have an active connection with this patient'
                ], 403);
            }

            $prescriptions = Prescription::where('patient_id', $patientId)
                ->with(['doctor:id,first_name,last_name', 'patient:id,first_name,last_name'])
                ->orderBy('prescription_date', 'desc')
                ->paginate($request->input('per_page', 15));

            return response()->json([
                'status' => 'success',
                'data' => [
                    'prescriptions' => $prescriptions->items(),
                    'pagination' => [
                        'current_page' => $prescriptions->currentPage(),
                        'last_page' => $prescriptions->lastPage(),
                        'per_page' => $prescriptions->perPage(),
                        'total' => $prescriptions->total(),
                    ]
                ]
            ], 200);

        } catch (\Exception $e) {
            Log::error('Failed to get patient prescriptions: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to get patient prescriptions: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Request prescription refill
     */
    public function refill(Request $request, $id)
    {
        try {
            $patient = $request->user();
            $prescription = Prescription::findOrFail($id);

            // Check user is patient
            if ($prescription->patient_id !== $patient->id) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Only the patient can request refills'
                ], 403);
            }

            if ($prescription->status !== 'active') {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Can only request refills for active prescriptions'
                ], 400);
            }

            // For now, just add a note. In future, could create refill_requests table
            $notes = $prescription->notes ?? '';
            $refillNote = "\n[Refill Requested: " . now()->format('Y-m-d H:i:s') . "]";
            $prescription->update([
                'notes' => $notes . $refillNote
            ]);

            // TODO: Send notification to doctor

            return response()->json([
                'status' => 'success',
                'message' => 'Refill request sent to doctor'
            ], 200);

        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Prescription not found'
            ], 404);
        } catch (\Exception $e) {
            Log::error('Failed to request refill: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to request refill: ' . $e->getMessage()
            ], 500);
        }
    }
}
