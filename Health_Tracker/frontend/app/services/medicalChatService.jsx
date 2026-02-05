import apiService from './api';

class MedicalChatService {
  /**
   * Start a new medical chat session with Dr. Gemini
   */
  async startSession(options = {}) {
    try {
      console.log('🏥 Starting medical chat session...', { 
        audience: options?.audience,
        hasPatientContext: !!options?.patientContext 
      });
      
      const payload = {};
      if (options?.audience) payload.audience = options.audience;
      if (options?.patientContext) payload.patient_context = options.patientContext;
      const response = await apiService.post('/medical-chat/start', payload);
      
      console.log('✅ Medical chat session started');
      return response;
    } catch (error) {
      console.error('❌ Failed to start medical chat session:', error);
      throw error;
    }
  }

  /**
   * Send a message to Dr. Gemini for medical interview
   * @param {string} message - User's message/symptom description
   * @param {Array} conversationHistory - Previous messages in the conversation
   * @param {string} imageUri - Optional image URI to upload with the message
   * @param {Object} options - Optional options (audience, patientContext)
   * @returns {Promise<Object>} Response with doctor_reply, suggested_actions, is_emergency, analysis_stage
   */
  async sendMessage(message, conversationHistory = [], imageUri = null, options = {}) {
    try {
      console.log('💬 Sending message to Dr. Gemini...', { 
        messageLength: message.length, 
        historyCount: conversationHistory.length,
        hasImage: !!imageUri
      });

      const audience = options?.audience || undefined; // 'patient' | 'clinician'
      const patientContext = options?.patientContext || options?.patient_context || undefined;

      if (imageUri) {
        // Upload image with message
        const storage = (await import('../utils/storage')).default;
        const token = await storage.getToken();
        const baseURL = apiService.getBaseURL();
        const url = `${baseURL}/medical-chat/chat`;

        // Create FormData for image upload
        const formData = new FormData();
        const filename = imageUri.split('/').pop() || 'image.jpg';
        const match = /\.(\w+)$/.exec(filename);
        let type = 'image/jpeg'; // Default type
        if (match) {
          const ext = match[1].toLowerCase();
          if (ext === 'png') {
            type = 'image/png';
          } else if (ext === 'jpg' || ext === 'jpeg') {
            type = 'image/jpeg';
          } else {
            type = `image/${ext}`;
          }
        }

        formData.append('message', message || 'Please analyze this image');
        formData.append('image', {
          uri: imageUri,
          type: type,
          name: filename,
        });
        
        // Add conversation history as JSON string
        formData.append('conversation_history', JSON.stringify(conversationHistory));
        if (audience) formData.append('audience', audience);
        if (patientContext) formData.append('patient_context', String(patientContext));

        const fetchHeaders = {
          'Accept': 'application/json',
        };
        if (token) {
          fetchHeaders['Authorization'] = `Bearer ${token}`;
        }
        const response = await fetch(url, {
          method: 'POST',
          headers: fetchHeaders,
          body: formData,
        });

        const data = await response.json();

        if (!response.ok) {
          if (response.status === 401) {
            await storage.clearAll();
          }
          throw new Error(data.message || `HTTP error! status: ${response.status}`);
        }

        console.log('✅ Response received from Dr. Gemini with image');
        
        // Ensure response has correct structure
        if (data.status && data.data) {
          return data;
        } else if (data.doctor_reply) {
          // If response doesn't have status, wrap it
          return { status: 'success', data: data };
        } else {
          return data;
        }
      } else {
        // Regular text message
        const payload = {
          message,
          conversation_history: conversationHistory,
        };
        if (audience) payload.audience = audience;
        if (patientContext) payload.patient_context = patientContext;
        
        const response = await apiService.post('/medical-chat/chat', payload);
        
        console.log('✅ Response received from Dr. Gemini');
        return response;
      }
    } catch (error) {
      console.error('❌ Failed to send message:', error);
      throw error;
    }
  }
}

export default new MedicalChatService();

