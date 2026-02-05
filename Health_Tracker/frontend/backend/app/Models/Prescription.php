<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Prescription extends Model
{
    use HasFactory;

    protected $fillable = [
        'doctor_id',
        'patient_id',
        'medications',
        'instructions',
        'notes',
        'prescription_date',
        'valid_until',
        'status',
        'digital_signature',
    ];

    protected $casts = [
        'medications' => 'array',
        'prescription_date' => 'date',
        'valid_until' => 'date',
    ];

    /**
     * Get the doctor who created the prescription.
     */
    public function doctor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'doctor_id');
    }

    /**
     * Get the patient for whom the prescription is.
     */
    public function patient(): BelongsTo
    {
        return $this->belongsTo(User::class, 'patient_id');
    }

    /**
     * Scope a query to only include active prescriptions.
     */
    public function scopeActive($query)
    {
        return $query->where('status', 'active');
    }

    /**
     * Scope a query to filter by doctor.
     */
    public function scopeForDoctor($query, $doctorId)
    {
        return $query->where('doctor_id', $doctorId);
    }

    /**
     * Scope a query to filter by patient.
     */
    public function scopeForPatient($query, $patientId)
    {
        return $query->where('patient_id', $patientId);
    }

    /**
     * Scope a query to get recent prescriptions.
     */
    public function scopeRecent($query, $days = 30)
    {
        return $query->where('prescription_date', '>=', now()->subDays($days));
    }
}
