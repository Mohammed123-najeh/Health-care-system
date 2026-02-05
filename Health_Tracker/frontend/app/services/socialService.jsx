import apiService from './api';

class SocialService {
  /**
   * Search users by phone number
   * @param {string} phoneNumber - Phone number to search
   * @returns {Promise<Object>} List of users
   */
  async searchByPhone(phoneNumber) {
    try {
      console.log('🔍 Searching users by phone...', { phoneNumber });
      
      const response = await apiService.get(`/social/search?phone_number=${encodeURIComponent(phoneNumber)}`);
      
      console.log('✅ Users found:', response.data?.length || 0);
      return response;
    } catch (error) {
      console.error('❌ Failed to search users:', error);
      throw error;
    }
  }

  /**
   * Get user profile
   * @param {number|null} userId - User ID (null for current user)
   * @returns {Promise<Object>} User profile
   */
  async getUserProfile(userId = null) {
    try {
      console.log('👤 Fetching user profile...', { userId });
      
      const url = userId ? `/social/profile/${userId}` : '/social/profile';
      const response = await apiService.get(url);
      
      console.log('✅ Profile fetched successfully');
      return response;
    } catch (error) {
      console.error('❌ Failed to fetch profile:', error);
      throw error;
    }
  }

  /**
   * Follow a user
   * @param {number} userId - User ID to follow
   * @returns {Promise<Object>} Follow confirmation
   */
  async followUser(userId) {
    try {
      console.log('➕ Following user...', { userId });
      
      const response = await apiService.post(`/social/follow/${userId}`);
      
      console.log('✅ User followed successfully');
      return response;
    } catch (error) {
      console.error('❌ Failed to follow user:', error);
      throw error;
    }
  }

  /**
   * Unfollow a user
   * @param {number} userId - User ID to unfollow
   * @returns {Promise<Object>} Unfollow confirmation
   */
  async unfollowUser(userId) {
    try {
      console.log('➖ Unfollowing user...', { userId });
      
      const response = await apiService.delete(`/social/unfollow/${userId}`);
      
      console.log('✅ User unfollowed successfully');
      return response;
    } catch (error) {
      console.error('❌ Failed to unfollow user:', error);
      throw error;
    }
  }

  /**
   * Get followers list
   * @param {number|null} userId - User ID (null for current user)
   * @returns {Promise<Object>} Followers list
   */
  async getFollowers(userId = null) {
    try {
      console.log('👥 Fetching followers...', { userId });
      
      const url = userId ? `/social/followers/${userId}` : '/social/followers';
      const response = await apiService.get(url);
      
      console.log('✅ Followers fetched successfully');
      return response;
    } catch (error) {
      console.error('❌ Failed to fetch followers:', error);
      throw error;
    }
  }

  /**
   * Get following list
   * @param {number|null} userId - User ID (null for current user)
   * @returns {Promise<Object>} Following list
   */
  async getFollowing(userId = null) {
    try {
      console.log('👥 Fetching following...', { userId });
      
      const url = userId ? `/social/following/${userId}` : '/social/following';
      const response = await apiService.get(url);
      
      console.log('✅ Following fetched successfully');
      return response;
    } catch (error) {
      console.error('❌ Failed to fetch following:', error);
      throw error;
    }
  }

  /**
   * Send a message to another user
   * @param {number} receiverId - Receiver user ID
   * @param {string} message - Message content
   * @returns {Promise<Object>} Sent message
   */
  async sendMessage(receiverId, message) {
    try {
      console.log('💬 Sending message...', { receiverId, messageLength: message.length });
      
      const response = await apiService.post('/social/messages', {
        receiver_id: receiverId,
        message: message,
      });
      
      console.log('✅ Message sent successfully');
      return response;
    } catch (error) {
      console.error('❌ Failed to send message:', error);
      throw error;
    }
  }

  /**
   * Get conversation with a user
   * @param {number} userId - Other user ID
   * @returns {Promise<Object>} Conversation messages
   */
  async getConversation(userId) {
    try {
      console.log('💬 Fetching conversation...', { userId });
      
      const response = await apiService.get(`/social/conversation/${userId}`);
      
      console.log('✅ Conversation fetched successfully');
      return response;
    } catch (error) {
      console.error('❌ Failed to fetch conversation:', error);
      throw error;
    }
  }

  /**
   * Get list of conversations
   * @returns {Promise<Object>} List of conversations
   */
  async getConversations() {
    try {
      console.log('📋 Fetching conversations...');
      
      const response = await apiService.get('/social/conversations');
      
      console.log('✅ Conversations fetched successfully');
      return response;
    } catch (error) {
      console.error('❌ Failed to fetch conversations:', error);
      throw error;
    }
  }

  /**
   * Get shareable users (for sharing conversations)
   * @param {string} search - Search query (optional)
   * @returns {Promise<Object>} List of shareable users
   */
  async getShareableUsers(search = '') {
    try {
      console.log('👥 Fetching shareable users...', { search });
      
      const url = search ? `/social/shareable-users?search=${encodeURIComponent(search)}` : '/social/shareable-users';
      const response = await apiService.get(url);
      
      console.log('✅ Shareable users fetched successfully');
      return response;
    } catch (error) {
      console.error('❌ Failed to fetch shareable users:', error);
      throw error;
    }
  }

  /**
   * Share a conversation with another user
   * @param {string} sessionId - Conversation session ID
   * @param {number} receiverId - Receiver user ID
   * @param {string} message - Optional custom message
   * @returns {Promise<Object>} Share confirmation
   */
  async shareConversation(sessionId, receiverId, message = null) {
    try {
      console.log('📤 Sharing conversation...', { sessionId, receiverId });
      
      const response = await apiService.post(`/medical-chat/sessions/${sessionId}/share`, {
        receiver_id: receiverId,
        message: message,
      });
      
      console.log('✅ Conversation shared successfully');
      return response;
    } catch (error) {
      console.error('❌ Failed to share conversation:', error);
      throw error;
    }
  }
}

export default new SocialService();

