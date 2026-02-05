<?php

namespace App\Events;

use App\Models\UserMessage;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcast;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class MessageSent implements ShouldBroadcast
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public function __construct(
        public UserMessage $message
    ) {}

    public function broadcastOn(): array
    {
        $a = (int) $this->message->sender_id;
        $b = (int) $this->message->receiver_id;
        $ids = [$a, $b];
        sort($ids);
        $conversationId = implode('-', $ids);
        return [new PrivateChannel('chat.' . $conversationId)];
    }

    public function broadcastAs(): string
    {
        return 'MessageSent';
    }

    public function broadcastWith(): array
    {
        $m = $this->message;
        $m->load(['sender:id,first_name,last_name,profile_picture,role', 'receiver:id,first_name,last_name,profile_picture,role']);
        $arr = $m->toArray();
        $arr['is_sender'] = false;
        return $arr;
    }
}
