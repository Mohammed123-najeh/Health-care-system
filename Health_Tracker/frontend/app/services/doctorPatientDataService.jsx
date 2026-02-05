// app/services/doctorPatientDataService.jsx
import apiService from './api';

class DoctorPatientDataService {
  /**
   * Get patient health profile
   */
  async getPatientProfile(patientId) {
    try {
      const result = await apiService.get(`/doctors/patients/${patientId}/profile`);
      return result;
    } catch (error) {
      console.error('❌ Failed to get patient profile:', error);
      throw error;
    }
  }

  /**
   * Get patient lab reports
   */
  async getPatientLabReports(patientId, params = {}) {
    try {
      const result = await apiService.get(`/doctors/patients/${patientId}/lab-reports`, { params });
      return result;
    } catch (error) {
      console.error('❌ Failed to get patient lab reports:', error);
      throw error;
    }
  }

  /**
   * Get specific patient lab report
   */
  async getPatientLabReport(patientId, reportId) {
    try {
      const result = await apiService.get(`/doctors/patients/${patientId}/lab-reports/${reportId}`);
      return result;
    } catch (error) {
      console.error('❌ Failed to get patient lab report:', error);
      throw error;
    }
  }

  /**
   * Add doctor note to lab report
   */
  async addReportNote(patientId, reportId, note) {
    try {
      const result = await apiService.post(`/doctors/patients/${patientId}/lab-reports/${reportId}/notes`, {
        note: note
      });
      return result;
    } catch (error) {
      console.error('❌ Failed to add report note:', error);
      throw error;
    }
  }

  /**
   * Get patient medications
   */
  async getPatientMedications(patientId, params = {}) {
    try {
      const result = await apiService.get(`/doctors/patients/${patientId}/medications`, { params });
      return result;
    } catch (error) {
      console.error('❌ Failed to get patient medications:', error);
      throw error;
    }
  }

  /**
   * Get patient doctor visits
   */
  async getPatientDoctorVisits(patientId) {
    try {
      const result = await apiService.get(`/doctors/patients/${patientId}/visits`);
      return result;
    } catch (error) {
      console.error('❌ Failed to get patient doctor visits:', error);
      throw error;
    }
  }

  /**
   * Get patient AI conversations
   */
  async getPatientConversations(patientId) {
    try {
      const result = await apiService.get(`/doctors/patients/${patientId}/conversations`);
      return result;
    } catch (error) {
      console.error('❌ Failed to get patient conversations:', error);
      throw error;
    }
  }

  /**
   * Get comprehensive patient summary
   */
  async getPatientSummary(patientId) {
    try {
      const result = await apiService.get(`/doctors/patients/${patientId}/summary`);
      return result;
    } catch (error) {
      console.error('❌ Failed to get patient summary:', error);
      throw error;
    }
  }
}

export default new DoctorPatientDataService();
