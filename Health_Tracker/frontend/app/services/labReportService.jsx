import apiService from './api';

class LabReportService {
  /**
   * Upload a lab report file
   * @param {string} fileUri - Local URI, or blob: / data: URI on web
   * @param {string} fileType - MIME type (e.g. image/jpeg, application/pdf)
   * @param {function} [onProgress] - Optional progress callback
   * @param {string} [fileName] - Filename (recommended on web for blob/data URI)
   */
  async uploadReport(fileUri, fileType, onProgress = null, fileName = null) {
    try {
      console.log('📤 Uploading lab report:', fileUri);
      const response = await apiService.uploadFile(
        '/lab-reports/upload',
        fileUri,
        fileType,
        onProgress,
        fileName
      );
      console.log('✅ Upload successful:', response);
      return response;
    } catch (error) {
      console.error('❌ Upload failed:', error);
      throw error;
    }
  }

  /**
   * Analyze a lab report
   * @param {string} reportId - Report ID
   * @param {string} [language='en'] - Output language: 'ar' for Arabic (summary & simple_explanation), otherwise English
   */
  async analyzeReport(reportId, language = 'en') {
    try {
      console.log('🔍 Starting analysis for report:', reportId, 'language:', language);
      
      const response = await apiService.post(`/lab-reports/${reportId}/analyze`, {
        language: language || 'en',
      });
      
      console.log('✅ Analysis successful:', response);
      return response;
    } catch (error) {
      console.error('❌ Analysis failed:', error);
      throw error;
    }
  }

  /**
   * Get all lab reports for the current user
   */
  async getUserReports(params = {}) {
    try {
      console.log('📋 Fetching user reports...', params);
      
      const queryParams = new URLSearchParams();
      if (params.page) queryParams.append('page', params.page);
      if (params.per_page) queryParams.append('per_page', params.per_page);
      if (params.status) queryParams.append('status', params.status);
      
      const endpoint = `/lab-reports${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;
      const response = await apiService.get(endpoint);
      
      console.log('✅ Reports fetched:', response.data?.reports?.length || 0);
      return response;
    } catch (error) {
      console.error('❌ Failed to fetch reports:', error);
      throw error;
    }
  }

  /**
   * Get a specific lab report
   */
  async getReportDetails(reportId) {
    try {
      console.log('📄 Fetching report details:', reportId);
      
      const response = await apiService.get(`/lab-reports/${reportId}`);
      
      console.log('✅ Report details fetched');
      return response;
    } catch (error) {
      console.error('❌ Failed to fetch report details:', error);
      throw error;
    }
  }

  /**
   * Get signed URL for viewing original file
   */
  async getSignedUrl(reportId) {
    try {
      console.log('🔗 Fetching signed URL for report:', reportId);
      
      const response = await apiService.get(`/lab-reports/${reportId}/signed-url`);
      
      console.log('✅ Signed URL fetched');
      return response;
    } catch (error) {
      console.error('❌ Failed to fetch signed URL:', error);
      throw error;
    }
  }

  /**
   * Delete a lab report
   */
  async deleteReport(reportId) {
    try {
      console.log('🗑️ Deleting report:', reportId);
      
      const response = await apiService.delete(`/lab-reports/${reportId}`);
      
      console.log('✅ Report deleted successfully');
      return response;
    } catch (error) {
      console.error('❌ Failed to delete report:', error);
      throw error;
    }
  }

  /**
   * Get lab report statistics
   */
  async getStats() {
    try {
      console.log('📊 Fetching report statistics...');
      
      const response = await apiService.get('/lab-reports/stats');
      
      console.log('✅ Stats fetched:', response.data);
      return response;
    } catch (error) {
      console.error('❌ Failed to fetch stats:', error);
      throw error;
    }
  }

  /**
   * Get structured analysis for a specific report
   */
  async getStructuredAnalysis(reportId) {
    try {
      console.log('🔍 Fetching structured analysis for report:', reportId);
      
      const response = await apiService.get(`/lab-reports/${reportId}/structured-analysis`);
      
      console.log('✅ Structured analysis fetched');
      return response;
    } catch (error) {
      console.error('❌ Failed to fetch structured analysis:', error);
      throw error;
    }
  }

  /**
   * Get lab trends for a specific analyte across user's reports
   */
  async getLabTrends(analyte, limit = 10) {
    try {
      console.log('📈 Fetching lab trends for analyte:', analyte);
      
      const response = await apiService.get(`/lab-reports/trends/${analyte}?limit=${limit}`);
      
      console.log('✅ Lab trends fetched:', response.data);
      return response;
    } catch (error) {
      console.error('❌ Failed to fetch lab trends:', error);
      throw error;
    }
  }

  /**
   * Get all lab trends for user (multiple analytes)
   */
  async getAllLabTrends(analytes = [], limit = 10) {
    try {
      console.log('📈 Fetching all lab trends...');
      
      const response = await apiService.get(`/lab-reports/trends?analytes=${analytes.join(',')}&limit=${limit}`);
      
      console.log('✅ All lab trends fetched');
      return response;
    } catch (error) {
      console.error('❌ Failed to fetch all lab trends:', error);
      throw error;
    }
  }

  /**
   * Get health summary with key metrics
   */
  async getHealthSummary() {
    try {
      console.log('📋 Fetching health summary...');
      
      const response = await apiService.get('/lab-reports/health-summary');
      
      console.log('✅ Health summary fetched');
      return response;
    } catch (error) {
      console.error('❌ Failed to fetch health summary:', error);
      throw error;
    }
  }

  /**
   * Upload and automatically analyze a report
   */
  async uploadAndAnalyze(fileUri, fileType, onProgress = null) {
    try {
      console.log('📤🔄 Uploading and analyzing report...');
      
      // Step 1: Upload the file
      const uploadResponse = await this.uploadReport(fileUri, fileType, onProgress);
      
      if (uploadResponse.status === 'success') {
        const reportId = uploadResponse.data.id;
        
        // Step 2: Start analysis
        const analysisResponse = await this.analyzeReport(reportId);
        
        return {
          upload: uploadResponse,
          analysis: analysisResponse,
          reportId: reportId
        };
      } else {
        throw new Error('Upload failed');
      }
    } catch (error) {
      console.error('❌ Upload and analyze failed:', error);
      throw error;
    }
  }

  /**
   * Format file size for display
   */
  formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  /**
   * Get status badge color
   */
  getStatusColor(status) {
    const colors = {
      pending: '#6b7280',    // gray
      analyzing: '#3b82f6',  // blue
      completed: '#10b981',  // green
      failed: '#ef4444',     // red
    };
    return colors[status] || '#6b7280';
  }

  /**
   * Get status text
   */
  getStatusText(status) {
    const texts = {
      pending: 'Pending Analysis',
      analyzing: 'Analyzing',
      completed: 'Analysis Complete',
      failed: 'Analysis Failed',
    };
    return texts[status] || 'Unknown';
  }

  /**
   * Get priority color for recommendations
   */
  getPriorityColor(priority) {
    const colors = {
      low: '#10b981',    // green
      medium: '#f59e0b', // amber
      high: '#ef4444',   // red
    };
    return colors[priority] || '#6b7280';
  }

  /**
   * Get priority icon for recommendations
   */
  getPriorityIcon(priority) {
    const icons = {
      low: 'check-circle',
      medium: 'warning',
      high: 'error',
    };
    return icons[priority] || 'help';
  }

  /**
   * Chat about a lab report with MedGemma
   * @param {string} reportId - The report ID
   * @param {string} question - User's question
   * @param {object} labContext - Optional specific lab value context
   * @param {string} language - User's preferred language (e.g., 'en', 'ar')
   */
  async chatAboutReport(reportId, question, labContext = null, language = 'en') {
    try {
      console.log('💬 Chatting about report:', reportId, 'Language:', language);
      
      const response = await apiService.post(`/lab-reports/${reportId}/chat`, {
        question,
        lab_context: labContext,
        language: language, // Pass language preference
      });
      
      console.log('✅ Chat response received');
      return response;
    } catch (error) {
      console.error('❌ Failed to chat about report:', error);
      throw error;
    }
  }

  /**
   * Get overall health analysis from all reports using MedGemma
   * @param {string} language - User's preferred language (e.g., 'en', 'ar')
   */
  async getOverallHealthAnalysis(language = 'en') {
    try {
      console.log('🏥 Generating overall health analysis... Language:', language);
      
      const response = await apiService.post('/lab-reports/overall-health-analysis', {
        language: language,
      });
      
      console.log('✅ Overall health analysis received');
      return response;
    } catch (error) {
      console.error('❌ Failed to get overall health analysis:', error);
      throw error;
    }
  }
}

export default new LabReportService();
