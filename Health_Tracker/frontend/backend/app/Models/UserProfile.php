<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

class UserProfile extends Model
{
    use HasFactory;

    
    protected $fillable = [
        'user_id',
        'gender',
        'phone_number',  // Changed from phone_e164
        'date_of_birth',
        'blood_type',
        'height',
        'weight',
        'allergies',  // Changed from allergy_notes
        'family_history',  // Changed from family_history_notes
        'medical_conditions',  // Changed from medical_condition_notes
        'emergency_contacts',  // JSON array of relatives with name, phone, email
    ];
    // Attribute casting
    protected $casts = [
        'date_of_birth' => 'date',     // Carbon date
        'height'     => 'integer',
        'weight'     => 'decimal:2',
        'emergency_contacts' => 'array',  // Cast JSON to array
    ];

    // Relations
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    // Computed attribute (example): age
    protected $appends = ['age'];
    public function getAgeAttribute(): ?int
    {
        return $this->date_of_birth
            ? Carbon::parse($this->date_of_birth)->age
            : null;
    }

}
