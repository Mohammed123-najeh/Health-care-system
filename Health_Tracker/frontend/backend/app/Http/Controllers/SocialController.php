<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Models\UserFollow;
use App\Models\UserMessage;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Validator;

class SocialController extends Controller
{
    /**
     * Search users by phone number
     */
    public function searchByPhone(Request $request)
    {
        try {
            $request->validate([
                'phone_number' => 'required|string',
            ]);

            $phoneNumber = $request->input('phone_number');
            $currentUser = $request->user();

            // Search for users with matching phone number (excluding current user)
            $users = User::where('phone_number', 'like', "%{$phoneNumber}%")
                ->where('id', '!=', $currentUser->id)
                ->select('id', 'first_name', 'last_name', 'phone_number', 'profile_picture', 'email')
                ->withCount(['followers', 'following'])
                ->limit(20)
                ->get();

            // Add follow status for each user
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
            Log::error('Failed to search users: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to search users.',
            ], 500);
        }
    }

    /**
     * Get user profile with followers/following counts
     */
    public function getUserProfile(Request $request, $userId = null)
    {
        try {
            $currentUser = $request->user();
            $targetUserId = $userId ?? $currentUser->id;

            $user = User::with('profile')
                ->withCount(['followers', 'following'])
                ->findOrFail($targetUserId);

            $user->is_following = $currentUser->isFollowing($targetUserId);
            $user->is_followed_by = $currentUser->isFollowedBy($targetUserId);
            $user->is_own_profile = $currentUser->id === $targetUserId;

            return response()->json([
                'status' => 'success',
                'data' => $user,
            ]);

        } catch (\Exception $e) {
            Log::error('Failed to get user profile: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to get user profile.',
            ], 500);
        }
    }

    /**
     * Follow a user
     */
    public function followUser(Request $request, $userId)
    {
        try {
            $currentUser = $request->user();

            if ($currentUser->id == $userId) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'You cannot follow yourself.',
                ], 400);
            }

            $targetUser = User::findOrFail($userId);

            // Check if already following
            if ($currentUser->isFollowing($userId)) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'You are already following this user.',
                ], 400);
            }

            UserFollow::create([
                'follower_id' => $currentUser->id,
                'following_id' => $userId,
            ]);

            return response()->json([
                'status' => 'success',
                'message' => 'You are now following ' . $targetUser->first_name,
            ]);

        } catch (\Exception $e) {
            Log::error('Failed to follow user: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to follow user.',
            ], 500);
        }
    }

    /**
     * Unfollow a user
     */
    public function unfollowUser(Request $request, $userId)
    {
        try {
            $currentUser = $request->user();

            $follow = UserFollow::where('follower_id', $currentUser->id)
                ->where('following_id', $userId)
                ->firstOrFail();

            $follow->delete();

            return response()->json([
                'status' => 'success',
                'message' => 'You have unfollowed this user.',
            ]);

        } catch (\Exception $e) {
            Log::error('Failed to unfollow user: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to unfollow user.',
            ], 500);
        }
    }

    /**
     * Get followers list
     */
    public function getFollowers(Request $request, $userId = null)
    {
        try {
            $targetUserId = $userId ?? $request->user()->id;

            $followers = UserFollow::where('following_id', $targetUserId)
                ->with('follower:id,first_name,last_name,phone_number,profile_picture,email')
                ->orderBy('created_at', 'desc')
                ->paginate(20);

            return response()->json([
                'status' => 'success',
                'data' => [
                    'followers' => $followers->items(),
                    'pagination' => [
                        'current_page' => $followers->currentPage(),
                        'last_page' => $followers->lastPage(),
                        'per_page' => $followers->perPage(),
                        'total' => $followers->total(),
                    ]
                ],
            ]);

        } catch (\Exception $e) {
            Log::error('Failed to get followers: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to get followers.',
            ], 500);
        }
    }

    /**
     * Get following list
     */
    public function getFollowing(Request $request, $userId = null)
    {
        try {
            $targetUserId = $userId ?? $request->user()->id;

            $following = UserFollow::where('follower_id', $targetUserId)
                ->with('following:id,first_name,last_name,phone_number,profile_picture,email')
                ->orderBy('created_at', 'desc')
                ->paginate(20);

            return response()->json([
                'status' => 'success',
                'data' => [
                    'following' => $following->items(),
                    'pagination' => [
                        'current_page' => $following->currentPage(),
                        'last_page' => $following->lastPage(),
                        'per_page' => $following->perPage(),
                        'total' => $following->total(),
                    ]
                ],
            ]);

        } catch (\Exception $e) {
            Log::error('Failed to get following: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to get following.',
            ], 500);
        }
    }

    /**
     * Send a message to another user
     */
    public function sendMessage(Request $request)
    {
        try {
            $request->validate([
                'receiver_id' => 'required|exists:users,id',
                'message' => 'required|string|max:1000',
            ]);

            $sender = $request->user();
            $receiverId = $request->input('receiver_id');
            $message = $request->input('message');

            if ($sender->id == $receiverId) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'You cannot send a message to yourself.',
                ], 400);
            }

            $userMessage = UserMessage::create([
                'sender_id' => $sender->id,
                'receiver_id' => $receiverId,
                'message' => $message,
                'is_read' => false,
            ]);

            $userMessage->load(['sender:id,first_name,last_name,profile_picture', 'receiver:id,first_name,last_name,profile_picture']);

            return response()->json([
                'status' => 'success',
                'message' => 'Message sent successfully',
                'data' => $userMessage,
            ]);

        } catch (\Exception $e) {
            Log::error('Failed to send message: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to send message.',
            ], 500);
        }
    }

    /**
     * Get conversation between two users
     */
    public function getConversation(Request $request, $userId)
    {
        try {
            $currentUser = $request->user();

            $messages = UserMessage::where(function ($query) use ($currentUser, $userId) {
                $query->where('sender_id', $currentUser->id)
                    ->where('receiver_id', $userId);
            })->orWhere(function ($query) use ($currentUser, $userId) {
                $query->where('sender_id', $userId)
                    ->where('receiver_id', $currentUser->id);
            })
            ->with(['sender:id,first_name,last_name,profile_picture', 'receiver:id,first_name,last_name,profile_picture'])
            ->orderBy('created_at', 'asc')
            ->get();

            // Mark messages as read
            UserMessage::where('sender_id', $userId)
                ->where('receiver_id', $currentUser->id)
                ->where('is_read', false)
                ->update([
                    'is_read' => true,
                    'read_at' => now(),
                ]);

            return response()->json([
                'status' => 'success',
                'data' => $messages,
            ]);

        } catch (\Exception $e) {
            Log::error('Failed to get conversation: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to get conversation.',
            ], 500);
        }
    }

    /**
     * Get list of conversations (users you've messaged with)
     */
    public function getConversations(Request $request)
    {
        try {
            $currentUser = $request->user();

            // Get distinct users you've had conversations with
            $conversations = UserMessage::selectRaw('
                CASE 
                    WHEN sender_id = ? THEN receiver_id 
                    ELSE sender_id 
                END as other_user_id,
                MAX(created_at) as last_message_at,
                SUM(CASE WHEN receiver_id = ? AND is_read = 0 THEN 1 ELSE 0 END) as unread_count
            ', [$currentUser->id, $currentUser->id])
            ->where(function ($query) use ($currentUser) {
                $query->where('sender_id', $currentUser->id)
                    ->orWhere('receiver_id', $currentUser->id);
            })
            ->groupBy('other_user_id')
            ->orderBy('last_message_at', 'desc')
            ->get();

            // Load user details for each conversation
            $conversations = $conversations->map(function ($conv) use ($currentUser) {
                $otherUser = User::select('id', 'first_name', 'last_name', 'phone_number', 'profile_picture', 'email')
                    ->find($conv->other_user_id);
                
                // Get last message
                $lastMessage = UserMessage::betweenUsers($currentUser->id, $conv->other_user_id)
                    ->orderBy('created_at', 'desc')
                    ->first();

                return [
                    'user' => $otherUser,
                    'last_message' => $lastMessage,
                    'unread_count' => $conv->unread_count,
                    'last_message_at' => $conv->last_message_at,
                ];
            });

            return response()->json([
                'status' => 'success',
                'data' => $conversations,
            ]);

        } catch (\Exception $e) {
            Log::error('Failed to get conversations: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to get conversations.',
            ], 500);
        }
    }
}
