import AsyncStorage from '@react-native-async-storage/async-storage';

const CONVERSATIONS_KEY = '@medgemma_conversations';
const MAX_CONVERSATIONS = 50; // Keep last 50 conversations

class ConversationHistoryService {
  /**
   * Save a conversation
   * @param {string} sessionId - Unique session ID
   * @param {Array} messages - Conversation messages
   * @param {Object} metadata - Additional metadata (title, summary, etc.)
   */
  async saveConversation(sessionId, messages, metadata = {}) {
    try {
      const conversations = await this.getAllConversations();
      
      const conversation = {
        id: sessionId,
        messages: messages,
        title: metadata.title || this.generateTitle(messages),
        summary: metadata.summary || null,
        createdAt: metadata.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        messageCount: messages.length,
        hasReport: metadata.hasReport || false,
        reportId: metadata.reportId || null,
      };

      // Remove existing conversation with same ID if exists
      const filtered = conversations.filter(c => c.id !== sessionId);
      
      // Add new conversation at the beginning
      const updated = [conversation, ...filtered].slice(0, MAX_CONVERSATIONS);
      
      await AsyncStorage.setItem(CONVERSATIONS_KEY, JSON.stringify(updated));
      
      console.log('✅ Conversation saved:', sessionId);
      return conversation;
    } catch (error) {
      console.error('❌ Failed to save conversation:', error);
      throw error;
    }
  }

  /**
   * Get all conversations
   * @returns {Promise<Array>} List of conversations
   */
  async getAllConversations() {
    try {
      const data = await AsyncStorage.getItem(CONVERSATIONS_KEY);
      if (!data) return [];
      
      const conversations = JSON.parse(data);
      // Sort by updatedAt descending
      return conversations.sort((a, b) => 
        new Date(b.updatedAt || b.createdAt) - new Date(a.updatedAt || a.createdAt)
      );
    } catch (error) {
      console.error('❌ Failed to get conversations:', error);
      return [];
    }
  }

  /**
   * Get a specific conversation by ID
   * @param {string} sessionId - Session ID
   * @returns {Promise<Object|null>} Conversation object or null
   */
  async getConversation(sessionId) {
    try {
      const conversations = await this.getAllConversations();
      return conversations.find(c => c.id === sessionId) || null;
    } catch (error) {
      console.error('❌ Failed to get conversation:', error);
      return null;
    }
  }

  /**
   * Delete a conversation
   * @param {string} sessionId - Session ID to delete
   * @returns {Promise<boolean>} Success status
   */
  async deleteConversation(sessionId) {
    try {
      const conversations = await this.getAllConversations();
      const filtered = conversations.filter(c => c.id !== sessionId);
      await AsyncStorage.setItem(CONVERSATIONS_KEY, JSON.stringify(filtered));
      
      console.log('✅ Conversation deleted:', sessionId);
      return true;
    } catch (error) {
      console.error('❌ Failed to delete conversation:', error);
      return false;
    }
  }

  /**
   * Update conversation metadata (e.g., when report is generated)
   * @param {string} sessionId - Session ID
   * @param {Object} updates - Metadata updates
   */
  async updateConversation(sessionId, updates) {
    try {
      const conversations = await this.getAllConversations();
      const index = conversations.findIndex(c => c.id === sessionId);
      
      if (index === -1) return false;
      
      conversations[index] = {
        ...conversations[index],
        ...updates,
        updatedAt: new Date().toISOString(),
      };
      
      await AsyncStorage.setItem(CONVERSATIONS_KEY, JSON.stringify(conversations));
      return true;
    } catch (error) {
      console.error('❌ Failed to update conversation:', error);
      return false;
    }
  }

  /**
   * Generate a title from conversation messages
   * @param {Array} messages - Conversation messages
   * @returns {string} Generated title
   */
  generateTitle(messages) {
    if (!messages || messages.length === 0) {
      return 'محادثة جديدة';
    }

    // Get first user message
    const firstUserMessage = messages.find(m => m.role === 'user');
    if (firstUserMessage && firstUserMessage.content) {
      const content = firstUserMessage.content.trim();
      // Take first 30 characters
      return content.length > 30 ? content.substring(0, 30) + '...' : content;
    }

    return 'محادثة طبية';
  }

  /**
   * Clear all conversations
   */
  async clearAllConversations() {
    try {
      await AsyncStorage.removeItem(CONVERSATIONS_KEY);
      console.log('✅ All conversations cleared');
      return true;
    } catch (error) {
      console.error('❌ Failed to clear conversations:', error);
      return false;
    }
  }
}

export default new ConversationHistoryService();

