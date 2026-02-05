import apiService from './api';

class DoctorVisitService {
  /**
   * Upload audio file for doctor visit
   */
  async uploadAudio(audioUri, metadata = {}) {
    try {
      console.log('📤 Uploading doctor visit audio...');
      
      const storage = (await import('../utils/storage')).default;
      const token = await storage.getToken();
      const baseURL = apiService.getBaseURL();
      
      const formData = new FormData();
      const filename = audioUri.split('/').pop();
      const match = /\.(\w+)$/.exec(filename);
      
      // expo-av typically records in m4a format, default to m4a if no extension
      let fileExtension = match ? match[1].toLowerCase() : 'm4a';
      let mimeType = 'audio/m4a';
      
      // Map extensions to proper MIME types
      const mimeTypeMap = {
        'mp3': 'audio/mpeg',
        'm4a': 'audio/m4a',
        'wav': 'audio/wav',
        'ogg': 'audio/ogg',
      };
      
      if (mimeTypeMap[fileExtension]) {
        mimeType = mimeTypeMap[fileExtension];
      }
      
      // Ensure filename has proper extension
      const finalFilename = filename && filename.includes('.') ? filename : `recording.${fileExtension}`;
      
      formData.append('audio', {
        uri: audioUri,
        name: finalFilename,
        type: mimeType,
      });
      
      if (metadata.visit_date) formData.append('visit_date', metadata.visit_date);
      if (metadata.doctor_name) formData.append('doctor_name', metadata.doctor_name);
      if (metadata.clinic_name) formData.append('clinic_name', metadata.clinic_name);

      const fetchHeaders = {
        'Accept': 'application/json',
      };
      if (token) {
        fetchHeaders['Authorization'] = `Bearer ${token}`;
      }
      const response = await fetch(`${baseURL}/doctor-visits/upload-audio`, {
        method: 'POST',
        headers: fetchHeaders,
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 401) {
          await storage.clearAll();
        }
        // Log validation errors for debugging
        if (response.status === 422 && data.errors) {
          console.error('Validation errors:', JSON.stringify(data.errors, null, 2));
          const firstError = Object.values(data.errors)[0];
          throw new Error(Array.isArray(firstError) ? firstError[0] : (data.message || 'Validation failed'));
        }
        throw new Error(data.message || `HTTP error! status: ${response.status}`);
      }

      console.log('✅ Audio uploaded successfully');
      return data;
    } catch (error) {
      console.error('❌ Failed to upload audio:', error);
      throw error;
    }
  }

  /**
   * Transcribe audio using OpenAI
   */
  async transcribeAudio(visitId) {
    try {
      console.log('🎤 Transcribing audio...');
      
      const response = await apiService.post(`/doctor-visits/${visitId}/transcribe`);
      
      console.log('✅ Transcription completed');
      return response;
    } catch (error) {
      console.error('❌ Failed to transcribe audio:', error);
      throw error;
    }
  }

  /**
   * Analyze transcript using MedGemma
   */
  async analyzeTranscript(visitId, language = 'en') {
    try {
      console.log('🤖 Analyzing transcript with MedGemma...');
      
      const response = await apiService.post(`/doctor-visits/${visitId}/analyze`, {
        language: language,
      });
      
      console.log('✅ Analysis completed');
      return response;
    } catch (error) {
      // Don't log expected errors (Ollama/CUDA memory issues) - they're handled in UI
      const errorMessage = error?.message || error?.toString() || '';
      const isExpectedError = errorMessage.includes('CUDA') || 
                             errorMessage.includes('unable to allocate') ||
                             errorMessage.includes('llama runner') ||
                             errorMessage.includes('Ollama') ||
                             errorMessage.includes('MedGemma') ||
                             errorMessage.includes('memory constraints');
      
      if (!isExpectedError) {
        console.error('❌ Failed to analyze transcript:', error);
      }
      throw error;
    }
  }

  /**
   * Save visit for later (skip analysis)
   */
  async saveForLater(visitId) {
    try {
      console.log('💾 Saving visit for later...');
      
      const response = await apiService.post(`/doctor-visits/${visitId}/save-for-later`);
      
      console.log('✅ Visit saved');
      return response;
    } catch (error) {
      console.error('❌ Failed to save visit:', error);
      throw error;
    }
  }

  /**
   * Get all doctor visits
   */
  async getAllVisits() {
    try {
      console.log('📋 Fetching doctor visits...');
      
      const response = await apiService.get('/doctor-visits');
      
      console.log('✅ Visits fetched:', response.data?.length || 0);
      return response;
    } catch (error) {
      console.error('❌ Failed to fetch visits:', error);
      throw error;
    }
  }

  /**
   * Get single doctor visit
   */
  async getVisit(visitId) {
    try {
      console.log('📄 Fetching visit details:', visitId);
      
      const response = await apiService.get(`/doctor-visits/${visitId}`);
      
      console.log('✅ Visit details fetched');
      return response;
    } catch (error) {
      console.error('❌ Failed to fetch visit:', error);
      throw error;
    }
  }

  /**
   * Delete doctor visit
   */
  async deleteVisit(visitId) {
    try {
      console.log('🗑️ Deleting visit:', visitId);
      
      const response = await apiService.delete(`/doctor-visits/${visitId}`);
      
      if (response.status === 'success') {
        console.log('✅ Visit deleted');
        return response;
      } else {
        throw new Error(response.message || 'Failed to delete visit');
      }
    } catch (error) {
      console.error('❌ Failed to delete visit:', error);
      // Re-throw with a more user-friendly message if needed
      const errorMessage = error?.message || error?.toString() || 'Failed to delete visit';
      throw new Error(errorMessage);
    }
  }
}

export default new DoctorVisitService();
