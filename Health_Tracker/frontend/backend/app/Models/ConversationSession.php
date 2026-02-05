<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ConversationSession extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'session_id',
        'title',
        'ai_model',
        'messages',
        'message_count',
        'last_message_at',
        'is_archived',
    ];

    protected $casts = [
        'messages' => 'array',
        'last_message_at' => 'datetime',
        'is_archived' => 'boolean',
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

    public function scopeActive($query)
    {
        return $query->where('is_archived', false);
    }

    public function scopeArchived($query)
    {
        return $query->where('is_archived', true);
    }

    public function scopeByModel($query, $model)
    {
        return $query->where('ai_model', $model);
    }

    // Accessors
    public function getPreviewAttribute(): string
    {
        if (empty($this->messages)) {
            return 'No messages yet';
        }
        
        $lastMessage = end($this->messages);
        $content = $lastMessage['content'] ?? '';
        return mb_substr($content, 0, 50) . (mb_strlen($content) > 50 ? '...' : '');
    }

    public function getFormattedDateAttribute(): string
    {
        return $this->last_message_at 
            ? $this->last_message_at->format('M d, Y H:i')
            : $this->created_at->format('M d, Y H:i');
    }
}
