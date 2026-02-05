<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\Relations\HasMany;

class User extends Authenticatable
{
    /** @use HasFactory<\Database\Factories\UserFactory> */
    use HasFactory, Notifiable, HasApiTokens;

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'first_name',
        'last_name',
        'phone_number',
        'email',
        'password',
        'google_id',
        'profile_picture',
        'role',
        'is_active',
        'last_login_at',
        'suspended_at',
        'suspended_reason',
    ];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'is_active' => 'boolean',
            'last_login_at' => 'datetime',
            'suspended_at' => 'datetime',
        ];
    }

    /**
     * Get the user's profile
     * 
     * @return HasOne
     */
    public function profile(): HasOne
    {
        return $this->hasOne(UserProfile::class);
    }

    /**
     * Get the user's medications
     * 
     * @return HasMany
     */
    public function medications(): HasMany
    {
        return $this->hasMany(Medication::class);
    }

    /**
     * Get the user's medication logs
     * 
     * @return HasMany
     */
    public function medicationLogs(): HasMany
    {
        return $this->hasMany(MedicationLog::class);
    }

    /**
     * Get users that this user follows
     * 
     * @return HasMany
     */
    public function following(): HasMany
    {
        return $this->hasMany(UserFollow::class, 'follower_id');
    }

    /**
     * Get users that follow this user
     * 
     * @return HasMany
     */
    public function followers(): HasMany
    {
        return $this->hasMany(UserFollow::class, 'following_id');
    }

    /**
     * Get messages sent by this user
     * 
     * @return HasMany
     */
    public function sentMessages(): HasMany
    {
        return $this->hasMany(UserMessage::class, 'sender_id');
    }

    /**
     * Get messages received by this user
     * 
     * @return HasMany
     */
    public function receivedMessages(): HasMany
    {
        return $this->hasMany(UserMessage::class, 'receiver_id');
    }

    /**
     * Get the user's doctor visits
     * 
     * @return HasMany
     */
    public function doctorVisits(): HasMany
    {
        return $this->hasMany(DoctorVisit::class);
    }

    /**
     * Get the user's lab reports
     * 
     * @return HasMany
     */
    public function labReports(): HasMany
    {
        return $this->hasMany(LabReport::class);
    }

    /**
     * Get the user's conversation sessions
     * 
     * @return HasMany
     */
    public function conversationSessions(): HasMany
    {
        return $this->hasMany(ConversationSession::class);
    }

    /**
     * Get the user's doctor profile
     * 
     * @return HasOne
     */
    public function doctorProfile(): HasOne
    {
        return $this->hasOne(DoctorProfile::class);
    }

    /**
     * Get doctor-patient relationships where this user is the doctor
     * 
     * @return HasMany
     */
    public function doctorPatients(): HasMany
    {
        return $this->hasMany(DoctorPatientRelationship::class, 'doctor_id');
    }

    /**
     * Get doctor-patient relationships where this user is the patient
     * 
     * @return HasMany
     */
    public function patientDoctors(): HasMany
    {
        return $this->hasMany(DoctorPatientRelationship::class, 'patient_id');
    }

    /**
     * Get user's notifications
     * 
     * @return HasMany
     */
    public function notifications(): HasMany
    {
        return $this->hasMany(Notification::class);
    }

    /**
     * Get prescriptions where this user is the doctor
     * 
     * @return HasMany
     */
    public function prescriptionsAsDoctor(): HasMany
    {
        return $this->hasMany(Prescription::class, 'doctor_id');
    }

    /**
     * Get prescriptions where this user is the patient
     * 
     * @return HasMany
     */
    public function prescriptionsAsPatient(): HasMany
    {
        return $this->hasMany(Prescription::class, 'patient_id');
    }

    /**
     * Get appointments where this user is the doctor
     * 
     * @return HasMany
     */
    public function appointmentsAsDoctor(): HasMany
    {
        return $this->hasMany(Appointment::class, 'doctor_id');
    }

    /**
     * Get appointments where this user is the patient
     * 
     * @return HasMany
     */
    public function appointmentsAsPatient(): HasMany
    {
        return $this->hasMany(Appointment::class, 'patient_id');
    }

    /**
     * Check if user follows another user
     */
    public function isFollowing($userId): bool
    {
        return $this->following()->where('following_id', $userId)->exists();
    }

    /**
     * Check if user is followed by another user
     */
    public function isFollowedBy($userId): bool
    {
        return $this->followers()->where('follower_id', $userId)->exists();
    }

    /**
     * Check if user is an admin
     */
    public function isAdmin(): bool
    {
        return $this->role === 'admin';
    }

    /**
     * Check if user is a doctor
     */
    public function isDoctor(): bool
    {
        return $this->role === 'doctor';
    }

    /**
     * Check if user is active
     */
    public function isActive(): bool
    {
        return $this->is_active === true;
    }

    /**
     * Check if user is suspended
     */
    public function isSuspended(): bool
    {
        return !is_null($this->suspended_at);
    }

    /**
     * Get active connected patients (for doctors)
     * 
     * @return \Illuminate\Database\Eloquent\Collection
     */
    public function connectedPatients()
    {
        return $this->doctorPatients()
            ->where('status', 'active')
            ->with('patient')
            ->get()
            ->pluck('patient');
    }

    /**
     * Get active connected doctors (for patients)
     * 
     * @return \Illuminate\Database\Eloquent\Collection
     */
    public function connectedDoctors()
    {
        return $this->patientDoctors()
            ->where('status', 'active')
            ->with('doctor')
            ->get()
            ->pluck('doctor');
    }

    /**
     * Check if user has active connection with another user
     */
    public function hasConnectionWith($userId): bool
    {
        if ($this->isDoctor()) {
            return $this->doctorPatients()
                ->where('patient_id', $userId)
                ->where('status', 'active')
                ->exists();
        } elseif ($this->role === 'user') {
            return $this->patientDoctors()
                ->where('doctor_id', $userId)
                ->where('status', 'active')
                ->exists();
        }
        
        return false;
    }
}