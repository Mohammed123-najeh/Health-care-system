<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class DoctorProfile extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'license_number',
        'specialization',
        'years_of_experience',
        'medical_school',
        'board_certifications',
        'clinic_name',
        'clinic_address',
        'clinic_phone',
        'consultation_fee',
        'languages',
        'bio',
        'office_hours',
        'city',
        'area',
        'latitude',
        'longitude',
        'works_online',
        'work_schedule',
        'slot_duration',
        'advance_booking_days',
        'verification_status',
        'verified_at',
        'verified_by',
        'rejection_reason',
    ];

    protected $casts = [
        'specialization' => 'array',
        'board_certifications' => 'array',
        'languages' => 'array',
        'office_hours' => 'array',
        'work_schedule' => 'array',
        'consultation_fee' => 'decimal:2',
        'latitude' => 'decimal:8',
        'longitude' => 'decimal:8',
        'works_online' => 'boolean',
        'verified_at' => 'datetime',
    ];

    /**
     * Get the user that owns the doctor profile.
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Get the admin who verified this profile.
     */
    public function verifier(): BelongsTo
    {
        return $this->belongsTo(User::class, 'verified_by');
    }

    /**
     * Scope a query to only include verified doctors.
     */
    public function scopeVerified($query)
    {
        return $query->where('verification_status', 'verified');
    }

    /**
     * Scope a query to only include pending doctors.
     */
    public function scopePending($query)
    {
        return $query->where('verification_status', 'pending');
    }

    /**
     * Scope a query to only include rejected doctors.
     */
    public function scopeRejected($query)
    {
        return $query->where('verification_status', 'rejected');
    }

    /**
     * Get the full name from the user relationship.
     */
    public function getFullNameAttribute(): string
    {
        return $this->user ? $this->user->first_name . ' ' . $this->user->last_name : '';
    }

    /**
     * Check if profile is verified.
     */
    public function isVerified(): bool
    {
        return $this->verification_status === 'verified';
    }

    /**
     * Check if profile is pending.
     */
    public function isPending(): bool
    {
        return $this->verification_status === 'pending';
    }

    /**
     * Check if profile is rejected.
     */
    public function isRejected(): bool
    {
        return $this->verification_status === 'rejected';
    }
}
