// app/services/appointmentService.jsx
import apiService from './api';

class AppointmentService {
  /**
   * Create appointment request
   */
  async createAppointment(appointmentData) {
    try {
      const result = await apiService.post('/appointments', appointmentData);
      return result;
    } catch (error) {
      console.error('❌ Failed to create appointment:', error);
      throw error;
    }
  }

  /**
   * Get appointments
   */
  async getAppointments(params = {}) {
    try {
      const result = await apiService.get('/appointments', { params });
      return result;
    } catch (error) {
      console.error('❌ Failed to get appointments:', error);
      throw error;
    }
  }

  /**
   * Get upcoming appointments
   */
  async getUpcomingAppointments(params = {}) {
    try {
      const result = await apiService.get('/appointments/upcoming', { params });
      return result;
    } catch (error) {
      console.error('❌ Failed to get upcoming appointments:', error);
      throw error;
    }
  }

  /**
   * Get specific appointment
   */
  async getAppointment(appointmentId) {
    try {
      const result = await apiService.get(`/appointments/${appointmentId}`);
      return result;
    } catch (error) {
      console.error('❌ Failed to get appointment:', error);
      throw error;
    }
  }

  /**
   * Update appointment
   */
  async updateAppointment(appointmentId, appointmentData) {
    try {
      const result = await apiService.put(`/appointments/${appointmentId}`, appointmentData);
      return result;
    } catch (error) {
      console.error('❌ Failed to update appointment:', error);
      throw error;
    }
  }

  /**
   * Confirm appointment (doctor action)
   */
  async confirmAppointment(appointmentId) {
    try {
      const result = await apiService.post(`/appointments/${appointmentId}/confirm`);
      return result;
    } catch (error) {
      console.error('❌ Failed to confirm appointment:', error);
      throw error;
    }
  }

  /**
   * Cancel appointment
   */
  async cancelAppointment(appointmentId, cancellationReason) {
    try {
      const result = await apiService.post(`/appointments/${appointmentId}/cancel`, {
        cancellation_reason: cancellationReason
      });
      return result;
    } catch (error) {
      console.error('❌ Failed to cancel appointment:', error);
      throw error;
    }
  }

  /**
   * Mark appointment as completed (doctor action)
   */
  async completeAppointment(appointmentId) {
    try {
      const result = await apiService.post(`/appointments/${appointmentId}/complete`);
      return result;
    } catch (error) {
      console.error('❌ Failed to complete appointment:', error);
      throw error;
    }
  }

  /**
   * Set doctor availability
   */
  async setAvailability(payload) {
    try {
      // payload shape expected by backend:
      // { availability: {...}, slot_duration: number, advance_booking_days: number }
      const body = payload && typeof payload === 'object' ? payload : { availability: payload };
      const result = await apiService.put('/appointments/availability', body);
      return result;
    } catch (error) {
      console.error('❌ Failed to set availability:', error);
      throw error;
    }
  }

  /**
   * Get doctor availability
   */
  async getDoctorAvailability(doctorId, date) {
    try {
      const result = await apiService.get(`/appointments/doctors/${doctorId}/availability`, {
        params: { date }
      });
      return result;
    } catch (error) {
      console.error('❌ Failed to get doctor availability:', error);
      throw error;
    }
  }
}

export default new AppointmentService();
