<?php

namespace App\Http\Controllers;

use App\Events\MessageSent;
use App\Events\TypingStatus;
use App\Models\User;
use App\Models\UserMessage;
use App\Models\DoctorPatientRelationship;
use App\Models\Notification;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class DoctorMessageController extends Controller
{
    /**
     * Send message
     */
    public function sendMessage(Request $request)
    {
        try {
            $request->validate([
                'receiver_id' => 'required|exists:users,id',
                'message' => 'required_without:attachment|string|max:2000',
                'message_type' => 'nullable|in:text,image,file,prescription,report',
                'attachment' => 'nullable|file|mimes:jpg,jpeg,png,pdf,doc,docx|max:10240', // 10MB max
                'is_urgent' => 'nullable|boolean',
                'parent_message_id' => 'nullable|exists:user_messages,id',
            ]);

            $sender = $request->user();
            $receiverId = $request->input('receiver_id');
            $receiver = User::findOrFail($receiverId);

            if ($sender->id == $receiverId) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'You cannot send a message to yourself.'
                ], 400);
            }

            // Check if one is doctor and they have active connection
            $isDoctorInvolved = $sender->isDoctor() || $receiver->isDoctor();
            if ($isDoctorInvolved) {
                $relationship = DoctorPatientRelationship::where(function ($q) use ($sender, $receiverId) {
                    $q->where('doctor_id', $sender->id)->where('patient_id', $receiverId);
                })->orWhere(function ($q) use ($sender, $receiverId) {
                    $q->where('doctor_id', $receiverId)->where('patient_id', $sender->id);
                })->where('status', 'active')->first();

                if (!$relationship) {
                    return response()->json([
                        'status' => 'error',
                        'message' => 'You must have an active connection to send messages.'
                    ], 403);
                }
            }

            $attachmentUrl = null;
            $messageType = $request->input('message_type', 'text');

            // Handle file upload
            if ($request->hasFile('attachment')) {
                $file = $request->file('attachment');
                $extension = $file->getClientOriginalExtension();
                $filename = Str::uuid() . '.' . $extension;
                $path = 'doctor-messages/' . $sender->id . '/' . $filename;

                $uploaded = Storage::disk('s3')->put($path, file_get_contents($file));

                if (!$uploaded) {
                    return response()->json([
                        'status' => 'error',
                        'message' => 'Failed to upload attachment'
                    ], 500);
                }

                $bucket = config('filesystems.disks.s3.bucket');
                $region = config('filesystems.disks.s3.region');
                $attachmentUrl = "https://{$bucket}.s3.{$region}.amazonaws.com/{$path}";

                // Determine message type from file
                if (in_array($extension, ['jpg', 'jpeg', 'png'])) {
                    $messageType = 'image';
                } elseif (in_array($extension, ['pdf', 'doc', 'docx'])) {
                    $messageType = 'file';
                }
            }

            $userMessage = UserMessage::create([
                'sender_id' => $sender->id,
                'receiver_id' => $receiverId,
                'message' => $request->input('message', ''),
                'message_type' => $messageType,
                'attachment_url' => $attachmentUrl,
                'is_urgent' => $request->input('is_urgent', false),
                'parent_message_id' => $request->input('parent_message_id'),
                'is_read' => false,
            ]);

            $userMessage->load([
                'sender:id,first_name,last_name,profile_picture,role',
                'receiver:id,first_name,last_name,profile_picture,role'
            ]);

            try {
                broadcast(new MessageSent($userMessage));
            } catch (\Exception $e) {
                Log::warning('Failed to broadcast MessageSent: ' . $e->getMessage());
            }

            // Create backend notification for receiver (best-effort, don't fail message sending)
            try {
                $senderName = trim(($sender->first_name ?? '') . ' ' . ($sender->last_name ?? ''));
                if ($senderName === '') $senderName = 'Someone';

                $preview = trim((string) $userMessage->message);
                if ($preview === '') {
                    $preview = $userMessage->message_type === 'image' ? 'Sent you an image' : 'Sent you an attachment';
                }
                if (mb_strlen($preview) > 120) {
                    $preview = mb_substr($preview, 0, 117) . '...';
                }

                Notification::create([
                    'user_id' => $receiverId,
                    'type' => 'doctor_message',
                    'title' => 'New Message',
                    'message' => "{$senderName}: {$preview}",
                    'data' => [
                        'message_id' => $userMessage->id,
                        'sender_id' => $sender->id,
                        'sender_name' => $senderName,
                        'receiver_id' => $receiverId,
                        'message_type' => $userMessage->message_type,
                    ],
                    'read' => false,
                ]);
            } catch (\Exception $e) {
                Log::warning('Failed to create notification for doctor message: ' . $e->getMessage());
            }

            return response()->json([
                'status' => 'success',
                'message' => 'Message sent successfully',
                'data' => $userMessage
            ], 201);

        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validation failed',
                'errors' => $e->errors()
            ], 422);
        } catch (\Exception $e) {
            Log::error('Failed to send message: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to send message: ' . $e->getMessage()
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
            $targetUser = User::findOrFail($userId);

            // Check active connection if doctor involved
            $isDoctorInvolved = $currentUser->isDoctor() || $targetUser->isDoctor();
            if ($isDoctorInvolved) {
                $relationship = DoctorPatientRelationship::where(function ($q) use ($currentUser, $userId) {
                    $q->where('doctor_id', $currentUser->id)->where('patient_id', $userId);
                })->orWhere(function ($q) use ($currentUser, $userId) {
                    $q->where('doctor_id', $userId)->where('patient_id', $currentUser->id);
                })->where('status', 'active')->first();

                if (!$relationship) {
                    return response()->json([
                        'status' => 'error',
                        'message' => 'You must have an active connection to view messages.'
                    ], 403);
                }
            }

            $messages = UserMessage::where(function ($query) use ($currentUser, $userId) {
                $query->where('sender_id', $currentUser->id)
                    ->where('receiver_id', $userId);
            })->orWhere(function ($query) use ($currentUser, $userId) {
                $query->where('sender_id', $userId)
                    ->where('receiver_id', $currentUser->id);
            })
            ->with(['sender:id,first_name,last_name,profile_picture,role', 'receiver:id,first_name,last_name,profile_picture,role'])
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
                'data' => [
                    'user' => $targetUser->only(['id','first_name','last_name','profile_picture','role']),
                    'messages' => $messages,
                ]
            ], 200);

        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'User not found'
            ], 404);
        } catch (\Exception $e) {
            Log::error('Failed to get conversation: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to get conversation: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Set typing indicator (ephemeral, cached)
     */
    public function setTyping(Request $request)
    {
        try {
            $request->validate([
                'receiver_id' => 'required|exists:users,id',
                'is_typing' => 'required|boolean',
            ]);

            $sender = $request->user();
            $receiverId = (int) $request->input('receiver_id');
            $receiver = User::findOrFail($receiverId);

            if ($sender->id === $receiverId) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'You cannot set typing status for yourself.'
                ], 400);
            }

            // Only allow typing status if users can message each other (active connection if doctor involved)
            $isDoctorInvolved = $sender->isDoctor() || $receiver->isDoctor();
            if ($isDoctorInvolved) {
                $relationship = DoctorPatientRelationship::where(function ($q) use ($sender, $receiverId) {
                    $q->where('doctor_id', $sender->id)->where('patient_id', $receiverId);
                })->orWhere(function ($q) use ($sender, $receiverId) {
                    $q->where('doctor_id', $receiverId)->where('patient_id', $sender->id);
                })->where('status', 'active')->first();

                if (!$relationship) {
                    return response()->json([
                        'status' => 'error',
                        'message' => 'You must have an active connection to send typing indicators.'
                    ], 403);
                }
            }

            $isTyping = (bool) $request->boolean('is_typing');
            $cacheKey = "typing:{$sender->id}:{$receiverId}";

            Cache::put($cacheKey, $isTyping, now()->addSeconds(10));

            try {
                broadcast(new TypingStatus($sender->id, $receiverId, $isTyping));
            } catch (\Exception $e) {
                Log::warning('Failed to broadcast TypingStatus: ' . $e->getMessage());
            }

            return response()->json([
                'status' => 'success',
                'data' => [
                    'receiver_id' => $receiverId,
                    'is_typing' => $isTyping,
                ]
            ], 200);

        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validation failed',
                'errors' => $e->errors()
            ], 422);
        } catch (\Exception $e) {
            Log::error('Failed to set typing: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to set typing: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get typing indicator for a conversation partner (ephemeral, cached)
     */
    public function getTyping(Request $request, $userId)
    {
        try {
            $currentUser = $request->user();
            $otherUser = User::findOrFail($userId);

            if ($currentUser->id === (int) $userId) {
                return response()->json([
                    'status' => 'success',
                    'data' => [
                        'user_id' => (int) $userId,
                        'is_typing' => false,
                    ]
                ], 200);
            }

            // Only allow typing status if users can message each other (active connection if doctor involved)
            $isDoctorInvolved = $currentUser->isDoctor() || $otherUser->isDoctor();
            if ($isDoctorInvolved) {
                $relationship = DoctorPatientRelationship::where(function ($q) use ($currentUser, $userId) {
                    $q->where('doctor_id', $currentUser->id)->where('patient_id', $userId);
                })->orWhere(function ($q) use ($currentUser, $userId) {
                    $q->where('doctor_id', $userId)->where('patient_id', $currentUser->id);
                })->where('status', 'active')->first();

                if (!$relationship) {
                    return response()->json([
                        'status' => 'error',
                        'message' => 'You must have an active connection to view typing indicators.'
                    ], 403);
                }
            }

            $cacheKey = "typing:{$userId}:{$currentUser->id}";
            $isTyping = (bool) Cache::get($cacheKey, false);

            return response()->json([
                'status' => 'success',
                'data' => [
                    'user_id' => (int) $userId,
                    'is_typing' => $isTyping,
                ]
            ], 200);

        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'User not found'
            ], 404);
        } catch (\Exception $e) {
            Log::error('Failed to get typing: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to get typing: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get all conversations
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

            // Filter by connection if doctor/patient
            if ($currentUser->isDoctor()) {
                $connectedPatientIds = DoctorPatientRelationship::where('doctor_id', $currentUser->id)
                    ->where('status', 'active')
                    ->pluck('patient_id')
                    ->toArray();
                $conversations = $conversations->filter(function ($conv) use ($connectedPatientIds) {
                    return in_array($conv->other_user_id, $connectedPatientIds);
                });
            } else {
                // Treat any non-doctor as patient (role can be null/empty/'user'/'patient')
                $connectedDoctorIds = DoctorPatientRelationship::where('patient_id', $currentUser->id)
                    ->where('status', 'active')
                    ->pluck('doctor_id')
                    ->toArray();
                $conversations = $conversations->filter(function ($conv) use ($connectedDoctorIds) {
                    return in_array($conv->other_user_id, $connectedDoctorIds);
                });
            }

            // Load user details for each conversation
            $conversations = $conversations->map(function ($conv) use ($currentUser) {
                $otherUser = User::select('id', 'first_name', 'last_name', 'phone_number', 'profile_picture', 'email', 'role')
                    ->find($conv->other_user_id);
                
                if (!$otherUser) {
                    return null;
                }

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
            })->filter();

            return response()->json([
                'status' => 'success',
                'data' => $conversations->values()
            ], 200);

        } catch (\Exception $e) {
            Log::error('Failed to get conversations: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to get conversations: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Mark message as read
     */
    public function markAsRead(Request $request, $id)
    {
        try {
            $user = $request->user();
            $message = UserMessage::findOrFail($id);

            if ($message->receiver_id !== $user->id) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Unauthorized'
                ], 403);
            }

            $message->update([
                'is_read' => true,
                'read_at' => now(),
            ]);

            return response()->json([
                'status' => 'success',
                'message' => 'Message marked as read'
            ], 200);

        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Message not found'
            ], 404);
        } catch (\Exception $e) {
            Log::error('Failed to mark message as read: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to mark message as read: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Mark all messages in conversation as read
     */
    public function markConversationAsRead(Request $request, $userId)
    {
        try {
            $currentUser = $request->user();

            $count = UserMessage::where('sender_id', $userId)
                ->where('receiver_id', $currentUser->id)
                ->where('is_read', false)
                ->update([
                    'is_read' => true,
                    'read_at' => now(),
                ]);

            return response()->json([
                'status' => 'success',
                'message' => 'All messages marked as read',
                'data' => [
                    'marked_count' => $count
                ]
            ], 200);

        } catch (\Exception $e) {
            Log::error('Failed to mark conversation as read: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to mark conversation as read: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Upload attachment for message
     */
    public function uploadAttachment(Request $request)
    {
        try {
            $request->validate([
                'file' => 'required|file|mimes:jpg,jpeg,png,pdf,doc,docx|max:10240', // 10MB max
            ]);

            $user = $request->user();
            $file = $request->file('file');
            $extension = $file->getClientOriginalExtension();
            $filename = Str::uuid() . '.' . $extension;
            $path = 'doctor-messages/' . $user->id . '/' . $filename;

            $uploaded = Storage::disk('s3')->put($path, file_get_contents($file));

            if (!$uploaded) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Failed to upload file'
                ], 500);
            }

            $bucket = config('filesystems.disks.s3.bucket');
            $region = config('filesystems.disks.s3.region');
            $fileUrl = "https://{$bucket}.s3.{$region}.amazonaws.com/{$path}";

            return response()->json([
                'status' => 'success',
                'message' => 'File uploaded successfully',
                'data' => [
                    'file_url' => $fileUrl,
                    'file_type' => in_array($extension, ['jpg', 'jpeg', 'png']) ? 'image' : 'file'
                ]
            ], 200);

        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validation failed',
                'errors' => $e->errors()
            ], 422);
        } catch (\Exception $e) {
            Log::error('Failed to upload attachment: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to upload attachment: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Delete message
     */
    public function deleteMessage(Request $request, $id)
    {
        try {
            $user = $request->user();
            $message = UserMessage::findOrFail($id);

            if ($message->sender_id !== $user->id) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'You can only delete your own messages'
                ], 403);
            }

            $message->delete();

            return response()->json([
                'status' => 'success',
                'message' => 'Message deleted successfully'
            ], 200);

        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Message not found'
            ], 404);
        } catch (\Exception $e) {
            Log::error('Failed to delete message: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to delete message: ' . $e->getMessage()
            ], 500);
        }
    }
}
