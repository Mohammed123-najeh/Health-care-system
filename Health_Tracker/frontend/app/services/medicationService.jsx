import { Platform } from 'react-native';
import apiService from './api';
import notificationService from './notificationService';

const isWeb = Platform.OS === 'web';

class MedicationService {
  /**
   * Get all medications for the current user
   */
  async getMedications(params = {}) {
    try {
      console.log('📋 Fetching medications...', params);
      
      const queryParams = new URLSearchParams();
      if (params.active !== undefined) queryParams.append('active', params.active);
      
      const endpoint = `/medications${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;
      const response = await apiService.get(endpoint);
      
      console.log('✅ Medications fetched:', response.data?.length || 0);
      return response;
    } catch (error) {
      console.error('❌ Failed to fetch medications:', error);
      throw error;
    }
  }

  /**
   * Get a specific medication with details
   */
  async getMedicationDetails(medicationId) {
    try {
      console.log('📄 Fetching medication details:', medicationId);
      
      const response = await apiService.get(`/medications/${medicationId}`);
      
      console.log('✅ Medication details fetched');
      return response;
    } catch (error) {
      console.error('❌ Failed to fetch medication details:', error);
      throw error;
    }
  }

  /**
   * Create a new medication
   */
  async createMedication(data) {
    try {
      console.log('📤 Creating medication:', data.name);
      
      const response = await apiService.post('/medications', data);
      
      console.log('✅ Medication created successfully');
      return response;
    } catch (error) {
      console.error('❌ Failed to create medication:', error);
      throw error;
    }
  }

  /**
   * Update an existing medication
   */
  async updateMedication(medicationId, data) {
    try {
      console.log('📝 Updating medication:', medicationId);
      
      const response = await apiService.put(`/medications/${medicationId}`, data);
      
      console.log('✅ Medication updated successfully');
      return response;
    } catch (error) {
      console.error('❌ Failed to update medication:', error);
      throw error;
    }
  }

  /**
   * Delete a medication
   */
  async deleteMedication(medicationId) {
    try {
      console.log('🗑️ Deleting medication:', medicationId);
      
      // Cancel all notifications for this medication
      await notificationService.cancelMedicationNotifications(medicationId);
      
      const response = await apiService.delete(`/medications/${medicationId}`);
      
      console.log('✅ Medication deleted successfully');
      return response;
    } catch (error) {
      console.error('❌ Failed to delete medication:', error);
      throw error;
    }
  }

  /**
   * Get weekly schedule for a medication
   */
  async getWeeklySchedule(medicationId, weekStartDate) {
    try {
      console.log('📅 Fetching weekly schedule:', medicationId, weekStartDate);
      
      const response = await apiService.get(`/medications/${medicationId}/schedule?week_start=${weekStartDate}`);
      
      console.log('✅ Weekly schedule fetched');
      return response;
    } catch (error) {
      console.error('❌ Failed to fetch weekly schedule:', error);
      throw error;
    }
  }

  /**
   * Mark a medication as taken
   */
  async markAsTaken(medicationId, scheduledDate, scheduledTime) {
    try {
      console.log('✓ Marking medication as taken:', medicationId, scheduledDate, scheduledTime);
      
      const response = await apiService.post(`/medications/${medicationId}/mark-taken`, {
        scheduled_date: scheduledDate,
        scheduled_time: scheduledTime,
      });
      
      console.log('✅ Medication marked as taken');
      return response;
    } catch (error) {
      console.error('❌ Failed to mark medication as taken:', error);
      throw error;
    }
  }

  /**
   * Get today's medications
   */
  async getTodaysMedications() {
    try {
      console.log('📆 Fetching today\'s medications...');
      
      const response = await apiService.get('/medications/upcoming');
      
      console.log('✅ Today\'s medications fetched:', response.data?.length || 0);
      return response;
    } catch (error) {
      console.error('❌ Failed to fetch today\'s medications:', error);
      throw error;
    }
  }

  /**
   * Upload and analyze prescription image
   */
  async uploadPrescription(imageUri, options = {}) {
    try {
      console.log('📤 Uploading prescription for analysis...');
      
      // Import storage to get token and i18n for language preference
      const storage = (await import('../utils/storage')).default;
      const i18n = (await import('../i18n/i18n.config')).default;
      const AsyncStorage = (await import('@react-native-async-storage/async-storage')).default;
      
      // Get current language preference (check i18n first, then AsyncStorage as fallback)
      let currentLanguage = i18n.language || 'en';
      
      // If i18n.language is not set, try to get from AsyncStorage
      if (!currentLanguage || currentLanguage === 'en') {
        try {
          const savedLanguage = await AsyncStorage.getItem('@health_tracker_language');
          if (savedLanguage) {
            currentLanguage = savedLanguage;
          }
        } catch (error) {
          console.warn('Failed to get language from AsyncStorage:', error);
        }
      }
      
      const languageCode = currentLanguage === 'ar' ? 'ar' : 'en';
      console.log('📤 Medication analysis language:', languageCode);
      console.log('📤 Image URI:', imageUri, 'isWeb:', isWeb);

      const formData = new FormData();

      if (isWeb) {
        // On web, we need to convert the URI to a File object
        try {
          let file;
          
          // Check if it's already a File object
          if (imageUri instanceof File) {
            file = imageUri;
            console.log('📤 Using File object directly');
          } 
          // Check if it's a blob: or data: URI
          else if (typeof imageUri === 'string' && (imageUri.startsWith('blob:') || imageUri.startsWith('data:'))) {
            console.log('📤 Fetching blob from URI:', imageUri.substring(0, 50) + '...');
            const res = await fetch(imageUri);
            if (!res.ok) {
              throw new Error(`Failed to fetch image: ${res.status} ${res.statusText}`);
            }
            const blob = await res.blob();
            const type = blob.type || 'image/jpeg';
            // Use appropriate extension based on MIME type
            let extension = 'jpg';
            if (type.includes('webp')) extension = 'webp';
            else if (type.includes('png')) extension = 'png';
            else if (type.includes('jpeg') || type.includes('jpg')) extension = 'jpg';
            else if (type.includes('pdf')) extension = 'pdf';
            const name = `prescription.${extension}`;
            file = new File([blob], name, { type });
            console.log('📤 Created File from blob:', { name, type, size: blob.size });
          }
          // For other URI formats on web (file://, etc.), try to fetch as blob
          else if (typeof imageUri === 'string') {
            console.log('📤 Attempting to fetch image from URI:', imageUri.substring(0, 50) + '...');
            try {
              // First, try to fetch as-is
              let res = await fetch(imageUri);
              
              // If that fails and it's a file:// URI, try reading as data URL
              if (!res.ok && imageUri.startsWith('file://')) {
                console.log('📤 File URI detected, trying alternative method...');
                // For file:// URIs, we might need to use FileReader or other methods
                // But for now, let's try the fetch again with different options
                res = await fetch(imageUri, { mode: 'cors' }).catch(() => res);
              }
              
              if (!res.ok) {
                throw new Error(`Failed to fetch image: ${res.status} ${res.statusText}`);
              }
              
              const blob = await res.blob();
              if (!blob || blob.size === 0) {
                throw new Error('Image blob is empty or invalid');
              }
              
              const type = blob.type || 'image/jpeg';
              // Use appropriate extension based on MIME type or original filename
              let name = imageUri.split('/').pop() || 'prescription.jpg';
              // If name doesn't have extension or type doesn't match, update extension
              if (!name.includes('.') || (type.includes('webp') && !name.endsWith('.webp'))) {
                let extension = 'jpg';
                if (type.includes('webp')) extension = 'webp';
                else if (type.includes('png')) extension = 'png';
                else if (type.includes('jpeg') || type.includes('jpg')) extension = 'jpg';
                else if (type.includes('pdf')) extension = 'pdf';
                name = name.replace(/\.[^.]+$/, '') || 'prescription';
                name = `${name}.${extension}`;
              }
              file = new File([blob], name, { type });
              console.log('📤 Created File from fetched URI:', { name, type, size: blob.size });
            } catch (fetchError) {
              console.error('❌ Failed to fetch image URI:', fetchError);
              console.error('❌ URI was:', imageUri);
              
              // Provide a helpful error message
              if (imageUri.startsWith('file://')) {
                throw new Error('File:// URIs are not supported on web. Please use "Choose from Gallery" to select an image.');
              } else {
                throw new Error(`Unable to process image. Please try selecting the image again. Error: ${fetchError.message}`);
              }
            }
          } else {
            throw new Error('Invalid image format on web. Expected a File object or image URI string.');
          }
          
          formData.append('prescription', file);
          console.log('✅ File appended to FormData for web');
        } catch (webError) {
          console.error('❌ Web file processing error:', webError);
          throw new Error(`Failed to process image for upload: ${webError.message}`);
        }
      } else {
        // Native platforms: use React Native FormData format
        const filename = typeof imageUri === 'string' ? imageUri.split('/').pop() : 'prescription.jpg';
        const match = /\.(\w+)$/.exec(filename);
        const type = match ? `image/${match[1]}` : 'image/jpeg';
        formData.append('prescription', { uri: imageUri, name: filename || 'prescription.jpg', type });
        console.log('✅ File appended to FormData for native');
      }

      formData.append('language', languageCode);

      // Verify FormData has the prescription file
      if (isWeb) {
        const hasPrescription = formData.has('prescription');
        console.log('📤 FormData verification:', {
          hasPrescription,
          hasLanguage: formData.has('language'),
          languageValue: languageCode
        });
        if (!hasPrescription) {
          throw new Error('Failed to add prescription file to FormData');
        }
      }

      // Get token and make direct fetch call (don't use apiService.post as it stringifies)
      const token = await storage.getToken();
      // Use dynamic API URL from apiService instead of hardcoded URL
      const baseURL = apiService.getBaseURL();
      const url = `${baseURL}/medications/upload-prescription`;
      
      console.log('📤 Upload URL:', url);
      console.log('📤 Has token:', !!token);
      
      const uploadHeaders = {
        'Accept': 'application/json',
      };
      if (token) {
        uploadHeaders['Authorization'] = `Bearer ${token}`;
      }
      
      // IMPORTANT: Do NOT set Content-Type header for FormData
      // The browser will set it automatically with the correct boundary
      const fetchOptions = {
        method: 'POST',
        headers: uploadHeaders,
        body: formData,
      };

      // Add signal if provided for cancellation
      if (options.signal) {
        fetchOptions.signal = options.signal;
      }
      
      console.log('📤 Starting fetch request...');
      const response = await fetch(url, fetchOptions);
      console.log('📥 Response received:', {
        status: response.status,
        statusText: response.statusText,
        ok: response.ok,
        headers: Object.fromEntries(response.headers.entries())
      });

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 401) {
          await storage.clearAll();
        }
        
        // Extract detailed validation errors if available
        let errorMessage = data.message || `HTTP error! status: ${response.status}`;
        if (response.status === 422 && data.errors) {
          const errorParts = [];
          if (Array.isArray(data.errors)) {
            data.errors.forEach((msg) => {
              if (msg && typeof msg === 'string') errorParts.push(msg);
            });
          } else if (typeof data.errors === 'object') {
            Object.keys(data.errors).forEach((field) => {
              const fieldErrors = data.errors[field];
              if (Array.isArray(fieldErrors) && fieldErrors.length > 0) {
                errorParts.push(`${field}: ${fieldErrors[0]}`);
              } else if (typeof fieldErrors === 'string') {
                errorParts.push(`${field}: ${fieldErrors}`);
              }
            });
          }
          if (errorParts.length > 0) {
            errorMessage = errorParts.join('; ');
          }
        }
        
        console.error('❌ Upload failed with response:', {
          status: response.status,
          message: errorMessage,
          errors: data.errors,
          fullData: data
        });
        
        throw new Error(errorMessage);
      }
      
      console.log('✅ Prescription analyzed successfully');
      return data;
    } catch (error) {
      if (error.name === 'AbortError') {
        console.log('❌ Upload cancelled by user');
      } else {
        console.error('❌ Failed to upload prescription:', error);
      }
      throw error;
    }
  }

  /**
   * Chat about medication analysis
   */
  async chatAboutMedication(question, analysis) {
    try {
      console.log('💬 Sending chat message about medication...');
      
      // Get current language preference
      const i18n = (await import('../i18n/i18n.config')).default;
      const AsyncStorage = (await import('@react-native-async-storage/async-storage')).default;
      
      // Get current language preference (check i18n first, then AsyncStorage as fallback)
      let currentLanguage = i18n.language || 'en';
      
      // If i18n.language is not set, try to get from AsyncStorage
      if (!currentLanguage || currentLanguage === 'en') {
        try {
          const savedLanguage = await AsyncStorage.getItem('@health_tracker_language');
          if (savedLanguage) {
            currentLanguage = savedLanguage;
          }
        } catch (error) {
          console.warn('Failed to get language from AsyncStorage:', error);
        }
      }
      
      const languageCode = currentLanguage === 'ar' ? 'ar' : 'en';
      
      console.log('💬 Medication chat language:', languageCode);
      
      const response = await apiService.post('/medications/chat', {
        question,
        analysis_context: analysis,
        language: languageCode,
      });
      
      console.log('✅ Chat response received');
      return response;
    } catch (error) {
      console.error('❌ Failed to send chat message:', error);
      throw error;
    }
  }

  /**
   * Get analysis history
   */
  async getAnalysisHistory() {
    try {
      console.log('📜 Fetching analysis history...');
      
      const response = await apiService.get('/medications/analysis-history');
      
      console.log('✅ Analysis history fetched:', response.data?.length || 0);
      return response;
    } catch (error) {
      console.error('❌ Failed to fetch analysis history:', error);
      throw error;
    }
  }

  /**
   * Get signed URL for prescription image
   */
  async getPrescriptionSignedUrl(analysisId) {
    try {
      console.log('🔗 Fetching signed URL for prescription:', analysisId);
      
      const response = await apiService.get(`/medications/prescription/${analysisId}/signed-url`);
      
      console.log('✅ Signed URL fetched');
      return response;
    } catch (error) {
      console.error('❌ Failed to fetch signed URL:', error);
      throw error;
    }
  }

  /**
   * Format time for display (24h to 12h)
   */
  formatTime(time24) {
    const [hours, minutes] = time24.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const hour12 = hour % 12 || 12;
    return `${hour12}:${minutes} ${ampm}`;
  }

  /**
   * Format date for display
   */
  formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  }

  /**
   * Get status color
   */
  getStatusColor(status) {
    const colors = {
      pending: '#6b7280',
      taken: '#10b981',
      missed: '#ef4444',
    };
    return colors[status] || '#6b7280';
  }

  /**
   * Get unit options for dropdown
   */
  getUnitOptions() {
    return [
      { label: 'mg (milligrams)', value: 'mg' },
      { label: 'ml (milliliters)', value: 'ml' },
      { label: 'Tablets', value: 'tablets' },
      { label: 'Capsules', value: 'capsules' },
      { label: 'Drops', value: 'drops' },
      { label: 'Puffs', value: 'puffs' },
      { label: 'Units', value: 'units' },
      { label: 'mcg (micrograms)', value: 'mcg' },
      { label: 'g (grams)', value: 'g' },
    ];
  }
}

export default new MedicationService();

