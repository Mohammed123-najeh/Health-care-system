<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;
use App\Models\DoctorPatientRelationship;

class EnsureDoctorPatientConnection
{
    /**
     * Handle an incoming request.
     *
     * @param  \Closure(\Illuminate\Http\Request): (\Symfony\Component\HttpFoundation\Response)  $next
     */
    public function handle(Request $request, Closure $next, string $requiredPermission = 'full_access'): Response
    {
        $user = $request->user();

        if (!$user || !$user->isDoctor()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Unauthorized. Doctor access required.'
            ], 403);
        }

        // Get patientId from route parameter
        $patientId = $request->route('patientId');

        if (!$patientId) {
            return response()->json([
                'status' => 'error',
                'message' => 'Patient ID is required'
            ], 400);
        }

        // Check if active connection exists
        $relationship = DoctorPatientRelationship::where('doctor_id', $user->id)
            ->where('patient_id', $patientId)
            ->where('status', 'active')
            ->first();

        if (!$relationship) {
            return response()->json([
                'status' => 'error',
                'message' => 'No active connection with this patient'
            ], 403);
        }

        // Check permissions
        if (!$relationship->canAccess($requiredPermission)) {
            return response()->json([
                'status' => 'error',
                'message' => 'Insufficient permissions to access this data'
            ], 403);
        }

        // Store relationship in request for use in controllers
        $request->merge(['doctor_patient_relationship' => $relationship]);

        return $next($request);
    }
}
