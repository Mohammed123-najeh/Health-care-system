<?php

namespace App\Http\Controllers;

use App\Models\ConversationSession;
use App\Models\User;
use App\Models\UserMessage;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Validator;

class ConversationShareController extends Controller
{
    /**
     * Share a conversation session with another user
     */
    public function shareConversation(Request $request)
    {
        try {
            $request->validate([
                'session_id' => 'required|string',
                'receiver_id' => 'required|exists:users,id',
                'message' => 'nullable|string|max:500',
            ]);

            $sender = $request->user();
            $sessionId = $request->input('session_id');
            $receiverId = $request->input('receiver_id');
            $customMessage = $request->input('message', 'I wanted to share this medical conversation with you.');

            if ($sender->id == $receiverId) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'You cannot share a conversation with yourself.',
                ], 400);
            }

            // Get the conversation session
            $session = ConversationSession::where('user_id', $sender->id)
                ->where('session_id', $sessionId)
                ->firstOrFail();

            // Create a message with the shared conversation
            $shareMessage = "📋 Shared Medical Conversation: {$session->title}\n\n";
            $shareMessage .= "{$customMessage}\n\n";
            $shareMessage .= "Session ID: {$sessionId}\n";
            $shareMessage .= "Messages: {$session->message_count}\n";
            $shareMessage .= "AI Model: {$session->ai_model}\n\n";
            $shareMessage .= "--- Conversation Preview ---\n";
            
            // Add preview of first few messages
            $messages = $session->messages ?? [];
            $previewCount = min(3, count($messages));
            for ($i = 0; $i < $previewCount; $i++) {
                $msg = $messages[$i];
                $role = $msg['role'] === 'user' ? 'Patient' : 'AI Doctor';
                $content = mb_substr($msg['content'] ?? '', 0, 100);
                $shareMessage .= "[{$role}]: {$content}...\n";
            }
            
            $shareMessage .= "\n--- End Preview ---\n\n";
            $shareMessage .= "To view the full conversation, please contact the sender.";

            // Send as a message
            $userMessage = \App\Models\UserMessage::create([
                'sender_id' => $sender->id,
                'receiver_id' => $receiverId,
                'message' => $shareMessage,
                'is_read' => false,
            ]);

            // Also create a share record (optional - for tracking)
            // You could create a separate table for shared_conversations if needed

            Log::info('Conversation shared', [
                'sender_id' => $sender->id,
                'receiver_id' => $receiverId,
                'session_id' => $sessionId,
            ]);

            return response()->json([
                'status' => 'success',
                'message' => 'Conversation shared successfully',
                'data' => [
                    'message_id' => $userMessage->id,
                    'session_id' => $sessionId,
                ],
            ]);

        } catch (\Exception $e) {
            Log::error('Failed to share conversation: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to share conversation.',
                'error' => config('app.debug') ? $e->getMessage() : null,
            ], 500);
        }
    }

    /**
     * Get users that can receive shared conversations (followers or search results)
     */
    public function getShareableUsers(Request $request)
    {
        try {
            $currentUser = $request->user();
            $search = $request->get('search');

            $query = User::where('id', '!=', $currentUser->id);

            if ($search) {
                $query->where(function ($q) use ($search) {
                    $q->where('phone_number', 'like', "%{$search}%")
                      ->orWhere('first_name', 'like', "%{$search}%")
                      ->orWhere('last_name', 'like', "%{$search}%")
                      ->orWhere('email', 'like', "%{$search}%");
                });
            }

            $users = $query->select('id', 'first_name', 'last_name', 'phone_number', 'profile_picture', 'email')
                ->withCount(['followers', 'following'])
                ->limit(50)
                ->get();

            // Add follow status
            $users = $users->map(function ($user) use ($currentUser) {
                $user->is_following = $currentUser->isFollowing($user->id);
                $user->is_followed_by = $currentUser->isFollowedBy($user->id);
                return $user;
            });

            return response()->json([
                'status' => 'success',
                'data' => $users,
            ]);

        } catch (\Exception $e) {
            Log::error('Failed to get shareable users: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to get shareable users.',
            ], 500);
        }
    }
}
