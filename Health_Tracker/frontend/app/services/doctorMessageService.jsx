// app/services/doctorMessageService.jsx
import apiService from './api';

class DoctorMessageService {
  /**
   * Send message
   */
  async sendMessage(messageData) {
    try {
      // If there's an attachment, use FormData
      if (messageData.attachment) {
        const formData = new FormData();
        formData.append('receiver_id', messageData.receiver_id);
        if (messageData.message) {
          formData.append('message', messageData.message);
        }
        if (messageData.message_type) {
          formData.append('message_type', messageData.message_type);
        }
        if (messageData.is_urgent) {
          formData.append('is_urgent', messageData.is_urgent);
        }
        if (messageData.parent_message_id) {
          formData.append('parent_message_id', messageData.parent_message_id);
        }
        formData.append('attachment', {
          uri: messageData.attachment.uri,
          type: messageData.attachment.type || 'image/jpeg',
          name: messageData.attachment.name || 'attachment.jpg',
        });

        const result = await apiService.post('/doctor-messages/send', formData);
        return result;
      } else {
        // No attachment - send as JSON
        const result = await apiService.post('/doctor-messages/send', {
          receiver_id: messageData.receiver_id,
          message: messageData.message,
          message_type: messageData.message_type,
          is_urgent: messageData.is_urgent,
          parent_message_id: messageData.parent_message_id,
        });
        return result;
      }
    } catch (error) {
      console.error('❌ Failed to send message:', error);
      throw error;
    }
  }

  /**
   * Get conversation with a user
   */
  async getConversation(userId) {
    try {
      const result = await apiService.get(`/doctor-messages/conversation/${userId}`);
      return result;
    } catch (error) {
      console.error('❌ Failed to get conversation:', error);
      throw error;
    }
  }

  /**
   * Get all conversations
   */
  async getConversations() {
    try {
      const result = await apiService.get('/doctor-messages/conversations');
      return result;
    } catch (error) {
      console.error('❌ Failed to get conversations:', error);
      throw error;
    }
  }

  /**
   * Set typing indicator for receiver (ephemeral)
   */
  async setTyping(receiverId, isTyping) {
    try {
      return await apiService.post('/doctor-messages/typing', {
        receiver_id: receiverId,
        is_typing: !!isTyping,
      });
    } catch (error) {
      // typing is best-effort; don't hard fail UI
      return null;
    }
  }

  /**
   * Get typing indicator from other user to current user
   */
  async getTyping(userId) {
    try {
      return await apiService.get(`/doctor-messages/typing/${userId}`);
    } catch (error) {
      return null;
    }
  }

  /**
   * Mark message as read
   */
  async markAsRead(messageId) {
    try {
      const result = await apiService.post(`/doctor-messages/${messageId}/read`);
      return result;
    } catch (error) {
      console.error('❌ Failed to mark message as read:', error);
      throw error;
    }
  }

  /**
   * Mark all messages in conversation as read
   */
  async markConversationAsRead(userId) {
    try {
      const result = await apiService.post(`/doctor-messages/conversation/${userId}/read-all`);
      return result;
    } catch (error) {
      console.error('❌ Failed to mark conversation as read:', error);
      throw error;
    }
  }

  /**
   * Upload attachment
   */
  async uploadAttachment(file) {
    try {
      const formData = new FormData();
      formData.append('file', {
        uri: file.uri,
        type: file.type || 'image/jpeg',
        name: file.name || 'attachment.jpg',
      });

      const result = await apiService.post('/doctor-messages/upload-attachment', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return result;
    } catch (error) {
      console.error('❌ Failed to upload attachment:', error);
      throw error;
    }
  }

  /**
   * Delete message
   */
  async deleteMessage(messageId) {
    try {
      const result = await apiService.delete(`/doctor-messages/${messageId}`);
      return result;
    } catch (error) {
      console.error('❌ Failed to delete message:', error);
      throw error;
    }
  }
}

export default new DoctorMessageService();
