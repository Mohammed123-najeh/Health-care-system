<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Medication extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'name',
        'dose',
        'unit',
        'purpose',
        'notes',
        'start_date',
        'end_date',
        'times_per_day',
        'active',
        'notifications_enabled',
    ];

    protected $casts = [
        'times_per_day' => 'array',
        'start_date' => 'date',
        'end_date' => 'date',
        'active' => 'boolean',
        'notifications_enabled' => 'boolean',
    ];

    /**
     * Get the user that owns the medication.
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Get the medication logs for the medication.
     */
    public function logs(): HasMany
    {
        return $this->hasMany(MedicationLog::class);
    }

    /**
     * Scope a query to only include active medications.
     */
    public function scopeActive($query)
    {
        return $query->where('active', true);
    }

    /**
     * Scope a query to filter medications for a date range.
     */
    public function scopeForDateRange($query, $startDate, $endDate)
    {
        return $query->where(function ($q) use ($startDate, $endDate) {
            $q->where('start_date', '<=', $endDate)
              ->where(function ($q2) use ($startDate) {
                  $q2->whereNull('end_date')
                     ->orWhere('end_date', '>=', $startDate);
              });
        });
    }

    /**
     * Check if medication is active on a specific date.
     */
    public function isActiveOnDate($date)
    {
        $date = is_string($date) ? \Carbon\Carbon::parse($date) : $date;
        
        if ($date->lt($this->start_date)) {
            return false;
        }
        
        if ($this->end_date && $date->gt($this->end_date)) {
            return false;
        }
        
        return $this->active;
    }
}

