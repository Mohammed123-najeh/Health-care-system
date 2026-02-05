// app/services/user_profile.jsx
import apiService from './api';

class UserProfileService {
  /**
   * Create/Save user profile data (health information)
   */
  async createProfile(profileData) {
    try {
      const result = await apiService.post('/user-profile', {
        // Basic Information
        phone_number: profileData.phoneNumber,
        
        // Personal Details
        gender: profileData.gender,
        date_of_birth: profileData.dateOfBirth,
        blood_type: profileData.bloodType,
        
        // Physical Information
        height: profileData.height ? parseFloat(profileData.height) : null,
        weight: profileData.weight ? parseFloat(profileData.weight) : null,
        
        // Health Information
        allergies: profileData.allergies,
        family_history: profileData.familyHistory,
        medical_conditions: profileData.conditions,
        
        // Emergency Contacts (Relatives)
        emergency_contacts: profileData.emergencyContacts || []
      });
      
      console.log('✅ User profile created successfully:', result);
      return result;
    } catch (error) {
      console.error('❌ Failed to create user profile:', error);
      throw error;
    }
  }

  /**
   * Get authenticated user's profile
   */
  async getMyProfile() {
    try {
      const result = await apiService.get('/user');
      console.log('✅ User profile fetched successfully:', result);
      return result;
    } catch (error) {
      console.error('❌ Failed to fetch user profile:', error);
      throw error;
    }
  }

  /**
   * Get user's health profile specifically
   */
  async getProfile() {
    try {
      const result = await apiService.get('/user-profile');
      console.log('✅ Health profile fetched successfully:', result);
      return result;
    } catch (error) {
      console.error('❌ Failed to fetch health profile:', error);
      throw error;
    }
  }
}

export default new UserProfileService();