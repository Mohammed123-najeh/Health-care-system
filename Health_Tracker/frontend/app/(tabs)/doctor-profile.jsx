import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, Pressable, ScrollView, ActivityIndicator, Alert, Image } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useTranslation } from 'react-i18next';
import doctorService from '../services/doctorService';
import authService from '../services/authService';
import apiService from '../services/api';
import Sidebar from '../components/Sidebar';

export default function DoctorProfile() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [doctorProfile, setDoctorProfile] = useState(null);
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sidebarVisible, setSidebarVisible] = useState(false);

  useFocusEffect(
    useCallback(() => {
      loadProfile();
    }, [])
  );

  const loadProfile = async () => {
    try {
      setLoading(true);
      const [profileResponse, user] = await Promise.all([
        doctorService.getProfile(),
        authService.getCurrentUser(),
      ]);
      
      // Ensure profile picture URL is absolute and fix localhost
      let updatedUser = user;
      if (user?.profile_picture) {
        let profilePicture = user.profile_picture;
        
        // Fix localhost URLs - replace with actual server URL
        if (profilePicture && (profilePicture.includes('localhost') || profilePicture.includes('127.0.0.1'))) {
          const serverURL = apiService.getServerURL();
          profilePicture = profilePicture.replace(/https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/, serverURL);
          console.log('🔧 Fixed localhost URL:', user.profile_picture, '→', profilePicture);
        }
        
        // Ensure absolute URL if relative
        if (profilePicture && !profilePicture.startsWith('http')) {
          const serverURL = apiService.getServerURL();
          profilePicture = `${serverURL}${profilePicture.startsWith('/') ? '' : '/'}${profilePicture}`;
          console.log('🔧 Converted relative URL to absolute:', profilePicture);
        }
        
        // Add cache busting parameter to force refresh
        const separator = profilePicture.includes('?') ? '&' : '?';
        profilePicture = `${profilePicture}${separator}t=${Date.now()}`;
        updatedUser = { ...user, profile_picture: profilePicture };
        console.log('✅ Final profile picture URL:', profilePicture);
      }
      
      setUserData(updatedUser);
      
      if (profileResponse.status === 'success') {
        setDoctorProfile(profileResponse.data?.profile || profileResponse.data);
      }
    } catch (error) {
      console.error('Failed to load doctor profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const toggleSidebar = () => {
    setSidebarVisible(!sidebarVisible);
  };

  const getVerificationStatusColor = (status) => {
    const colors = {
      verified: '#10b981',
      pending: '#f59e0b',
      rejected: '#ef4444',
    };
    return colors[status] || '#64748b';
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
            onPress={() => router.push('/(tabs)/doctor-profile-edit')}
            style={{
              width: 44,
              height: 44,
              borderRadius: 22,
              backgroundColor: 'rgba(255, 255, 255, 0.2)',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <MaterialIcons name="edit" size={24} color="#ffffff" />
          </Pressable>
        </View>

        <Text style={{ fontSize: 32, fontWeight: '800', color: '#ffffff', marginBottom: 8 }}>
          {t('doctor.myProfile')}
        </Text>
        <Text style={{ fontSize: 14, color: 'rgba(255, 255, 255, 0.7)' }}>
          {t('doctor.doctorProfileInfo')}
        </Text>
      </View>

      {/* Main Content */}
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 20) + 100 }}
        showsVerticalScrollIndicator={false}
      >
        <View style={{ backgroundColor: '#f8fafc', borderTopLeftRadius: 32, borderTopRightRadius: 32, paddingTop: 24 }}>
          {doctorProfile ? (
            <View style={{ paddingHorizontal: 20 }}>
              {/* Profile Picture */}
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
                {userData?.profile_picture ? (
                  <Image
                    source={{ 
                      uri: (() => {
                        const imageUri = userData.profile_picture;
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
                      const imageUri = userData.profile_picture;
                      console.error('Image load error in profile screen:', error);
                      console.error('Failed URL:', imageUri);
                      
                      // Try to fix localhost URL and retry
                      if (imageUri && (imageUri.includes('localhost') || imageUri.includes('127.0.0.1'))) {
                        const serverURL = apiService.getServerURL();
                        const fixedUrl = imageUri.replace(/https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/, serverURL);
                        console.log('🔄 Retrying with fixed URL:', fixedUrl);
                        setUserData({ ...userData, profile_picture: fixedUrl });
                      }
                    }}
                    onLoad={() => {
                      console.log('✅ Image loaded successfully:', userData.profile_picture);
                    }}
                    key={`${userData.profile_picture}-${Date.now()}`} // Force re-render when URL changes
                    resizeMode="cover"
                  />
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
                    <MaterialIcons name="person" size={60} color="#94a3b8" />
                  </View>
                )}
                <Text style={{ fontSize: 16, fontWeight: '700', color: '#1e293b', marginTop: 12 }}>
                  {userData?.first_name} {userData?.last_name}
                </Text>
                <Text style={{ fontSize: 14, color: '#64748b', marginTop: 4 }}>
                  {userData?.email}
                </Text>
              </View>

              {/* Verification Status */}
              <View style={{
                backgroundColor: '#ffffff',
                borderRadius: 20,
                padding: 20,
                marginBottom: 16,
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.08,
                shadowRadius: 8,
                elevation: 3,
              }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                  <Text style={{ fontSize: 18, fontWeight: '700', color: '#1e293b' }}>
                    {t('doctor.verificationStatus')}
                  </Text>
                  <View style={{
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    borderRadius: 12,
                    backgroundColor: `${getVerificationStatusColor(doctorProfile.verification_status)}20`,
                  }}>
                    <Text style={{
                      fontSize: 12,
                      fontWeight: '700',
                      color: getVerificationStatusColor(doctorProfile.verification_status),
                      textTransform: 'capitalize',
                    }}>
                      {doctorProfile.verification_status}
                    </Text>
                  </View>
                </View>
                {doctorProfile.verification_status === 'pending' && (
                  <Text style={{ fontSize: 14, color: '#64748b' }}>
                    {t('doctor.profileUnderReview')}
                  </Text>
                )}
                {doctorProfile.verification_status === 'rejected' && doctorProfile.rejection_reason && (
                  <View style={{ marginTop: 12, padding: 12, backgroundColor: '#fee2e2', borderRadius: 12 }}>
                    <Text style={{ fontSize: 12, fontWeight: '600', color: '#991b1b', marginBottom: 4 }}>
                      {t('doctor.rejectionReason')}:
                    </Text>
                    <Text style={{ fontSize: 14, color: '#7f1d1d' }}>
                      {doctorProfile.rejection_reason}
                    </Text>
                  </View>
                )}
              </View>

              {/* License & Specialization */}
              <View style={{
                backgroundColor: '#ffffff',
                borderRadius: 20,
                padding: 20,
                marginBottom: 16,
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.08,
                shadowRadius: 8,
                elevation: 3,
              }}>
                <Text style={{ fontSize: 18, fontWeight: '700', color: '#1e293b', marginBottom: 16 }}>
                  {t('doctor.professionalInformation')}
                </Text>
                
                <View style={{ marginBottom: 16 }}>
                  <Text style={{ fontSize: 12, fontWeight: '600', color: '#64748b', marginBottom: 4 }}>
                    {t('doctor.licenseNumber')}
                  </Text>
                  <Text style={{ fontSize: 16, color: '#1e293b', fontWeight: '600' }}>
                    {doctorProfile.license_number}
                  </Text>
                </View>

                {doctorProfile.specialization && doctorProfile.specialization.length > 0 && (
                  <View style={{ marginBottom: 16 }}>
                    <Text style={{ fontSize: 12, fontWeight: '600', color: '#64748b', marginBottom: 8 }}>
                      {t('doctor.specialization')}
                    </Text>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                      {doctorProfile.specialization.map((spec, index) => (
                        <View
                          key={index}
                          style={{
                            paddingHorizontal: 12,
                            paddingVertical: 6,
                            borderRadius: 16,
                            backgroundColor: '#ede9fe',
                          }}
                        >
                          <Text style={{ fontSize: 13, fontWeight: '600', color: '#7c3aed' }}>
                            {spec}
                          </Text>
                        </View>
                      ))}
                    </View>
                  </View>
                )}

                {doctorProfile.years_of_experience && (
                  <View style={{ marginBottom: 16 }}>
                    <Text style={{ fontSize: 12, fontWeight: '600', color: '#64748b', marginBottom: 4 }}>
                      {t('doctor.yearsOfExperience')}
                    </Text>
                    <Text style={{ fontSize: 16, color: '#1e293b' }}>
                      {doctorProfile.years_of_experience} {t('doctor.years')}
                    </Text>
                  </View>
                )}

                {doctorProfile.medical_school && (
                  <View style={{ marginBottom: 16 }}>
                    <Text style={{ fontSize: 12, fontWeight: '600', color: '#64748b', marginBottom: 4 }}>
                      {t('doctor.medicalSchool')}
                    </Text>
                    <Text style={{ fontSize: 16, color: '#1e293b' }}>
                      {doctorProfile.medical_school}
                    </Text>
                  </View>
                )}
              </View>

              {/* Clinic Information */}
              {(doctorProfile.clinic_name || doctorProfile.clinic_address || doctorProfile.clinic_phone) && (
                <View style={{
                  backgroundColor: '#ffffff',
                  borderRadius: 20,
                  padding: 20,
                  marginBottom: 16,
                  shadowColor: '#000',
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.08,
                  shadowRadius: 8,
                  elevation: 3,
                }}>
                  <Text style={{ fontSize: 18, fontWeight: '700', color: '#1e293b', marginBottom: 16 }}>
                    {t('doctor.clinicInformation')}
                  </Text>
                  
                  {doctorProfile.clinic_name && (
                    <View style={{ marginBottom: 12 }}>
                      <Text style={{ fontSize: 12, fontWeight: '600', color: '#64748b', marginBottom: 4 }}>
                        {t('doctor.clinicName')}
                      </Text>
                      <Text style={{ fontSize: 16, color: '#1e293b' }}>
                        {doctorProfile.clinic_name}
                      </Text>
                    </View>
                  )}

                  {doctorProfile.clinic_address && (
                    <View style={{ marginBottom: 12 }}>
                      <Text style={{ fontSize: 12, fontWeight: '600', color: '#64748b', marginBottom: 4 }}>
                        {t('doctor.address')}
                      </Text>
                      <Text style={{ fontSize: 16, color: '#1e293b' }}>
                        {doctorProfile.clinic_address}
                      </Text>
                    </View>
                  )}

                  {doctorProfile.clinic_phone && (
                    <View style={{ marginBottom: 12 }}>
                      <Text style={{ fontSize: 12, fontWeight: '600', color: '#64748b', marginBottom: 4 }}>
                        {t('doctor.phone')}
                      </Text>
                      <Text style={{ fontSize: 16, color: '#1e293b' }}>
                        {doctorProfile.clinic_phone}
                      </Text>
                    </View>
                  )}

                  {doctorProfile.consultation_fee && (
                    <View>
                      <Text style={{ fontSize: 12, fontWeight: '600', color: '#64748b', marginBottom: 4 }}>
                        {t('doctor.consultationFee')}
                      </Text>
                      <Text style={{ fontSize: 16, color: '#1e293b', fontWeight: '600' }}>
                        ${doctorProfile.consultation_fee}
                      </Text>
                    </View>
                  )}
                </View>
              )}

              {/* Bio */}
              {doctorProfile.bio && (
                <View style={{
                  backgroundColor: '#ffffff',
                  borderRadius: 20,
                  padding: 20,
                  marginBottom: 16,
                  shadowColor: '#000',
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.08,
                  shadowRadius: 8,
                  elevation: 3,
                }}>
                  <Text style={{ fontSize: 18, fontWeight: '700', color: '#1e293b', marginBottom: 12 }}>
                    {t('doctor.about')}
                  </Text>
                  <Text style={{ fontSize: 16, color: '#64748b', lineHeight: 24 }}>
                    {doctorProfile.bio}
                  </Text>
                </View>
              )}

              {/* Languages */}
              {doctorProfile.languages && doctorProfile.languages.length > 0 && (
                <View style={{
                  backgroundColor: '#ffffff',
                  borderRadius: 20,
                  padding: 20,
                  marginBottom: 16,
                  shadowColor: '#000',
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.08,
                  shadowRadius: 8,
                  elevation: 3,
                }}>
                  <Text style={{ fontSize: 18, fontWeight: '700', color: '#1e293b', marginBottom: 12 }}>
                    {t('doctor.languages')}
                  </Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                    {doctorProfile.languages.map((lang, index) => (
                      <View
                        key={index}
                        style={{
                          paddingHorizontal: 12,
                          paddingVertical: 6,
                          borderRadius: 16,
                          backgroundColor: '#dbeafe',
                        }}
                      >
                        <Text style={{ fontSize: 13, fontWeight: '600', color: '#3b82f6' }}>
                          {lang}
                        </Text>
                      </View>
                    ))}
                  </View>
                </View>
              )}

              <View style={{ gap: 12, marginTop: 8 }}>
                <Pressable
                  onPress={() => router.push('/(tabs)/doctor-profile-edit')}
                  style={{
                    backgroundColor: '#8b5cf6',
                    borderRadius: 16,
                    padding: 16,
                    alignItems: 'center',
                    flexDirection: 'row',
                    justifyContent: 'center',
                  }}
                >
                  <MaterialIcons name="edit" size={20} color="#ffffff" style={{ marginRight: 8 }} />
                  <Text style={{ color: '#ffffff', fontWeight: '700', fontSize: 16 }}>
                    {t('doctor.editProfile')}
                  </Text>
                </Pressable>
                
                <Pressable
                  onPress={() => router.push('/(tabs)/doctor-availability')}
                  style={{
                    backgroundColor: '#f59e0b',
                    borderRadius: 16,
                    padding: 16,
                    alignItems: 'center',
                    flexDirection: 'row',
                    justifyContent: 'center',
                  }}
                >
                  <MaterialIcons name="schedule" size={20} color="#ffffff" style={{ marginRight: 8 }} />
                  <Text style={{ color: '#ffffff', fontWeight: '700', fontSize: 16 }}>
                    {t('doctor.manageAvailability')}
                  </Text>
                </Pressable>
              </View>
            </View>
          ) : (
            <View style={{ paddingHorizontal: 20, alignItems: 'center', paddingVertical: 60 }}>
              <View style={{
                width: 120,
                height: 120,
                borderRadius: 60,
                backgroundColor: '#e2e8f0',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 24,
              }}>
                <MaterialIcons name="person" size={64} color="#94a3b8" />
              </View>
              <Text style={{ fontSize: 24, fontWeight: '800', color: '#1e293b', marginBottom: 8, textAlign: 'center' }}>
                {t('doctor.profileNotComplete')}
              </Text>
              <Text style={{ fontSize: 16, color: '#64748b', marginBottom: 24, textAlign: 'center' }}>
                {t('doctor.completeProfileToStart')}
              </Text>
              <Pressable
                onPress={() => router.push('/(tabs)/doctor-profile-edit')}
                style={{
                  backgroundColor: '#8b5cf6',
                  paddingHorizontal: 32,
                  paddingVertical: 16,
                  borderRadius: 16,
                }}
              >
                <Text style={{ color: '#ffffff', fontWeight: '700', fontSize: 16 }}>
                  {t('doctor.completeProfile')}
                </Text>
              </Pressable>
            </View>
          )}
        </View>
      </ScrollView>

      <Sidebar
        visible={sidebarVisible}
        onClose={() => setSidebarVisible(false)}
        currentScreen="/(tabs)/doctor-profile"
      />
    </SafeAreaView>
  );
}
