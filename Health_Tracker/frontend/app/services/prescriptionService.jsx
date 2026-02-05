// app/services/prescriptionService.jsx
import apiService from './api';

class PrescriptionService {
  /**
   * Create prescription
   */
  async createPrescription(prescriptionData) {
    try {
      const result = await apiService.post('/prescriptions', prescriptionData);
      return result;
    } catch (error) {
      console.error('❌ Failed to create prescription:', error);
      throw error;
    }
  }

  /**
   * Get prescriptions
   */
  async getPrescriptions(params = {}) {
    try {
      const result = await apiService.get('/prescriptions', { params });
      return result;
    } catch (error) {
      console.error('❌ Failed to get prescriptions:', error);
      throw error;
    }
  }

  /**
   * Get specific prescription
   */
  async getPrescription(prescriptionId) {
    try {
      const result = await apiService.get(`/prescriptions/${prescriptionId}`);
      return result;
    } catch (error) {
      console.error('❌ Failed to get prescription:', error);
      throw error;
    }
  }

  /**
   * Update prescription
   */
  async updatePrescription(prescriptionId, prescriptionData) {
    try {
      const result = await apiService.put(`/prescriptions/${prescriptionId}`, prescriptionData);
      return result;
    } catch (error) {
      console.error('❌ Failed to update prescription:', error);
      throw error;
    }
  }

  /**
   * Cancel prescription
   */
  async cancelPrescription(prescriptionId) {
    try {
      const result = await apiService.delete(`/prescriptions/${prescriptionId}`);
      return result;
    } catch (error) {
      console.error('❌ Failed to cancel prescription:', error);
      throw error;
    }
  }

  /**
   * Get patient prescriptions
   */
  async getPatientPrescriptions(patientId, params = {}) {
    try {
      const result = await apiService.get(`/prescriptions/patient/${patientId}`, { params });
      return result;
    } catch (error) {
      console.error('❌ Failed to get patient prescriptions:', error);
      throw error;
    }
  }

  /**
   * Request prescription refill (patient action)
   */
  async requestRefill(prescriptionId) {
    try {
      const result = await apiService.post(`/prescriptions/${prescriptionId}/refill`);
      return result;
    } catch (error) {
      console.error('❌ Failed to request refill:', error);
      throw error;
    }
  }
}

export default new PrescriptionService();
