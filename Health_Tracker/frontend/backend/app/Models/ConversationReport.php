<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ConversationReport extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'session_id',
        'conversation_data',
        'human_readable_report',
        'fhir_report',
        'status',
        'generated_at',
    ];

    protected $casts = [
        'conversation_data' => 'array',
        'fhir_report' => 'array',
        'generated_at' => 'datetime',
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

    public function scopeDraft($query)
    {
        return $query->where('status', 'draft');
    }

    // Accessors
    public function getCreatedAtFormattedAttribute(): string
    {
        return $this->created_at->format('Y-m-d H:i:s');
    }

    public function getConversationLengthAttribute(): int
    {
        return count($this->conversation_data ?? []);
    }
}

