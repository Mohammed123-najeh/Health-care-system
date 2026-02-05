import React, { useEffect, useState } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  ScrollView,
  Pressable,
  ActivityIndicator,
  Alert,
  Linking,
  Platform,
  Dimensions,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Image,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import * as Location from 'expo-location';
import hospitalService from '../services/hospitalService';
import Sidebar from '../components/Sidebar';
// Note: react-native-maps is not available in Expo Go, using static map images instead

// Helper to build Google Maps URLs
const buildGoogleMapsUrl = (userLocation, hospitals) => {
  if (!userLocation) return null;
  const center = `${userLocation.latitude},${userLocation.longitude}`;
  return `https://www.google.com/maps/search/?api=1&query=${center}`;
};

// Helper to build Google Maps Static API URL (for map image)
const buildStaticMapUrl = (userLocation, hospitals) => {
  if (!userLocation) return null;
  
  const apiKey = 'AIzaSyDbWN-hu7uM5UBSnAQ58oQuXNhAr8aBHT0';
  const center = `${userLocation.latitude},${userLocation.longitude}`;
  const zoom = 13;
  const size = '600x300';
  
  // Build markers: user (blue) + hospitals (red)
  const markers = [
    `color:blue|label:You|${userLocation.latitude},${userLocation.longitude}`,
    ...hospitals.slice(0, 10).map(h => `color:red|label:H|${h.latitude},${h.longitude}`)
  ].join('&markers=');
  
  return `https://maps.googleapis.com/maps/api/staticmap?center=${center}&zoom=${zoom}&size=${size}&markers=${markers}&key=${apiKey}`;
};

const { width, height } = Dimensions.get('window');

export default function QuickRisk() {
  const [userLocation, setUserLocation] = useState(null);
  const [hospitals, setHospitals] = useState([]);
  const [loadingHospitals, setLoadingHospitals] = useState(false);
  const [locationPermission, setLocationPermission] = useState(null);
  const [mapRegion, setMapRegion] = useState(null);
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [sendingEmail, setSendingEmail] = useState(false);
  const [emailModalVisible, setEmailModalVisible] = useState(false);
  const [selectedHospital, setSelectedHospital] = useState(null);
  const [hospitalEmail, setHospitalEmail] = useState('');

  useEffect(() => {
    requestLocationPermission();
  }, []);

  const requestLocationPermission = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      setLocationPermission(status);

      if (status === 'granted') {
        await getCurrentLocation();
      } else {
        Alert.alert(
          'Location Permission Required',
          'Please enable location access to find nearby hospitals.',
          [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Open Settings',
              onPress: () => Linking.openSettings(),
            },
          ]
        );
      }
    } catch (error) {
      console.error('Error requesting location permission:', error);
      setLocationPermission('denied');
    }
  };

  const getCurrentLocation = async () => {
    try {
      setLoadingHospitals(true);
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const { latitude, longitude } = location.coords;
      setUserLocation({ latitude, longitude });

      // Set map region
      const region = {
        latitude,
        longitude,
        latitudeDelta: 0.05,
        longitudeDelta: 0.05,
      };
      setMapRegion(region);

      // Fetch nearby hospitals
      await fetchNearbyHospitals(latitude, longitude);
    } catch (error) {
      console.error('Error getting location:', error);
      Alert.alert('Error', 'Unable to get your location. Please check your location settings.');
      setLoadingHospitals(false);
    }
  };

  const fetchNearbyHospitals = async (latitude, longitude) => {
    try {
      const hospitalsList = await hospitalService.getNearbyHospitals(latitude, longitude, 5000);
      setHospitals(hospitalsList);
    } catch (error) {
      console.error('Error fetching hospitals:', error);
      Alert.alert('Error', 'Unable to find nearby hospitals. Please try again.');
    } finally {
      setLoadingHospitals(false);
    }
  };

  const handleSendHealthProfile = async (hospital) => {
    try {
      setSendingEmail(true);

      // TESTING: Use fixed email for now
      const testEmail = 'mohammed.xxmoxx@gmail.com';

      // Send health profile
      const response = await hospitalService.sendHealthProfile(
        testEmail,
        hospital.name,
        hospital.address
      );

      const message = response?.data?.emails_sent 
        ? `Health profile sent to ${response.data.emails_sent} recipient(s)${response.data.recipients?.length ? ':\n' + response.data.recipients.join('\n') : ''}`
        : response?.message || `Health profile sent to ${hospital.name}`;
      
      Alert.alert(
        'Success',
        message,
        [{ text: 'OK' }]
      );
    } catch (error) {
      console.error('Failed to send health profile:', error);
      Alert.alert(
        'Error',
        'Failed to send health profile. Please try again.',
        [{ text: 'OK' }]
      );
    } finally {
      setSendingEmail(false);
    }
  };

  const handleGoToHospital = (hospital) => {
    // Just open navigation
    openNavigation(hospital.latitude, hospital.longitude);
  };

  const handleSendEmailAndNavigate = async () => {
    if (!selectedHospital || !hospitalEmail.trim()) {
      Alert.alert('Error', 'Please enter a valid email address');
      return;
    }

    try {
      setSendingEmail(true);
      setEmailModalVisible(false);

      await hospitalService.sendHealthProfile(
        hospitalEmail.trim(),
        selectedHospital.name,
        selectedHospital.address
      );

      Alert.alert(
        'Success',
        `Health profile sent to ${selectedHospital.name}`,
        [{ text: 'OK' }]
      );

      openNavigation(selectedHospital.latitude, selectedHospital.longitude);
      setSelectedHospital(null);
      setHospitalEmail('');
    } catch (error) {
      console.error('Failed to send health profile:', error);
      Alert.alert(
        'Error',
        'Failed to send health profile. Opening navigation anyway.',
        [{ text: 'OK' }]
      );
      if (selectedHospital) {
        openNavigation(selectedHospital.latitude, selectedHospital.longitude);
      }
    } finally {
      setSendingEmail(false);
    }
  };

  const handleSkipEmail = () => {
    if (selectedHospital) {
      openNavigation(selectedHospital.latitude, selectedHospital.longitude);
    }
    setEmailModalVisible(false);
    setSelectedHospital(null);
    setHospitalEmail('');
  };

  const openNavigation = (latitude, longitude) => {
    const url = Platform.select({
      ios: `maps://maps.apple.com/?daddr=${latitude},${longitude}`,
      android: `google.navigation:q=${latitude},${longitude}`,
    });

    const fallbackUrl = `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`;

    Linking.canOpenURL(url)
      .then((supported) => {
        if (supported) {
          return Linking.openURL(url);
        } else {
          return Linking.openURL(fallbackUrl);
        }
      })
      .catch((err) => {
        console.error('Error opening navigation:', err);
        Linking.openURL(fallbackUrl);
      });
  };

  const toggleSidebar = () => {
    setSidebarVisible(!sidebarVisible);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <View style={{ position: 'absolute', inset: 0 }}>
        <LinearGradient
          colors={['#ef4444', '#7f1d1d']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{ flex: 1 }}
        />
      </View>

      {/* Header */}
      <View style={{ paddingHorizontal: 20, paddingTop: 20, paddingBottom: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Pressable
            onPress={toggleSidebar}
            style={{
              width: 44,
              height: 44,
              borderRadius: 22,
              backgroundColor: 'rgba(255,255,255,0.2)',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <MaterialIcons name="menu" size={24} color="#ffffff" />
          </Pressable>

          <Text style={{ fontSize: 18, fontWeight: '800', color: '#ffffff', textTransform: 'uppercase', letterSpacing: 1 }}>
            Quick Risk
          </Text>

          <Pressable
            onPress={() => router.replace('/(tabs)/home')}
            style={{
              width: 44,
              height: 44,
              borderRadius: 22,
              backgroundColor: 'rgba(255,255,255,0.2)',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <MaterialIcons name="arrow-back" size={24} color="#ffffff" />
          </Pressable>
        </View>
      </View>

      <ScrollView
        style={{
          flex: 1,
          backgroundColor: '#ffffff',
          borderTopLeftRadius: 32,
          borderTopRightRadius: 32,
          paddingTop: 24,
        }}
        contentContainerStyle={{ paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
      >
        <View style={{ paddingHorizontal: 20 }}>
          {/* Info Card */}
          <View
            style={{
              backgroundColor: '#fee2e2',
              borderRadius: 24,
              padding: 20,
              marginBottom: 20,
              borderWidth: 2,
              borderColor: '#fecaca',
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
              <MaterialIcons name="local-hospital" size={28} color="#dc2626" />
              <Text style={{ fontSize: 18, fontWeight: '800', color: '#991b1b', marginLeft: 12 }}>
                Find Nearest Hospitals
              </Text>
            </View>
            <Text style={{ fontSize: 14, color: '#991b1b', lineHeight: 20 }}>
              In case of emergency, quickly locate the nearest hospitals and get directions instantly.
            </Text>
          </View>

          {/* Map Section */}
          {locationPermission === 'granted' && userLocation && mapRegion ? (
            (() => {
              // Show interactive map image that opens Google Maps
              const mapsUrl = buildGoogleMapsUrl(userLocation, hospitals);
              const staticMapUrl = buildStaticMapUrl(userLocation, hospitals);
              
              return (
                <Pressable
                  onPress={() => {
                    if (mapsUrl) {
                      Linking.openURL(mapsUrl);
                    } else {
                      const fallbackUrl = `https://www.google.com/maps/search/?api=1&query=${userLocation.latitude},${userLocation.longitude}`;
                      Linking.openURL(fallbackUrl);
                    }
                  }}
                  style={{
                    height: 300,
                    borderRadius: 20,
                    overflow: 'hidden',
                    marginBottom: 20,
                    borderWidth: 1,
                    borderColor: '#e5e7eb',
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: 4 },
                    shadowOpacity: 0.1,
                    shadowRadius: 12,
                    elevation: 5,
                    backgroundColor: '#f3f4f6',
                    position: 'relative',
                  }}
                >
                  {staticMapUrl ? (
                    <>
                      {/* Map Image */}
                      <View style={{ width: '100%', height: '100%', position: 'absolute' }}>
                        {Platform.OS === 'web' ? (
                          <img 
                            src={staticMapUrl} 
                            alt="Map" 
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                          />
                        ) : (
                          <Image
                            source={{ uri: staticMapUrl }}
                            style={{ width: '100%', height: '100%' }}
                            resizeMode="cover"
                          />
                        )}
                      </View>
                      {/* Overlay with info */}
                      <View style={{ 
                        position: 'absolute', 
                        bottom: 0, 
                        left: 0, 
                        right: 0, 
                        backgroundColor: 'rgba(255, 255, 255, 0.95)',
                        padding: 12,
                        borderTopLeftRadius: 20,
                        borderTopRightRadius: 20,
                      }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                          <View style={{ flex: 1 }}>
                            <Text style={{ fontSize: 14, fontWeight: '600', color: '#111827' }}>
                              Tap to open in Google Maps
                            </Text>
                            <Text style={{ fontSize: 12, color: '#6b7280', marginTop: 4 }}>
                              {hospitals.length > 0 
                                ? `${hospitals.length} nearby hospital${hospitals.length !== 1 ? 's' : ''} found`
                                : 'View your location'}
                            </Text>
                          </View>
                          <MaterialIcons name="open-in-new" size={20} color="#ef4444" />
                        </View>
                      </View>
                    </>
                  ) : (
                    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                      <MaterialIcons name="map" size={64} color="#ef4444" />
                      <Text style={{ marginTop: 16, fontSize: 16, fontWeight: '600', color: '#111827' }}>
                        Tap to open map
                      </Text>
                      <Text style={{ marginTop: 8, fontSize: 14, color: '#6b7280', textAlign: 'center', paddingHorizontal: 20 }}>
                        {hospitals.length > 0 
                          ? `${hospitals.length} nearby hospital${hospitals.length !== 1 ? 's' : ''} found`
                          : 'View your location on map'}
                      </Text>
                    </View>
                  )}
                </Pressable>
              );
            })()
          ) : null}

          {locationPermission === 'granted' && userLocation ? (
            <>
              {loadingHospitals ? (
                <View style={{ paddingVertical: 40, alignItems: 'center' }}>
                  <ActivityIndicator size="large" color="#ef4444" />
                  <Text style={{ marginTop: 16, color: '#6b7280', fontSize: 16, fontWeight: '500' }}>
                    Finding nearby hospitals...
                  </Text>
                </View>
              ) : hospitals.length > 0 ? (
                <View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
                    <MaterialIcons name="list" size={22} color="#111827" />
                    <Text style={{ fontSize: 18, fontWeight: '800', color: '#111827', marginLeft: 8 }}>
                      Nearby Hospitals ({hospitals.length})
                    </Text>
                  </View>

                  {hospitals.slice(0, 10).map((hospital) => (
                    <View
                      key={hospital.id}
                      style={{
                        backgroundColor: '#f9fafb',
                        borderRadius: 16,
                        padding: 16,
                        marginBottom: 12,
                        borderWidth: 1,
                        borderColor: '#e5e7eb',
                        shadowColor: '#000',
                        shadowOffset: { width: 0, height: 2 },
                        shadowOpacity: 0.05,
                        shadowRadius: 4,
                        elevation: 2,
                      }}
                    >
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <View style={{ flex: 1 }}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
                            <MaterialIcons name="local-hospital" size={20} color="#ef4444" />
                            <Text style={{ fontSize: 17, fontWeight: '700', color: '#111827', marginLeft: 8, flex: 1 }}>
                              {hospital.name}
                            </Text>
                          </View>
                          <Text style={{ fontSize: 13, color: '#6b7280', marginBottom: 8, marginLeft: 28 }}>
                            {hospital.address}
                          </Text>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, marginLeft: 28 }}>
                            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                              <MaterialIcons name="location-on" size={16} color="#ef4444" />
                              <Text style={{ fontSize: 13, color: '#ef4444', fontWeight: '600', marginLeft: 4 }}>
                                {hospitalService.formatDistance(hospital.distance)}
                              </Text>
                            </View>
                            {hospital.rating && (
                              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                <MaterialIcons name="star" size={16} color="#f59e0b" />
                                <Text style={{ fontSize: 13, color: '#6b7280', marginLeft: 4 }}>
                                  {hospital.rating.toFixed(1)} ({hospital.userRatingsTotal})
                                </Text>
                              </View>
                            )}
                            {hospital.isOpen !== null && (
                              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                <MaterialIcons 
                                  name={hospital.isOpen ? "check-circle" : "cancel"} 
                                  size={16} 
                                  color={hospital.isOpen ? "#10b981" : "#ef4444"} 
                                />
                                <Text style={{ fontSize: 13, color: hospital.isOpen ? "#10b981" : "#ef4444", marginLeft: 4 }}>
                                  {hospital.isOpen ? "Open" : "Closed"}
                                </Text>
                              </View>
                            )}
                          </View>
                        </View>
                      </View>
                      
                      {/* Action Buttons */}
                      <View style={{ flexDirection: 'row', gap: 12, marginTop: 12 }}>
                        <Pressable
                          onPress={() => handleSendHealthProfile(hospital)}
                          disabled={sendingEmail}
                          style={{
                            flex: 1,
                            backgroundColor: sendingEmail ? '#9ca3af' : '#10b981',
                            borderRadius: 12,
                            paddingVertical: 12,
                            paddingHorizontal: 16,
                            alignItems: 'center',
                            justifyContent: 'center',
                            shadowColor: '#10b981',
                            shadowOffset: { width: 0, height: 2 },
                            shadowOpacity: 0.3,
                            shadowRadius: 4,
                            elevation: 3,
                            opacity: sendingEmail ? 0.6 : 1,
                          }}
                        >
                          {sendingEmail ? (
                            <ActivityIndicator size="small" color="#ffffff" />
                          ) : (
                            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                              <MaterialIcons name="email" size={18} color="#ffffff" />
                              <Text style={{ color: '#ffffff', fontWeight: '600', fontSize: 14, marginLeft: 6 }}>
                                Send Profile
                              </Text>
                            </View>
                          )}
                        </Pressable>

                        <Pressable
                          onPress={() => handleGoToHospital(hospital)}
                          style={{
                            flex: 1,
                            backgroundColor: '#ef4444',
                            borderRadius: 12,
                            paddingVertical: 12,
                            paddingHorizontal: 16,
                            alignItems: 'center',
                            justifyContent: 'center',
                            shadowColor: '#ef4444',
                            shadowOffset: { width: 0, height: 2 },
                            shadowOpacity: 0.3,
                            shadowRadius: 4,
                            elevation: 3,
                          }}
                        >
                          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                            <MaterialIcons name="directions" size={18} color="#ffffff" />
                            <Text style={{ color: '#ffffff', fontWeight: '600', fontSize: 14, marginLeft: 6 }}>
                              Go
                            </Text>
                          </View>
                        </Pressable>
                      </View>
                    </View>
                  ))}
                </View>
              ) : (
                <View style={{ paddingVertical: 40, alignItems: 'center' }}>
                  <MaterialIcons name="location-off" size={64} color="#9ca3af" />
                  <Text style={{ marginTop: 16, color: '#6b7280', fontSize: 16, fontWeight: '500', textAlign: 'center' }}>
                    No hospitals found nearby
                  </Text>
                  <Text style={{ marginTop: 8, color: '#9ca3af', fontSize: 14, textAlign: 'center' }}>
                    Try increasing the search radius or check your location settings
                  </Text>
                </View>
              )}
            </>
          ) : locationPermission === 'denied' ? (
            <View style={{ paddingVertical: 40, alignItems: 'center' }}>
              <MaterialIcons name="location-off" size={64} color="#9ca3af" />
              <Text style={{ marginTop: 16, color: '#6b7280', fontSize: 16, fontWeight: '500', textAlign: 'center', marginBottom: 20 }}>
                Location access is required to find nearby hospitals
              </Text>
              <Pressable
                onPress={requestLocationPermission}
                style={{
                  backgroundColor: '#ef4444',
                  borderRadius: 12,
                  paddingHorizontal: 24,
                  paddingVertical: 14,
                }}
              >
                <Text style={{ color: '#ffffff', fontWeight: '600', fontSize: 16 }}>
                  Enable Location
                </Text>
              </Pressable>
            </View>
          ) : (
            <View style={{ paddingVertical: 40, alignItems: 'center' }}>
              <ActivityIndicator size="large" color="#ef4444" />
              <Text style={{ marginTop: 16, color: '#6b7280', fontSize: 16, fontWeight: '500' }}>
                Requesting location access...
              </Text>
            </View>
          )}
        </View>
      </ScrollView>

      {/* Email Input Modal */}
      <Modal
        visible={emailModalVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setEmailModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.5)' }}
        >
          <View
            style={{
              backgroundColor: '#ffffff',
              borderRadius: 20,
              padding: 24,
              width: '90%',
              maxWidth: 400,
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.3,
              shadowRadius: 12,
              elevation: 10,
            }}
          >
            <Text style={{ fontSize: 20, fontWeight: '800', color: '#111827', marginBottom: 8 }}>
              Hospital Email Required
            </Text>
            <Text style={{ fontSize: 14, color: '#6b7280', marginBottom: 20 }}>
              Please enter the email address for {selectedHospital?.name} to send your health profile:
            </Text>

            <TextInput
              style={{
                borderWidth: 1,
                borderColor: '#e5e7eb',
                borderRadius: 12,
                padding: 14,
                fontSize: 16,
                marginBottom: 20,
                backgroundColor: '#f9fafb',
              }}
              placeholder="hospital@example.com"
              placeholderTextColor="#9ca3af"
              value={hospitalEmail}
              onChangeText={setHospitalEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />

            <View style={{ flexDirection: 'row', gap: 12 }}>
              <Pressable
                onPress={handleSkipEmail}
                style={{
                  flex: 1,
                  backgroundColor: '#f3f4f6',
                  borderRadius: 12,
                  padding: 14,
                  alignItems: 'center',
                }}
              >
                <Text style={{ color: '#6b7280', fontWeight: '600', fontSize: 16 }}>
                  Skip
                </Text>
              </Pressable>

              <Pressable
                onPress={handleSendEmailAndNavigate}
                disabled={!hospitalEmail.trim() || sendingEmail}
                style={{
                  flex: 1,
                  backgroundColor: hospitalEmail.trim() && !sendingEmail ? '#ef4444' : '#9ca3af',
                  borderRadius: 12,
                  padding: 14,
                  alignItems: 'center',
                }}
              >
                {sendingEmail ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <Text style={{ color: '#ffffff', fontWeight: '600', fontSize: 16 }}>
                    Send & Navigate
                  </Text>
                )}
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Sidebar */}
      <Sidebar
        visible={sidebarVisible}
        onClose={() => setSidebarVisible(false)}
        currentScreen="/(tabs)/quick-risk"
      />
    </SafeAreaView>
  );
}

