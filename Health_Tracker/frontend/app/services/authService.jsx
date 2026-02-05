// app/services/authService.jsx
import apiService from './api';
import storage from '../utils/storage';

class AuthService {
  /**
   * User Registration
   */
  async register(userData) {
    try {
      const result = await apiService.post('/register', {
        first_name: userData.firstName,
        last_name: userData.lastName,
        email: userData.email,
        password: userData.password,
        role: userData.role || 'user', // Default to 'user' if not specified
      });
      
      // Store token and user data after successful registration
      if (result.status === 'success' && result.data?.token) {
        await storage.saveToken(result.data.token);
        await storage.saveUser(result.data.user);
        console.log('✅ Registration successful & token stored');
      }
      
      return result;
    } catch (error) {
      console.error('❌ Registration failed:', error);
      throw error;
    }
  }

  /**
   * User Login
   */
  async login(email, password) {
    try {
      const result = await apiService.post('/login', {
        email,
        password,
      });
      
      // Store token and user data after successful login
      if (result.status === 'success' && result.data?.token) {
        await storage.saveToken(result.data.token);
        await storage.saveUser(result.data.user);
        console.log('✅ Login successful & token stored');
      }
      
      return result;
    } catch (error) {
      console.error('❌ Login failed:', error);
      throw error;
    }
  }

  /**
   * User Logout
   */
  async logout() {
    try {
      // Call logout endpoint (will delete token on server)
      await apiService.post('/logout');
      
      // Clear local storage
      await storage.clearAll();
      console.log('✅ Logout successful');
      return true;
    } catch (error) {
      console.error('❌ Logout failed:', error);
      // Even if API call fails, clear local data
      await storage.clearAll();
      return false;
    }
  }

  async changePassword(currentPassword, newPassword, confirmPassword) {
    try {
      const result = await apiService.post('/change-password', {
        current_password: currentPassword,
        new_password: newPassword,
        new_password_confirmation: confirmPassword,
      });

      return result;
    } catch (error) {
      console.error('❌ Password update failed:', error);
      throw error;
    }
  }

  async requestPasswordReset(email) {
    try {
      const result = await apiService.post('/forgot-password', {
        email,
      });

      return result;
    } catch (error) {
      console.error('❌ Password reset request failed:', error);
      throw error;
    }
  }

  async resetPassword(email, otpCode, newPassword, confirmPassword) {
    try {
      const result = await apiService.post('/reset-password', {
        email,
        otp_code: otpCode,
        password: newPassword,
        password_confirmation: confirmPassword,
      });

      return result;
    } catch (error) {
      console.error('❌ Password reset failed:', error);
      throw error;
    }
  }

  /**
   * Get current user from storage
   */
  async getCurrentUser() {
    try {
      return await storage.getUser();
    } catch (error) {
      console.error('❌ Error getting current user:', error);
      return null;
    }
  }

  /**
   * Check if user is authenticated
   */
  async isAuthenticated() {
    const token = await storage.getToken();
    return !!token;
  }

  /**
   * Get current user from API
   */
  async fetchCurrentUser() {
    try {
      const result = await apiService.get('/user');
      return result;
    } catch (error) {
      console.error('❌ Error fetching current user:', error);
      throw error;
    }
  }

  /**
   * Get route based on user role
   */
  getRoleBasedRoute(user) {
    if (!user) return '/(tabs)/home';
    
    const role = user.role || 'user';
    
    switch (role) {
      case 'admin':
        return '/(admin)/dashboard';
      case 'doctor':
        return '/(tabs)/doctor-home'; // Doctor dashboard
      case 'user':
      default:
        return '/(tabs)/home';
    }
  }
}

export default new AuthService();