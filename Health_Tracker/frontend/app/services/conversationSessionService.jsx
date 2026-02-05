import apiService from './api';

class ConversationSessionService {
  /**
   * Save a conversation session
   * @param {string} sessionId - Session identifier
   * @param {Array} messages - Conversation messages
   * @param {string} title - Optional title
   * @param {string} aiModel - AI model used (medgemma, gemini, chatgpt)
   * @returns {Promise<Object>} Saved session
   */
  async saveSession(sessionId, messages, title = null, aiModel = 'medgemma') {
    try {
      console.log('💾 Saving conversation session...', { sessionId, messageCount: messages.length });
      
      const response = await apiService.post('/medical-chat/sessions', {
        session_id: sessionId,
        messages: messages,
        title: title,
        ai_model: aiModel,
      });
      
      console.log('✅ Session saved successfully');
      return response;
    } catch (error) {
      console.error('❌ Failed to save session:', error);
      throw error;
    }
  }

  /**
   * Get user's conversation sessions
   * @param {Object} params - Query parameters (per_page, archived, ai_model)
   * @returns {Promise<Object>} List of sessions
   */
  async getSessions(params = {}) {
    try {
      console.log('📋 Fetching conversation sessions...');
      
      const queryParams = new URLSearchParams();
      if (params.per_page) queryParams.append('per_page', params.per_page);
      if (params.archived !== undefined) queryParams.append('archived', params.archived ? 'true' : 'false');
      if (params.ai_model) queryParams.append('ai_model', params.ai_model);
      
      const url = `/medical-chat/sessions${queryParams.toString() ? '?' + queryParams.toString() : ''}`;
      const response = await apiService.get(url);
      
      console.log('✅ Sessions fetched successfully');
      return response;
    } catch (error) {
      console.error('❌ Failed to fetch sessions:', error);
      throw error;
    }
  }

  /**
   * Get a specific conversation session
   * @param {string} sessionId - Session ID
   * @returns {Promise<Object>} Session data
   */
  async getSession(sessionId) {
    try {
      console.log('📄 Fetching session...', { sessionId });
      
      const response = await apiService.get(`/medical-chat/sessions/${sessionId}`);
      
      console.log('✅ Session fetched successfully');
      return response;
    } catch (error) {
      console.error('❌ Failed to fetch session:', error);
      throw error;
    }
  }

  /**
   * Delete a conversation session
   * @param {string} sessionId - Session ID
   * @returns {Promise<Object>} Deletion confirmation
   */
  async deleteSession(sessionId) {
    try {
      console.log('🗑️ Deleting session...', { sessionId });
      
      const response = await apiService.delete(`/medical-chat/sessions/${sessionId}`);
      
      console.log('✅ Session deleted successfully');
      return response;
    } catch (error) {
      console.error('❌ Failed to delete session:', error);
      throw error;
    }
  }

  /**
   * Archive/Unarchive a conversation session
   * @param {string} sessionId - Session ID
   * @returns {Promise<Object>} Updated session
   */
  async toggleArchiveSession(sessionId) {
    try {
      console.log('📦 Toggling archive status...', { sessionId });
      
      const response = await apiService.post(`/medical-chat/sessions/${sessionId}/archive`);
      
      console.log('✅ Archive status toggled successfully');
      return response;
    } catch (error) {
      console.error('❌ Failed to toggle archive status:', error);
      throw error;
    }
  }
}

export default new ConversationSessionService();

