// app/services/doctorService.jsx
import apiService from './api';
import storage from '../utils/storage';

class DoctorService {
  /**
   * Register a new doctor user
   */
  async register(userData) {
    try {
      const result = await apiService.post('/doctors/register', {
        first_name: userData.firstName,
        last_name: userData.lastName,
        email: userData.email,
        password: userData.password,
        phone_number: userData.phoneNumber,
      });
      
      // Store token and user data after successful registration
      if (result.status === 'success' && result.data?.token) {
        await storage.saveToken(result.data.token);
        await storage.saveUser(result.data.user);
        console.log('✅ Doctor registration successful & token stored');
      }
      
      return result;
    } catch (error) {
      console.error('❌ Doctor registration failed:', error);
      throw error;
    }
  }

  /**
   * Complete doctor profile
   */
  async completeProfile(profileData) {
    try {
      const result = await apiService.post('/doctors/complete-profile', profileData);
      return result;
    } catch (error) {
      console.error('❌ Doctor profile completion failed:', error);
      throw error;
    }
  }

  /**
   * Get doctor profile
   */
  async getProfile() {
    try {
      const result = await apiService.get('/doctors/profile');
      return result;
    } catch (error) {
      console.error('❌ Failed to get doctor profile:', error);
      throw error;
    }
  }

  /**
   * Update doctor profile
   */
  async updateProfile(profileData) {
    try {
      const result = await apiService.put('/doctors/profile', profileData);
      return result;
    } catch (error) {
      console.error('❌ Failed to update doctor profile:', error);
      throw error;
    }
  }
}

export default new DoctorService();
