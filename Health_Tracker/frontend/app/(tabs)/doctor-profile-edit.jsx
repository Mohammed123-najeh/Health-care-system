import React, { useState, useEffect } from 'react';
import { View, Text, Pressable, Alert, KeyboardAvoidingView, Platform, ScrollView, Image, ActivityIndicator } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import * as ImagePicker from 'expo-image-picker';
import Button from '../components/Button';
import TextField from '../components/Textfildes';
import doctorService from '../services/doctorService';
import authService from '../services/authService';
import storage from '../utils/storage';
import apiService from '../services/api';
import Sidebar from '../components/Sidebar';
import GooglePlacesAutocomplete from '../components/GooglePlacesAutocomplete';

const SPECIALIZATIONS = [
  'Cardiology', 'Dermatology', 'Endocrinology', 'Gastroenterology',
  'General Practice', 'Internal Medicine', 'Neurology', 'Oncology',
  'Orthopedics', 'Pediatrics', 'Psychiatry', 'Pulmonology',
  'Rheumatology', 'Urology', 'Other'
];

const LANGUAGES = [
  'English', 'Arabic', 'French', 'Spanish', 'German', 'Italian', 'Chinese', 'Hindi', 'Other'
];

export default function DoctorProfileEdit() {
  const { t } = useTranslation();
  const [userData, setUserData] = useState(null);
  const [doctorProfile, setDoctorProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [sidebarVisible, setSidebarVisible] = useState(false);
  
  // Form fields
  const [licenseNumber, setLicenseNumber] = useState('');
  const [specialization, setSpecialization] = useState([]);
  const [yearsOfExperience, setYearsOfExperience] = useState('');
  const [medicalSchool, setMedicalSchool] = useState('');
  const [clinicName, setClinicName] = useState('');
  const [clinicAddress, setClinicAddress] = useState('');
  const [clinicPhone, setClinicPhone] = useState('');
  const [consultationFee, setConsultationFee] = useState('');
  const [languages, setLanguages] = useState([]);
  const [bio, setBio] = useState('');
  const [profilePicture, setProfilePicture] = useState(null);
  const [localImageUri, setLocalImageUri] = useState(null); // For immediate preview
  const [worksOnline, setWorksOnline] = useState(false);
  const [city, setCity] = useState('');
  const [area, setArea] = useState('');
  const [latitude, setLatitude] = useState(null);
  const [longitude, setLongitude] = useState(null);

  const insets = useSafeAreaInsets();
  const HEADER_H = 56;

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      setLoading(true);
      const [profileResponse, user] = await Promise.all([
        doctorService.getProfile(),
        authService.getCurrentUser(),
      ]);
      
      setUserData(user);
      
      if (profileResponse.status === 'success') {
        const profile = profileResponse.data?.profile || profileResponse.data;
        setDoctorProfile(profile);
        
        // Populate form fields
        if (profile) {
          setLicenseNumber(profile.license_number || '');
          setSpecialization(profile.specialization || []);
          setYearsOfExperience(profile.years_of_experience?.toString() || '');
          setMedicalSchool(profile.medical_school || '');
          setClinicName(profile.clinic_name || '');
          setClinicAddress(profile.clinic_address || '');
          setClinicPhone(profile.clinic_phone || '');
          setConsultationFee(profile.consultation_fee?.toString() || '');
          setLanguages(profile.languages || []);
          setBio(profile.bio || '');
          setWorksOnline(profile.works_online || false);
          setCity(profile.city || '');
          setArea(profile.area || '');
          setLatitude(profile.latitude || null);
          setLongitude(profile.longitude || null);
        }
        
        // Set profile picture - ensure it uses correct server URL
        if (user?.profile_picture) {
          let pictureUrl = user.profile_picture;
          
          // Fix localhost URLs - replace with actual server URL
          if (pictureUrl && (pictureUrl.includes('localhost') || pictureUrl.includes('127.0.0.1'))) {
            const serverURL = apiService.getServerURL();
            // Replace http://localhost or http://127.0.0.1 with server URL
            pictureUrl = pictureUrl.replace(/https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/, serverURL);
            console.log('🔧 Fixed localhost URL:', user.profile_picture, '→', pictureUrl);
          }
          
          // Ensure absolute URL if relative
          if (pictureUrl && !pictureUrl.startsWith('http')) {
            const serverURL = apiService.getServerURL();
            pictureUrl = `${serverURL}${pictureUrl.startsWith('/') ? '' : '/'}${pictureUrl}`;
            console.log('🔧 Converted relative URL to absolute:', pictureUrl);
          }
          
          setProfilePicture(pictureUrl);
        }
      }
    } catch (error) {
      console.error('Failed to load profile:', error);
      Alert.alert(t('doctor.error'), t('doctor.failedToLoad'));
    } finally {
      setLoading(false);
    }
  };

  const handleProfileImageUpload = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(t('common.error'), 'Please grant permission to access your photos.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (result.canceled || !result.assets[0]) return;

      const imageUri = result.assets[0].uri;
      
      // Show immediate preview of selected image
      setLocalImageUri(imageUri);
      setUploadingImage(true);

      // Create form data
      const formData = new FormData();
      formData.append('profile_picture', {
        uri: imageUri,
        type: 'image/jpeg',
        name: `profile_${Date.now()}.jpg`,
      });

      // Upload to backend
      const token = await storage.getToken();
      const baseURL = apiService.getBaseURL();
      const url = `${baseURL}/user/update-profile-picture`;
      
      const uploadHeaders = {
        'Accept': 'application/json',
      };
      if (token) {
        uploadHeaders['Authorization'] = `Bearer ${token}`;
      }
      const fetchOptions = {
        method: 'POST',
        headers: uploadHeaders,
        body: formData,
      };

      const fetchResponse = await fetch(url, fetchOptions);
      const response = await fetchResponse.json();

      console.log('Profile picture upload response:', JSON.stringify(response, null, 2));

      if (response.status === 'success' && response.data) {
        // Get the profile picture URL - check multiple possible locations
        let newProfilePicture = response.data?.profile_picture || 
                                response.data?.user?.profile_picture ||
                                response.profile_picture;
        
        // Ensure absolute URL - if relative, prepend server URL
        if (newProfilePicture && !newProfilePicture.startsWith('http')) {
          const serverURL = apiService.getServerURL();
          newProfilePicture = `${serverURL}${newProfilePicture.startsWith('/') ? '' : '/'}${newProfilePicture}`;
        }
        
        // Add cache busting parameter to force refresh
        if (newProfilePicture) {
          const separator = newProfilePicture.includes('?') ? '&' : '?';
          newProfilePicture = `${newProfilePicture}${separator}t=${Date.now()}`;
        }
        
        // Get full user data
        const fullUserData = response.data?.user || response.data;
        
        console.log('✅ Profile picture upload successful');
        console.log('New profile picture URL:', newProfilePicture);
        console.log('Full user data:', fullUserData);
        
        // Update profile picture state immediately
        if (newProfilePicture) {
          setProfilePicture(newProfilePicture);
          // Clear local image URI since we now have the server URL
          setLocalImageUri(null);
        }
        
        // Update local state with full user data
        if (fullUserData) {
          const updatedUser = {
            ...fullUserData,
            profile_picture: newProfilePicture || fullUserData.profile_picture,
          };
          setUserData(updatedUser);
          await storage.saveUser(updatedUser);
        }
        
        // Also fetch fresh user data to ensure we have the latest
        try {
          const freshUser = await authService.fetchCurrentUser();
          if (freshUser?.data) {
            let freshProfilePicture = freshUser.data.profile_picture;
            // Ensure absolute URL
            if (freshProfilePicture && !freshProfilePicture.startsWith('http')) {
              const serverURL = apiService.getServerURL();
              freshProfilePicture = `${serverURL}${freshProfilePicture.startsWith('/') ? '' : '/'}${freshProfilePicture}`;
            }
            // Add cache busting
            if (freshProfilePicture) {
              const separator = freshProfilePicture.includes('?') ? '&' : '?';
              freshProfilePicture = `${freshProfilePicture}${separator}t=${Date.now()}`;
            }
            
            const updatedFreshUser = {
              ...freshUser.data,
              profile_picture: freshProfilePicture || freshUser.data.profile_picture,
            };
            setUserData(updatedFreshUser);
            await storage.saveUser(updatedFreshUser);
            if (freshProfilePicture) {
              setProfilePicture(freshProfilePicture);
              // Clear local image URI since we now have the server URL
              setLocalImageUri(null);
            }
          }
        } catch (error) {
          console.log('Could not fetch fresh user data:', error);
        }
        
        // Clear local image after successful upload
        setLocalImageUri(null);
        
        Alert.alert(t('common.success'), 'Profile picture updated successfully!');
      } else {
        console.error('Upload failed - response:', response);
        // Clear local image on failure
        setLocalImageUri(null);
        Alert.alert(t('common.error'), response.message || 'Failed to update profile picture');
      }
    } catch (error) {
      console.error('Error uploading profile picture:', error);
      // Clear local image on error
      setLocalImageUri(null);
      Alert.alert(t('common.error'), 'Failed to upload profile picture');
    } finally {
      setUploadingImage(false);
    }
  };

  const toggleSpecialization = (spec) => {
    setSpecialization(prev => 
      prev.includes(spec) 
        ? prev.filter(s => s !== spec)
        : [...prev, spec]
    );
  };

  const toggleLanguage = (lang) => {
    setLanguages(prev => 
      prev.includes(lang) 
        ? prev.filter(l => l !== lang)
        : [...prev, lang]
    );
  };

  const handleSave = async () => {
    if (!licenseNumber.trim()) {
      return Alert.alert(t('common.error'), 'Please enter your license number');
    }

    if (specialization.length === 0) {
      return Alert.alert(t('common.error'), 'Please select at least one specialization');
    }

    setSaving(true);
    try {
      const profileData = {
        license_number: licenseNumber.trim(),
        specialization: specialization,
        years_of_experience: yearsOfExperience ? parseInt(yearsOfExperience) : null,
        medical_school: medicalSchool.trim() || null,
        clinic_name: worksOnline ? null : (clinicName.trim() || null),
        clinic_address: worksOnline ? null : (clinicAddress.trim() || null),
        clinic_phone: worksOnline ? null : (clinicPhone.trim() || null),
        consultation_fee: consultationFee ? parseFloat(consultationFee) : null,
        languages: languages.length > 0 ? languages : null,
        bio: bio.trim() || null,
        works_online: worksOnline,
        city: city || null,
        area: area || null,
        latitude: latitude || null,
        longitude: longitude || null,
      };

      await doctorService.updateProfile(profileData);

      // Refresh user data after profile update
      try {
        const freshUser = await authService.fetchCurrentUser();
        if (freshUser?.data) {
          setUserData(freshUser.data);
          await storage.saveUser(freshUser.data);
        }
      } catch (error) {
        console.log('Could not refresh user data:', error);
      }

      Alert.alert(
        t('common.success'),
        'Profile updated successfully!',
        [
          {
            text: t('common.ok'),
            onPress: () => {
              router.back();
            }
          }
        ]
      );
    } catch (error) {
      Alert.alert(
        t('common.error'),
        error.response?.data?.message || error.message || 'Failed to update profile. Please try again.'
      );
      console.error('Profile update error:', error);
    } finally {
      setSaving(false);
    }
  };

  const toggleSidebar = () => {
    setSidebarVisible(!sidebarVisible);
  };

  if (loading) {
    return (
      <SafeAreaView className="flex-1 bg-white">
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator size="large" color="#6366f1" />
          <Text style={{ color: '#64748b', marginTop: 16 }}>{t('doctor.loadingProfile')}</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-white" edges={['left', 'right', 'bottom']}>
      <StatusBar style="light" />
      <View className="absolute inset-0">
        <LinearGradient colors={['#8b5cf6', '#7c3aed']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1 }} />
      </View>

      {/* Header */}
      <View style={{ paddingHorizontal: 24, paddingTop: 20 + (insets.top || 0), paddingBottom: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <Pressable
            onPress={toggleSidebar}
            style={{
              width: 44,
              height: 44,
              borderRadius: 22,
              backgroundColor: 'rgba(255, 255, 255, 0.2)',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <MaterialIcons name="menu" size={24} color="#ffffff" />
          </Pressable>
          <Pressable
            onPress={() => router.back()}
            style={{
              width: 44,
              height: 44,
              borderRadius: 22,
              backgroundColor: 'rgba(255, 255, 255, 0.2)',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <MaterialIcons name="close" size={24} color="#ffffff" />
          </Pressable>
        </View>

        <Text style={{ fontSize: 32, fontWeight: '800', color: '#ffffff', marginBottom: 8 }}>
          {t('doctor.editProfile')}
        </Text>
        <Text style={{ fontSize: 14, color: 'rgba(255, 255, 255, 0.7)' }}>
          Update your doctor profile information
        </Text>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={insets.top + HEADER_H}
      >
        <ScrollView
          contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 24, paddingBottom: Math.max(insets.bottom, 20) + 100 }}
          showsVerticalScrollIndicator={false}
        >
          {/* Profile Picture Section */}
          <View style={{
            backgroundColor: '#ffffff',
            borderRadius: 20,
            padding: 24,
            marginBottom: 16,
            alignItems: 'center',
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.08,
            shadowRadius: 8,
            elevation: 3,
          }}>
            <Pressable
              onPress={handleProfileImageUpload}
              disabled={uploadingImage}
              style={{ alignItems: 'center' }}
            >
              {(localImageUri || profilePicture) ? (
                <View style={{ position: 'relative' }}>
                  <Image
                    source={{ 
                      uri: (() => {
                        const imageUri = localImageUri || profilePicture;
                        // Fix localhost URLs on the fly
                        if (imageUri && (imageUri.includes('localhost') || imageUri.includes('127.0.0.1'))) {
                          const serverURL = apiService.getServerURL();
                          return imageUri.replace(/https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/, serverURL);
                        }
                        return imageUri;
                      })(),
                    }}
                    style={{
                      width: 120,
                      height: 120,
                      borderRadius: 60,
                      borderWidth: 4,
                      borderColor: '#8b5cf6',
                    }}
                    onError={(error) => {
                      const imageUri = localImageUri || profilePicture;
                      console.error('Image load error in edit screen:', error);
                      console.error('Failed URL:', imageUri);
                      
                      // Try to fix localhost URL and retry
                      if (imageUri && (imageUri.includes('localhost') || imageUri.includes('127.0.0.1'))) {
                        const serverURL = apiService.getServerURL();
                        const fixedUrl = imageUri.replace(/https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/, serverURL);
                        console.log('🔄 Retrying with fixed URL:', fixedUrl);
                        setProfilePicture(fixedUrl);
                      } else if (localImageUri && profilePicture) {
                        // If local image fails, try the server image
                        setLocalImageUri(null);
                      }
                    }}
                    onLoad={() => {
                      console.log('✅ Image loaded in edit screen:', localImageUri || profilePicture);
                    }}
                    key={`${localImageUri || profilePicture}-${Date.now()}`} // Force re-render when URL changes
                    resizeMode="cover"
                  />
                  {uploadingImage && (
                    <View style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      right: 0,
                      bottom: 0,
                      borderRadius: 60,
                      backgroundColor: 'rgba(0, 0, 0, 0.5)',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}>
                      <ActivityIndicator size="small" color="#ffffff" />
                    </View>
                  )}
                  <View style={{
                    position: 'absolute',
                    bottom: 0,
                    right: 0,
                    width: 36,
                    height: 36,
                    borderRadius: 18,
                    backgroundColor: '#8b5cf6',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderWidth: 3,
                    borderColor: '#ffffff',
                  }}>
                    <MaterialIcons name="camera-alt" size={18} color="#ffffff" />
                  </View>
                </View>
              ) : (
                <View style={{
                  width: 120,
                  height: 120,
                  borderRadius: 60,
                  backgroundColor: '#e2e8f0',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderWidth: 4,
                  borderColor: '#8b5cf6',
                }}>
                  {uploadingImage ? (
                    <ActivityIndicator size="large" color="#8b5cf6" />
                  ) : (
                    <>
                      <MaterialIcons name="person" size={60} color="#94a3b8" />
                      <View style={{
                        position: 'absolute',
                        bottom: 0,
                        right: 0,
                        width: 36,
                        height: 36,
                        borderRadius: 18,
                        backgroundColor: '#8b5cf6',
                        alignItems: 'center',
                        justifyContent: 'center',
                        borderWidth: 3,
                        borderColor: '#ffffff',
                      }}>
                        <MaterialIcons name="add" size={20} color="#ffffff" />
                      </View>
                    </>
                  )}
                </View>
              )}
            </Pressable>
            <Text style={{ fontSize: 14, color: '#64748b', marginTop: 12, textAlign: 'center' }}>
              Tap to {(localImageUri || profilePicture) ? 'change' : 'add'} profile picture
            </Text>
          </View>

          {/* Form Fields */}
          <View style={{
            backgroundColor: '#ffffff',
            borderRadius: 20,
            padding: 24,
            marginBottom: 16,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.08,
            shadowRadius: 8,
            elevation: 3,
          }}>
            <View style={{ marginBottom: 16 }}>
              <TextField
                label="License Number *"
                value={licenseNumber}
                onChangeText={setLicenseNumber}
                placeholder="Enter your medical license number"
                autoCapitalize="none"
              />
            </View>

            <View style={{ marginTop: 16 }}>
              <Text style={{ fontSize: 14, fontWeight: '600', color: '#1e293b', marginBottom: 8 }}>
                Specialization * (Select at least one)
              </Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {SPECIALIZATIONS.map((spec) => (
                  <Pressable
                    key={spec}
                    onPress={() => toggleSpecialization(spec)}
                    style={{
                      paddingHorizontal: 16,
                      paddingVertical: 8,
                      borderRadius: 20,
                      backgroundColor: specialization.includes(spec) ? '#8b5cf6' : '#f1f5f9',
                      borderWidth: 1,
                      borderColor: specialization.includes(spec) ? '#8b5cf6' : '#e2e8f0',
                    }}
                  >
                    <Text style={{
                      fontSize: 13,
                      fontWeight: '600',
                      color: specialization.includes(spec) ? '#ffffff' : '#64748b',
                    }}>
                      {spec}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View style={{ marginTop: 16 }}>
              <TextField
                label="Years of Experience"
                value={yearsOfExperience}
                onChangeText={setYearsOfExperience}
                placeholder="e.g., 10"
                keyboardType="numeric"
              />
            </View>

            <View style={{ marginTop: 16 }}>
              <TextField
                label="Medical School"
                value={medicalSchool}
                onChangeText={setMedicalSchool}
                placeholder="Name of medical school"
              />
            </View>

            {/* Works Online Toggle */}
            <View style={{ marginTop: 24, paddingTop: 24, borderTopWidth: 1, borderTopColor: '#e2e8f0' }}>
              <Pressable
                onPress={() => setWorksOnline(!worksOnline)}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingVertical: 12,
                }}
              >
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 16, fontWeight: '700', color: '#1e293b', marginBottom: 4 }}>
                    {t('connectDoctor.workOnlineFreelance')}
                  </Text>
                  <Text style={{ fontSize: 13, color: '#64748b' }}>
                    {t('connectDoctor.workOnlineDesc')}
                  </Text>
                </View>
                <View style={{
                  width: 52,
                  height: 32,
                  borderRadius: 16,
                  backgroundColor: worksOnline ? '#10b981' : '#cbd5e1',
                  alignItems: worksOnline ? 'flex-end' : 'flex-start',
                  justifyContent: 'center',
                  padding: 2,
                }}>
                  <View style={{
                    width: 28,
                    height: 28,
                    borderRadius: 14,
                    backgroundColor: '#ffffff',
                  }} />
                </View>
              </Pressable>
            </View>

            {/* Clinic Information - Only show if not working online */}
            {!worksOnline && (
              <>
                <View style={{ marginTop: 16 }}>
                  <TextField
                    label="Clinic Name (Optional)"
                    value={clinicName}
                    onChangeText={setClinicName}
                    placeholder="Name of your clinic"
                  />
                </View>

                <View style={{ marginTop: 16 }}>
                  <Text style={{ fontSize: 14, fontWeight: '600', color: '#1e293b', marginBottom: 8 }}>
                    {t('connectDoctor.clinicAddressGoogleMaps')}
                  </Text>
                  <GooglePlacesAutocomplete
                    value={clinicAddress}
                    onChange={(address) => setClinicAddress(address)}
                    onSelect={(place) => {
                      setClinicAddress(place.address);
                      setCity(place.city || '');
                      setArea(place.area || '');
                      setLatitude(place.latitude);
                      setLongitude(place.longitude);
                    }}
                    placeholder="Search for clinic address using Google Maps..."
                    isRTL={false}
                  />
                </View>

                <View style={{ marginTop: 16 }}>
                  <TextField
                    label="Clinic Phone (Optional)"
                    value={clinicPhone}
                    onChangeText={setClinicPhone}
                    placeholder="Phone number"
                    keyboardType="phone-pad"
                  />
                </View>
              </>
            )}

            <View style={{ marginTop: 16 }}>
              <TextField
                label="Consultation Fee"
                value={consultationFee}
                onChangeText={setConsultationFee}
                placeholder="e.g., 100"
                keyboardType="decimal-pad"
              />
            </View>

            <View style={{ marginTop: 16 }}>
              <Text style={{ fontSize: 14, fontWeight: '600', color: '#1e293b', marginBottom: 8 }}>
                Languages Spoken
              </Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {LANGUAGES.map((lang) => (
                  <Pressable
                    key={lang}
                    onPress={() => toggleLanguage(lang)}
                    style={{
                      paddingHorizontal: 16,
                      paddingVertical: 8,
                      borderRadius: 20,
                      backgroundColor: languages.includes(lang) ? '#10b981' : '#f1f5f9',
                      borderWidth: 1,
                      borderColor: languages.includes(lang) ? '#10b981' : '#e2e8f0',
                    }}
                  >
                    <Text style={{
                      fontSize: 13,
                      fontWeight: '600',
                      color: languages.includes(lang) ? '#ffffff' : '#64748b',
                    }}>
                      {lang}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View style={{ marginTop: 16 }}>
              <TextField
                label="Bio"
                value={bio}
                onChangeText={setBio}
                placeholder="Tell patients about yourself..."
                multiline
                numberOfLines={5}
              />
            </View>
          </View>

          {/* Save Button */}
          <Button
            title={saving ? t('common.loading') : t('common.save')}
            variant="gradient"
            className="rounded-full px-6 py-4 mt-4"
            gradientColors={['#8b5cf6', '#7c3aed']}
            onPress={handleSave}
            disabled={saving}
          />
        </ScrollView>
      </KeyboardAvoidingView>

      <Sidebar
        visible={sidebarVisible}
        onClose={() => setSidebarVisible(false)}
        currentScreen="/(tabs)/doctor-profile-edit"
      />
    </SafeAreaView>
  );
}
