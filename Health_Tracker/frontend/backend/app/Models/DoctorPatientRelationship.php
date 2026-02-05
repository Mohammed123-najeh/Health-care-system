<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class DoctorPatientRelationship extends Model
{
    use HasFactory;

    protected $fillable = [
        'doctor_id',
        'patient_id',
        'status',
        'requested_by',
        'permissions',
        'connection_notes',
        'connected_at',
        'revoked_at',
        'revoked_reason',
    ];

    protected $casts = [
        'connected_at' => 'datetime',
        'revoked_at' => 'datetime',
    ];

    /**
     * Get the doctor user.
     */
    public function doctor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'doctor_id');
    }

    /**
     * Get the patient user.
     */
    public function patient(): BelongsTo
    {
        return $this->belongsTo(User::class, 'patient_id');
    }

    /**
     * Scope a query to only include active relationships.
     */
    public function scopeActive($query)
    {
        return $query->where('status', 'active');
    }

    /**
     * Scope a query to only include pending relationships.
     */
    public function scopePending($query)
    {
        return $query->where('status', 'pending');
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
     * Check if relationship is active.
     */
    public function isActive(): bool
    {
        return $this->status === 'active';
    }

    /**
     * Check if relationship can access with given permission level.
     */
    public function canAccess(string $permissionLevel): bool
    {
        if (!$this->isActive()) {
            return false;
        }

        $permissionHierarchy = [
            'emergency_only' => 1,
            'limited_access' => 2,
            'full_access' => 3,
        ];

        $requiredLevel = $permissionHierarchy[$permissionLevel] ?? 0;
        $currentLevel = $permissionHierarchy[$this->permissions] ?? 0;

        return $currentLevel >= $requiredLevel;
    }
}
