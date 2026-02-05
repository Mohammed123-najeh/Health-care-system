<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class DoctorVisit extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'audio_url',
        'transcript',
        'transcript_with_diarization',
        'analysis_result',
        'summary',
        'diagnosis',
        'treatment',
        'medications_mentioned',
        'important_points',
        'status',
        'visit_date',
        'doctor_name',
        'clinic_name',
        'recorded_at',
        'transcribed_at',
        'analyzed_at',
    ];

    protected $casts = [
        'transcript_with_diarization' => 'array',
        'analysis_result' => 'array',
        'medications_mentioned' => 'array',
        'important_points' => 'array',
        'visit_date' => 'date',
        'recorded_at' => 'datetime',
        'transcribed_at' => 'datetime',
        'analyzed_at' => 'datetime',
    ];

    /**
     * Get the user that owns the doctor visit
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
