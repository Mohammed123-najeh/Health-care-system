<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class LabReport extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'original_file_url',
        'file_type',
        'file_size',
        'analysis_result',
        'simplified_summary',
        'recommendations',
        'status',
        'analyzed_at',
        'structured_analysis',
        'report_date',
        'document_type',
        'patient_friendly_summary',
        'doctor_notes',
    ];

    protected $casts = [
        'analysis_result' => 'array',
        'recommendations' => 'array',
        'structured_analysis' => 'array',
        'analyzed_at' => 'datetime',
        'report_date' => 'date',
        'file_size' => 'integer',
        'doctor_notes' => 'array',
    ];

    // Relationships
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    // Scopes
    public function scopeForUser($query, $userId)
    {
        return $query->where('user_id', $userId);
    }

    public function scopeByStatus($query, $status)
    {
        return $query->where('status', $status);
    }

    public function scopeCompleted($query)
    {
        return $query->where('status', 'completed');
    }

    public function scopePending($query)
    {
        return $query->where('status', 'pending');
    }

    public function scopeAnalyzing($query)
    {
        return $query->where('status', 'analyzing');
    }

    public function scopeFailed($query)
    {
        return $query->where('status', 'failed');
    }

    // Accessors
    public function getFileSizeFormattedAttribute()
    {
        $bytes = $this->file_size;
        $units = ['B', 'KB', 'MB', 'GB'];
        
        for ($i = 0; $bytes > 1024; $i++) {
            $bytes /= 1024;
        }
        
        return round($bytes, 2) . ' ' . $units[$i];
    }

    public function getStatusBadgeColorAttribute()
    {
        return match ($this->status) {
            'pending' => 'gray',
            'analyzing' => 'blue',
            'completed' => 'green',
            'failed' => 'red',
            default => 'gray',
        };
    }

    public function getStatusTextAttribute()
    {
        return match ($this->status) {
            'pending' => 'Pending Analysis',
            'analyzing' => 'Analyzing',
            'completed' => 'Analysis Complete',
            'failed' => 'Analysis Failed',
            default => 'Unknown',
        };
    }

    // Helper methods
    public function isCompleted(): bool
    {
        return $this->status === 'completed';
    }

    public function isPending(): bool
    {
        return $this->status === 'pending';
    }

    public function isAnalyzing(): bool
    {
        return $this->status === 'analyzing';
    }

    public function isFailed(): bool
    {
        return $this->status === 'failed';
    }

    public function hasAnalysis(): bool
    {
        return !is_null($this->analysis_result) && !is_null($this->simplified_summary);
    }

    public function hasRecommendations(): bool
    {
        return !is_null($this->recommendations) && is_array($this->recommendations) && count($this->recommendations) > 0;
    }

    // Structured Analysis Accessors
    public function getExtractedLabsAttribute(): array
    {
        return $this->structured_analysis['extracted_labs'] ?? [];
    }

    public function getVitalsAttribute(): array
    {
        return $this->structured_analysis['vitals'] ?? [];
    }

    public function getComparisonsAttribute(): array
    {
        return $this->structured_analysis['comparisons'] ?? [];
    }

    public function getColorCodedLabsAttribute(): array
    {
        $labs = $this->extracted_labs;
        $colorCodedLabs = [];

        foreach ($labs as $lab) {
            $flag = $lab['flag'] ?? 'unknown';
            $color = $this->getLabColor($flag);
            
            $colorCodedLabs[] = array_merge($lab, [
                'color' => $color,
                'status_color' => $this->getStatusColor($flag)
            ]);
        }

        return $colorCodedLabs;
    }

    public function getKeyFindingsAttribute(): array
    {
        return $this->structured_analysis['key_findings'] ?? [];
    }

    public function getNextToDiscussAttribute(): array
    {
        return $this->structured_analysis['next_to_discuss'] ?? [];
    }

    public function getDiagnosesMentionedAttribute(): array
    {
        return $this->structured_analysis['diagnoses_mentioned'] ?? [];
    }

    public function getMedicationsAttribute(): array
    {
        return $this->structured_analysis['medications'] ?? [];
    }

    // Helper methods for color coding
    private function getLabColor(string $flag): string
    {
        return match ($flag) {
            'normal' => '#10b981', // Green
            'low', 'high' => '#ef4444', // Red
            'unknown' => '#6b7280', // Gray
            default => '#6b7280',
        };
    }

    private function getStatusColor(string $flag): string
    {
        return match ($flag) {
            'normal' => 'success',
            'low', 'high' => 'danger',
            'unknown' => 'secondary',
            default => 'secondary',
        };
    }

    // Check if report has structured analysis
    public function hasStructuredAnalysis(): bool
    {
        return !is_null($this->structured_analysis) && 
               is_array($this->structured_analysis) && 
               !empty($this->structured_analysis);
    }

    // Get lab count
    public function getLabCountAttribute(): int
    {
        return count($this->extracted_labs);
    }

    // Get abnormal lab count
    public function getAbnormalLabCountAttribute(): int
    {
        return count(array_filter($this->extracted_labs, function($lab) {
            return in_array($lab['flag'] ?? '', ['low', 'high']);
        }));
    }

    // Get normal lab count
    public function getNormalLabCountAttribute(): int
    {
        return count(array_filter($this->extracted_labs, function($lab) {
            return ($lab['flag'] ?? '') === 'normal';
        }));
    }

    /**
     * Add a doctor note to the report
     */
    public function addDoctorNote($doctorId, $note): void
    {
        $notes = $this->doctor_notes ?? [];
        $notes[] = [
            'doctor_id' => $doctorId,
            'note' => $note,
            'created_at' => now()->toISOString(),
        ];
        $this->doctor_notes = $notes;
        $this->save();
    }
}
