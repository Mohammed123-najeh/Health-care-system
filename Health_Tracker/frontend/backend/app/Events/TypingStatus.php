<?php

namespace App\Events;

use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class TypingStatus implements ShouldBroadcastNow
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public function __construct(
        public int $userId,
        public int $peerId,
        public bool $isTyping
    ) {}

    public function broadcastOn(): array
    {
        $ids = [$this->userId, $this->peerId];
        sort($ids);
        return [new PrivateChannel('chat.' . implode('-', $ids))];
    }

    public function broadcastAs(): string
    {
        return 'TypingStatus';
    }

    public function broadcastWith(): array
    {
        return [
            'user_id' => $this->userId,
            'is_typing' => $this->isTyping,
        ];
    }
}
