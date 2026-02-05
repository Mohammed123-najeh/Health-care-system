<?php

use Illuminate\Support\Facades\Broadcast;

/*
|--------------------------------------------------------------------------
| Broadcast Channels
|--------------------------------------------------------------------------
| Conversation: private-chat.{conversationId} where conversationId = "id1-id2" (sorted)
| Only users whose id is in the pair can subscribe.
*/
Broadcast::channel('chat.{conversationId}', function ($user, $conversationId) {
    $ids = array_map('intval', explode('-', (string) $conversationId));
    return in_array((int) $user->id, $ids);
});
