// app/services/hospitalService.jsx
import apiService from './api';

const GOOGLE_PLACES_API_KEY = 'AIzaSyDbWN-hu7uM5UBSnAQ58oQuXNhAr8aBHT0';
const GOOGLE_PLACES_BASE_URL = 'https://maps.googleapis.com/maps/api/place';

class HospitalService {
  /**
   * Get nearby hospitals using Google Places API
   * @param {number} latitude - User's latitude
   * @param {number} longitude - User's longitude
   * @param {number} radius - Search radius in meters (default: 5000 = 5km)
   * @returns {Promise<Array>} Array of hospital objects
   */
  async getNearbyHospitals(latitude, longitude, radius = 10000) {
    try {
      console.log('🏥 Fetching nearby hospitals...', { latitude, longitude, radius });

      const url = `${GOOGLE_PLACES_BASE_URL}/nearbysearch/json?location=${latitude},${longitude}&radius=${radius}&type=hospital&key=${GOOGLE_PLACES_API_KEY}`;

      const response = await fetch(url);
      const data = await response.json();

      if (data.status !== 'OK' && data.status !== 'ZERO_RESULTS') {
        console.error('❌ Google Places API error:', data.status, data.error_message);
        throw new Error(data.error_message || 'Failed to fetch hospitals');
      }

      if (data.status === 'ZERO_RESULTS') {
        console.log('⚠️ No hospitals found nearby');
        return [];
      }

      // Transform the results to a cleaner format
      const hospitals = data.results.map((place) => ({
        id: place.place_id,
        name: place.name,
        address: place.vicinity || place.formatted_address,
        latitude: place.geometry.location.lat,
        longitude: place.geometry.location.lng,
        rating: place.rating || null,
        userRatingsTotal: place.user_ratings_total || 0,
        isOpen: place.opening_hours?.open_now ?? null,
        types: place.types || [],
        distance: this.calculateDistance(
          latitude,
          longitude,
          place.geometry.location.lat,
          place.geometry.location.lng
        ),
      }));

      // Sort by distance (nearest first)
      hospitals.sort((a, b) => a.distance - b.distance);

      console.log(`✅ Found ${hospitals.length} hospitals nearby`);
      return hospitals;
    } catch (error) {
      console.error('❌ Failed to fetch nearby hospitals:', error);
      throw error;
    }
  }

  /**
   * Get nearby pharmacies using Google Places API
   * @param {number} latitude - User's latitude
   * @param {number} longitude - User's longitude
   * @param {number} radius - Search radius in meters (default: 5000 = 5km)
   * @returns {Promise<Array>} Array of pharmacy objects
   */
  async getNearbyPharmacies(latitude, longitude, radius = 5000) {
    try {
      console.log('💊 Fetching nearby pharmacies...', { latitude, longitude, radius });

      const url = `${GOOGLE_PLACES_BASE_URL}/nearbysearch/json?location=${latitude},${longitude}&radius=${radius}&type=pharmacy&key=${GOOGLE_PLACES_API_KEY}`;

      const response = await fetch(url);
      const data = await response.json();

      if (data.status !== 'OK' && data.status !== 'ZERO_RESULTS') {
        console.error('❌ Google Places API error:', data.status, data.error_message);
        throw new Error(data.error_message || 'Failed to fetch pharmacies');
      }

      if (data.status === 'ZERO_RESULTS') {
        console.log('⚠️ No pharmacies found nearby');
        return [];
      }

      // Transform the results to a cleaner format
      const pharmacies = data.results.map((place) => ({
        id: place.place_id,
        name: place.name,
        address: place.vicinity || place.formatted_address,
        latitude: place.geometry.location.lat,
        longitude: place.geometry.location.lng,
        rating: place.rating || null,
        userRatingsTotal: place.user_ratings_total || 0,
        isOpen: place.opening_hours?.open_now ?? null,
        types: place.types || [],
        distance: this.calculateDistance(
          latitude,
          longitude,
          place.geometry.location.lat,
          place.geometry.location.lng
        ),
      }));

      // Sort by distance (nearest first)
      pharmacies.sort((a, b) => a.distance - b.distance);

      console.log(`✅ Found ${pharmacies.length} pharmacies nearby`);
      return pharmacies;
    } catch (error) {
      console.error('❌ Failed to fetch nearby pharmacies:', error);
      throw error;
    }
  }

  /**
   * Get detailed information about a specific hospital
   * @param {string} placeId - Google Places place_id
   * @returns {Promise<Object>} Hospital details
   */
  async getHospitalDetails(placeId) {
    try {
      const url = `${GOOGLE_PLACES_BASE_URL}/details/json?place_id=${placeId}&fields=name,formatted_address,formatted_phone_number,opening_hours,website,rating,user_ratings_total,email&key=${GOOGLE_PLACES_API_KEY}`;

      const response = await fetch(url);
      const data = await response.json();

      if (data.status !== 'OK') {
        throw new Error(data.error_message || 'Failed to fetch hospital details');
      }

      return {
        name: data.result.name,
        address: data.result.formatted_address,
        phone: data.result.formatted_phone_number || null,
        email: data.result.email || null, // Email might not always be available
        website: data.result.website || null,
        rating: data.result.rating || null,
        userRatingsTotal: data.result.user_ratings_total || 0,
        openingHours: data.result.opening_hours?.weekday_text || null,
      };
    } catch (error) {
      console.error('❌ Failed to fetch hospital details:', error);
      throw error;
    }
  }

  /**
   * Send health profile to hospital email
   * @param {string} hospitalEmail - Hospital email address
   * @param {string} hospitalName - Hospital name
   * @param {string} hospitalAddress - Hospital address (optional)
   * @returns {Promise<Object>} Response from API
   */
  async sendHealthProfile(hospitalEmail, hospitalName, hospitalAddress = null) {
    try {
      const response = await apiService.post('/hospital/send-health-profile', {
        hospital_email: hospitalEmail,
        hospital_name: hospitalName,
        hospital_address: hospitalAddress,
      });
      return response;
    } catch (error) {
      console.error('❌ Failed to send health profile:', error);
      throw error;
    }
  }

  /**
   * Calculate distance between two coordinates using Haversine formula
   * @param {number} lat1 - First latitude
   * @param {number} lon1 - First longitude
   * @param {number} lat2 - Second latitude
   * @param {number} lon2 - Second longitude
   * @returns {number} Distance in kilometers
   */
  calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371; // Radius of the Earth in km
    const dLat = this.toRad(lat2 - lat1);
    const dLon = this.toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.toRad(lat1)) *
        Math.cos(this.toRad(lat2)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  /**
   * Convert degrees to radians
   */
  toRad(degrees) {
    return (degrees * Math.PI) / 180;
  }

  /**
   * Format distance for display
   * @param {number} distanceKm - Distance in kilometers
   * @returns {string} Formatted distance string
   */
  formatDistance(distanceKm) {
    if (distanceKm < 1) {
      return `${Math.round(distanceKm * 1000)}m`;
    }
    return `${distanceKm.toFixed(1)}km`;
  }
}

export default new HospitalService();
