// app/services/doctorConnectionService.jsx
import apiService from './api';

class DoctorConnectionService {
  /**
   * Send connection request to a patient
   */
  async sendRequest(targetUserId, requestedBy, connectionNotes, permissions = 'full_access') {
    try {
      const result = await apiService.post('/doctor-connections/request', {
        target_user_id: targetUserId,
        requested_by: requestedBy,
        connection_notes: connectionNotes,
        permissions: permissions,
      });
      return result;
    } catch (error) {
      // Don't log expected errors (e.g., "Connection request already exists")
      const errorMessage = error?.message || error?.toString() || '';
      const isExpectedError = errorMessage.includes('Connection request already exists') ||
                             errorMessage.includes('already exists');
      
      if (!isExpectedError) {
        console.error('❌ Failed to send connection request:', error);
      }
      throw error;
    }
  }

  /**
   * Get pending connection requests
   */
  async getPendingRequests() {
    try {
      const result = await apiService.get('/doctor-connections/pending');
      return result;
    } catch (error) {
      // Don't log expected errors (e.g., "Only patients can view pending requests")
      const errorMessage = error?.message || error?.toString() || '';
      const isExpectedError = errorMessage.includes('Only patients') || 
                             errorMessage.includes('Only patients can');
      
      if (!isExpectedError) {
        console.error('❌ Failed to get pending requests:', error);
      }
      throw error;
    }
  }

  /**
   * Accept connection request
   */
  async acceptRequest(requestId) {
    try {
      const result = await apiService.post(`/doctor-connections/${requestId}/accept`);
      return result;
    } catch (error) {
      console.error('❌ Failed to accept request:', error);
      throw error;
    }
  }

  /**
   * Decline connection request
   */
  async declineRequest(requestId) {
    try {
      const result = await apiService.post(`/doctor-connections/${requestId}/decline`);
      return result;
    } catch (error) {
      console.error('❌ Failed to decline request:', error);
      throw error;
    }
  }

  /**
   * Get connected patients (for doctors)
   */
  async getConnectedPatients(params = {}) {
    try {
      const result = await apiService.get('/doctor-connections/patients', { params });
      return result;
    } catch (error) {
      // Don't log expected errors (e.g., "Only doctors can view connected patients")
      const errorMessage = error?.message || error?.toString() || '';
      const isExpectedError = errorMessage.includes('Only doctors') || 
                             errorMessage.includes('Only doctors can');
      
      if (isExpectedError) {
        // Return empty result instead of throwing for expected role-based errors
        return {
          status: 'success',
          data: { patients: [], pagination: { total: 0, per_page: 20, current_page: 1, last_page: 1 } }
        };
      }
      
      console.error('❌ Failed to get connected patients:', error);
      throw error;
    }
  }

  /**
   * Get connected doctors (for patients)
   */
  async getConnectedDoctors(params = {}) {
    try {
      const result = await apiService.get('/doctor-connections/doctors', { params });
      return result;
    } catch (error) {
      // Don't log expected errors (e.g., "Only patients can view connected doctors")
      const errorMessage = error?.message || error?.toString() || '';
      const isExpectedError = errorMessage.includes('Only patients') || 
                             errorMessage.includes('Only patients can');
      
      if (!isExpectedError) {
        console.error('❌ Failed to get connected doctors:', error);
      }
      throw error;
    }
  }

  /**
   * Revoke connection
   */
  async revokeConnection(connectionId, revokedReason) {
    try {
      const result = await apiService.delete(`/doctor-connections/${connectionId}`, {
        data: { revoked_reason: revokedReason }
      });
      return result;
    } catch (error) {
      console.error('❌ Failed to revoke connection:', error);
      throw error;
    }
  }

  /**
   * Update connection permissions
   */
  async updatePermissions(connectionId, permissions) {
    try {
      const result = await apiService.put(`/doctor-connections/${connectionId}/permissions`, {
        permissions: permissions
      });
      return result;
    } catch (error) {
      console.error('❌ Failed to update permissions:', error);
      throw error;
    }
  }

  /**
   * Search for patients (doctor action)
   */
  async searchPatients(search) {
    try {
      const result = await apiService.get('/doctor-connections/search-patients', {
        params: { search }
      });
      return result;
    } catch (error) {
      console.error('❌ Failed to search patients:', error);
      throw error;
    }
  }

  /**
   * Search for doctors (patient action)
   */
  async searchDoctors(search, specialization) {
    try {
      const result = await apiService.get('/doctor-connections/search-doctors', {
        params: { search, specialization }
      });
      return result;
    } catch (error) {
      console.error('❌ Failed to search doctors:', error);
      throw error;
    }
  }
}

export default new DoctorConnectionService();
