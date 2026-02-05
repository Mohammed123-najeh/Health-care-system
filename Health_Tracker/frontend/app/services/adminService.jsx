// app/services/adminService.jsx
import apiService from './api';

class AdminService {
  /**
   * Get all users with filters
   */
  async getUsers(params = {}) {
    try {
      const queryParams = new URLSearchParams();
      if (params.search) queryParams.append('search', params.search);
      if (params.role) queryParams.append('role', params.role);
      if (params.status) queryParams.append('status', params.status);
      if (params.sort) queryParams.append('sort', params.sort);
      if (params.order) queryParams.append('order', params.order);
      if (params.per_page) queryParams.append('per_page', params.per_page);
      if (params.page) queryParams.append('page', params.page);

      const queryString = queryParams.toString();
      const url = `/admin/users${queryString ? `?${queryString}` : ''}`;
      
      const result = await apiService.get(url);
      return result;
    } catch (error) {
      console.error('❌ Failed to fetch users:', error);
      throw error;
    }
  }

  /**
   * Get user details
   */
  async getUserDetails(userId) {
    try {
      const result = await apiService.get(`/admin/users/${userId}`);
      return result;
    } catch (error) {
      console.error('❌ Failed to fetch user details:', error);
      throw error;
    }
  }

  /**
   * Suspend a user
   */
  async suspendUser(userId, reason) {
    try {
      const result = await apiService.post(`/admin/users/${userId}/suspend`, {
        reason,
      });
      return result;
    } catch (error) {
      console.error('❌ Failed to suspend user:', error);
      throw error;
    }
  }

  /**
   * Activate a user
   */
  async activateUser(userId) {
    try {
      const result = await apiService.post(`/admin/users/${userId}/activate`);
      return result;
    } catch (error) {
      console.error('❌ Failed to activate user:', error);
      throw error;
    }
  }

  /**
   * Update user role
   */
  async updateUserRole(userId, role) {
    try {
      const result = await apiService.put(`/admin/users/${userId}/role`, {
        role,
      });
      return result;
    } catch (error) {
      console.error('❌ Failed to update user role:', error);
      throw error;
    }
  }

  /**
   * Delete a user
   */
  async deleteUser(userId) {
    try {
      const result = await apiService.delete(`/admin/users/${userId}`);
      return result;
    } catch (error) {
      console.error('❌ Failed to delete user:', error);
      throw error;
    }
  }

  /**
   * Get dashboard analytics
   */
  async getDashboardAnalytics() {
    try {
      const result = await apiService.get('/admin/analytics/dashboard');
      return result;
    } catch (error) {
      console.error('❌ Failed to fetch dashboard analytics:', error);
      throw error;
    }
  }

  /**
   * Get user growth data
   */
  async getUserGrowth(params = {}) {
    try {
      const queryParams = new URLSearchParams();
      if (params.period) queryParams.append('period', params.period);
      if (params.group_by) queryParams.append('group_by', params.group_by);

      const queryString = queryParams.toString();
      const url = `/admin/analytics/user-growth${queryString ? `?${queryString}` : ''}`;
      
      const result = await apiService.get(url);
      return result;
    } catch (error) {
      console.error('❌ Failed to fetch user growth:', error);
      throw error;
    }
  }

  /**
   * Get feature usage statistics
   */
  async getFeatureUsage() {
    try {
      const result = await apiService.get('/admin/analytics/feature-usage');
      return result;
    } catch (error) {
      console.error('❌ Failed to fetch feature usage:', error);
      throw error;
    }
  }

  /**
   * Get health trends
   */
  async getHealthTrends() {
    try {
      const result = await apiService.get('/admin/analytics/health-trends');
      return result;
    } catch (error) {
      console.error('❌ Failed to fetch health trends:', error);
      throw error;
    }
  }

  /**
   * Get system metrics
   */
  async getSystemMetrics() {
    try {
      const result = await apiService.get('/admin/analytics/system-metrics');
      return result;
    } catch (error) {
      console.error('❌ Failed to fetch system metrics:', error);
      throw error;
    }
  }

  /**
   * Get AI usage statistics
   */
  async getAIUsage() {
    try {
      const result = await apiService.get('/admin/analytics/ai-usage');
      return result;
    } catch (error) {
      console.error('❌ Failed to fetch AI usage:', error);
      throw error;
    }
  }
}

export default new AdminService();
