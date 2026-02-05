<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class MedicationAnalysis extends Model
{
    protected $fillable = [
        'user_id',
        'image_url',
        'summary',
        'analysis',
        'medications',
        'recommendations',
    ];

    protected $casts = [
        'analysis' => 'array',
        'medications' => 'array',
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
