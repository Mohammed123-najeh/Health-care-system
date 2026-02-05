import apiService from './api';

class ConversationReportService {
  /**
   * Generate a report from conversation
   * @param {Array} conversationData - Full conversation history
   * @param {string} sessionId - Optional session ID
   * @returns {Promise<Object>} Report with human-readable and FHIR formats
   */
  async generateReport(conversationData, sessionId = null) {
    try {
      console.log('📄 Generating conversation report...', { 
        messageCount: conversationData.length,
        sessionId
      });
      
      const response = await apiService.post('/medical-chat/generate-report', {
        conversation_data: conversationData,
        session_id: sessionId,
      });
      
      console.log('✅ Report generated successfully');
      return response;
    } catch (error) {
      console.error('❌ Failed to generate report:', error);
      throw error;
    }
  }

  /**
   * Get user's conversation reports
   * @param {Object} params - Query parameters (per_page, page)
   * @returns {Promise<Object>} List of reports
   */
  async getReports(params = {}) {
    try {
      console.log('📋 Fetching conversation reports...');
      
      const queryParams = new URLSearchParams();
      if (params.per_page) queryParams.append('per_page', params.per_page);
      if (params.page) queryParams.append('page', params.page);
      
      const url = `/medical-chat/reports${queryParams.toString() ? '?' + queryParams.toString() : ''}`;
      const response = await apiService.get(url);
      
      console.log('✅ Reports fetched successfully');
      return response;
    } catch (error) {
      console.error('❌ Failed to fetch reports:', error);
      throw error;
    }
  }

  /**
   * Get a specific conversation report
   * @param {string|number} reportId - Report ID
   * @returns {Promise<Object>} Report data
   */
  async getReport(reportId) {
    try {
      console.log('📄 Fetching report...', { reportId });
      
      const response = await apiService.get(`/medical-chat/reports/${reportId}`);
      
      console.log('✅ Report fetched successfully');
      return response;
    } catch (error) {
      console.error('❌ Failed to fetch report:', error);
      throw error;
    }
  }

  /**
   * Delete a conversation report
   * @param {string|number} reportId - Report ID
   * @returns {Promise<Object>} Deletion confirmation
   */
  async deleteReport(reportId) {
    try {
      console.log('🗑️ Deleting report...', { reportId });
      
      const response = await apiService.delete(`/medical-chat/reports/${reportId}`);
      
      console.log('✅ Report deleted successfully');
      return response;
    } catch (error) {
      console.error('❌ Failed to delete report:', error);
      throw error;
    }
  }
}

export default new ConversationReportService();

