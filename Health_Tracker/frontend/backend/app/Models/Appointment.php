<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Carbon\Carbon;

class Appointment extends Model
{
    use HasFactory;

    protected $fillable = [
        'doctor_id',
        'patient_id',
        'appointment_date',
        'appointment_time',
        'duration',
        'type',
        'reason',
        'notes',
        'status',
        'reminder_sent',
        'reminder_sent_at',
        'cancelled_at',
        'cancellation_reason',
    ];

    protected $casts = [
        'appointment_date' => 'date',
        'reminder_sent' => 'boolean',
        'reminder_sent_at' => 'datetime',
        'cancelled_at' => 'datetime',
    ];

    /**
     * Get the doctor for the appointment.
     */
    public function doctor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'doctor_id');
    }

    /**
     * Get the patient for the appointment.
     */
    public function patient(): BelongsTo
    {
        return $this->belongsTo(User::class, 'patient_id');
    }

    /**
     * Scope a query to only include upcoming appointments.
     */
    public function scopeUpcoming($query)
    {
        return $query->where('appointment_date', '>=', today())
            ->whereIn('status', ['pending', 'confirmed']);
    }

    /**
     * Scope a query to only include past appointments.
     */
    public function scopePast($query)
    {
        return $query->where(function ($q) {
            $q->where('appointment_date', '<', today())
              ->orWhere(function ($q2) {
                  $q2->where('appointment_date', '=', today())
                     ->whereRaw('TIME(appointment_time) < TIME(NOW())');
              });
        });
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
     * Scope a query to filter by status.
     */
    public function scopeByStatus($query, $status)
    {
        return $query->where('status', $status);
    }

    /**
     * Scope a query to filter by date.
     */
    public function scopeOnDate($query, $date)
    {
        return $query->where('appointment_date', $date);
    }

    /**
     * Check if appointment is upcoming.
     */
    public function isUpcoming(): bool
    {
        $timeStr = is_string($this->appointment_time) ? $this->appointment_time : $this->appointment_time;
        $appointmentDateTime = Carbon::parse($this->appointment_date->format('Y-m-d') . ' ' . $timeStr);
        return $appointmentDateTime->isFuture() && in_array($this->status, ['pending', 'confirmed']);
    }

    /**
     * Check if appointment is past.
     */
    public function isPast(): bool
    {
        $timeStr = is_string($this->appointment_time) ? $this->appointment_time : $this->appointment_time;
        $appointmentDateTime = Carbon::parse($this->appointment_date->format('Y-m-d') . ' ' . $timeStr);
        return $appointmentDateTime->isPast();
    }

    /**
     * Check if appointment has conflict with another appointment.
     */
    public function hasConflict($date, $time, $duration): bool
    {
        if ($this->doctor_id && $this->appointment_date->format('Y-m-d') === $date) {
            $timeStr = is_string($this->appointment_time) ? $this->appointment_time : $this->appointment_time;
            $existingStart = Carbon::parse($this->appointment_date->format('Y-m-d') . ' ' . $timeStr);
            $existingEnd = $existingStart->copy()->addMinutes($this->duration);
            
            $newStart = Carbon::parse($date . ' ' . $time);
            $newEnd = $newStart->copy()->addMinutes($duration);
            
            // Check if time ranges overlap
            return $newStart->lt($existingEnd) && $newEnd->gt($existingStart);
        }
        
        return false;
    }
}
