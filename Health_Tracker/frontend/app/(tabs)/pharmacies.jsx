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
  Image,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import * as Location from 'expo-location';
import hospitalService from '../services/hospitalService';
import Sidebar from '../components/Sidebar';
// Note: react-native-maps is not available in Expo Go, using static map images instead

// Helper to build Google Maps URL (opens in app/browser)
const buildGoogleMapsUrl = (userLocation, pharmacies) => {
  if (!userLocation) return null;
  const center = `${userLocation.latitude},${userLocation.longitude}`;
  return `https://www.google.com/maps/search/?api=1&query=${center}`;
};

// Helper to build Google Static Maps image URL (map preview with markers)
const buildStaticMapUrl = (userLocation, pharmacies) => {
  if (!userLocation) return null;
  const apiKey = 'AIzaSyDbWN-hu7uM5UBSnAQ58oQuXNhAr8aBHT0';
  const center = `${userLocation.latitude},${userLocation.longitude}`;
  const zoom = 13;
  const size = '600x300';
  const markersList = [`color:blue|label:You|${userLocation.latitude},${userLocation.longitude}`];
  const pharmacyMarkers = (pharmacies || [])
    .slice(0, 10)
    .filter((p) => p?.latitude != null && p?.longitude != null)
    .map((p) => `color:green|label:P|${p.latitude},${p.longitude}`);
  const allMarkers = markersList.concat(pharmacyMarkers);
  const markers = allMarkers.join('&markers=');
  return `https://maps.googleapis.com/maps/api/staticmap?center=${center}&zoom=${zoom}&size=${size}&markers=${markers}&key=${apiKey}`;
};

export default function Pharmacies() {
  const [userLocation, setUserLocation] = useState(null);
  const [pharmacies, setPharmacies] = useState([]);
  const [loadingPharmacies, setLoadingPharmacies] = useState(false);
  const [locationPermission, setLocationPermission] = useState(null);
  const [mapRegion, setMapRegion] = useState(null);
  const [sidebarVisible, setSidebarVisible] = useState(false);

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
          'Please enable location access to find nearby pharmacies.',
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
      setLoadingPharmacies(true);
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

      // Fetch nearby pharmacies
      await fetchNearbyPharmacies(latitude, longitude);
    } catch (error) {
      console.error('Error getting location:', error);
      Alert.alert('Error', 'Unable to get your location. Please check your location settings.');
      setLoadingPharmacies(false);
    }
  };

  const fetchNearbyPharmacies = async (latitude, longitude) => {
    try {
      const pharmaciesList = await hospitalService.getNearbyPharmacies(latitude, longitude, 5000);
      setPharmacies(pharmaciesList);
    } catch (error) {
      console.error('Error fetching pharmacies:', error);
      Alert.alert('Error', 'Unable to find nearby pharmacies. Please try again.');
    } finally {
      setLoadingPharmacies(false);
    }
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
          colors={['#10b981', '#059669']}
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
            Nearby Pharmacies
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
              backgroundColor: '#d1fae5',
              borderRadius: 24,
              padding: 20,
              marginBottom: 20,
              borderWidth: 2,
              borderColor: '#a7f3d0',
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
              <MaterialIcons name="local-pharmacy" size={28} color="#059669" />
              <Text style={{ fontSize: 18, fontWeight: '800', color: '#047857', marginLeft: 12 }}>
                Find Nearby Pharmacies
              </Text>
            </View>
            <Text style={{ fontSize: 14, color: '#047857', lineHeight: 20 }}>
              Locate the nearest pharmacies to get your medications quickly and easily.
            </Text>
          </View>

          {/* Map Section - Static Google Map image (react-native-maps not available in Expo Go) */}
          {locationPermission === 'granted' && userLocation && mapRegion ? (
            (() => {
              // Google Map card (static image + tap to open)
              const mapsUrl = buildGoogleMapsUrl(userLocation, pharmacies);
              const staticMapUrl = buildStaticMapUrl(userLocation, pharmacies);
              return (
                <Pressable
                  onPress={() => {
                    const url = mapsUrl || `https://www.google.com/maps/search/?api=1&query=${userLocation.latitude},${userLocation.longitude}`;
                    Linking.openURL(url);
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
                      <View
                        style={{
                          position: 'absolute',
                          bottom: 0,
                          left: 0,
                          right: 0,
                          backgroundColor: 'rgba(255, 255, 255, 0.95)',
                          padding: 12,
                          borderTopLeftRadius: 20,
                          borderTopRightRadius: 20,
                        }}
                      >
                        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                          <View style={{ flex: 1 }}>
                            <Text style={{ fontSize: 14, fontWeight: '600', color: '#111827' }}>
                              Tap to open in Google Maps
                            </Text>
                            <Text style={{ fontSize: 12, color: '#6b7280', marginTop: 4 }}>
                              {pharmacies.length > 0
                                ? `${pharmacies.length} nearby pharmac${pharmacies.length !== 1 ? 'ies' : 'y'} found`
                                : 'View your location'}
                            </Text>
                          </View>
                          <MaterialIcons name="open-in-new" size={20} color="#10b981" />
                        </View>
                      </View>
                    </>
                  ) : (
                    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                      <MaterialIcons name="map" size={64} color="#10b981" />
                      <Text style={{ marginTop: 16, fontSize: 16, fontWeight: '600', color: '#111827' }}>
                        Tap to open map
                      </Text>
                      <Text style={{ marginTop: 8, fontSize: 14, color: '#6b7280', textAlign: 'center', paddingHorizontal: 20 }}>
                        {pharmacies.length > 0
                          ? `${pharmacies.length} nearby pharmac${pharmacies.length !== 1 ? 'ies' : 'y'} found`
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
              {loadingPharmacies ? (
                <View style={{ paddingVertical: 40, alignItems: 'center' }}>
                  <ActivityIndicator size="large" color="#10b981" />
                  <Text style={{ marginTop: 16, color: '#6b7280', fontSize: 16, fontWeight: '500' }}>
                    Finding nearby pharmacies...
                  </Text>
                </View>
              ) : pharmacies.length > 0 ? (
                <View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
                    <MaterialIcons name="list" size={22} color="#111827" />
                    <Text style={{ fontSize: 18, fontWeight: '800', color: '#111827', marginLeft: 8 }}>
                      Nearby Pharmacies ({pharmacies.length})
                    </Text>
                  </View>

                  {pharmacies.slice(0, 10).map((pharmacy) => (
                    <View
                      key={pharmacy.id}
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
                            <MaterialIcons name="local-pharmacy" size={20} color="#10b981" />
                            <Text style={{ fontSize: 17, fontWeight: '700', color: '#111827', marginLeft: 8, flex: 1 }}>
                              {pharmacy.name}
                            </Text>
                          </View>
                          <Text style={{ fontSize: 13, color: '#6b7280', marginBottom: 8, marginLeft: 28 }}>
                            {pharmacy.address}
                          </Text>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, marginLeft: 28 }}>
                            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                              <MaterialIcons name="location-on" size={16} color="#10b981" />
                              <Text style={{ fontSize: 13, color: '#10b981', fontWeight: '600', marginLeft: 4 }}>
                                {hospitalService.formatDistance(pharmacy.distance)}
                              </Text>
                            </View>
                            {pharmacy.rating && (
                              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                <MaterialIcons name="star" size={16} color="#f59e0b" />
                                <Text style={{ fontSize: 13, color: '#6b7280', marginLeft: 4 }}>
                                  {pharmacy.rating.toFixed(1)} ({pharmacy.userRatingsTotal})
                                </Text>
                              </View>
                            )}
                            {pharmacy.isOpen !== null && (
                              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                <MaterialIcons 
                                  name={pharmacy.isOpen ? "check-circle" : "cancel"} 
                                  size={16} 
                                  color={pharmacy.isOpen ? "#10b981" : "#ef4444"} 
                                />
                                <Text style={{ fontSize: 13, color: pharmacy.isOpen ? "#10b981" : "#ef4444", marginLeft: 4 }}>
                                  {pharmacy.isOpen ? "Open" : "Closed"}
                                </Text>
                              </View>
                            )}
                          </View>
                        </View>
                      </View>
                      
                      {/* Action Button */}
                      <Pressable
                        onPress={() => openNavigation(pharmacy.latitude, pharmacy.longitude)}
                        style={{
                          marginTop: 12,
                          backgroundColor: '#10b981',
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
                        }}
                      >
                        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                          <MaterialIcons name="directions" size={18} color="#ffffff" />
                          <Text style={{ color: '#ffffff', fontWeight: '600', fontSize: 14, marginLeft: 6 }}>
                            Get Directions
                          </Text>
                        </View>
                      </Pressable>
                    </View>
                  ))}
                </View>
              ) : (
                <View style={{ paddingVertical: 40, alignItems: 'center' }}>
                  <MaterialIcons name="location-off" size={64} color="#9ca3af" />
                  <Text style={{ marginTop: 16, color: '#6b7280', fontSize: 16, fontWeight: '500', textAlign: 'center' }}>
                    No pharmacies found nearby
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
                Location access is required to find nearby pharmacies
              </Text>
              <Pressable
                onPress={requestLocationPermission}
                style={{
                  backgroundColor: '#10b981',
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
              <ActivityIndicator size="large" color="#10b981" />
              <Text style={{ marginTop: 16, color: '#6b7280', fontSize: 16, fontWeight: '500' }}>
                Requesting location access...
              </Text>
            </View>
          )}
        </View>
      </ScrollView>

      {/* Sidebar */}
      <Sidebar
        visible={sidebarVisible}
        onClose={() => setSidebarVisible(false)}
        currentScreen="/(tabs)/pharmacies"
      />
    </SafeAreaView>
  );
}

