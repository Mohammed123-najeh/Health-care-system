import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, Pressable, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import userProfileService from '../services/user_profile';

export default function HealthProfileScreen() {
  const [profileData, setProfileData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const response = await userProfileService.getProfile();
      if (response?.status === 'success') {
        setProfileData(response.data);
      } else {
        // Fallback to getMyProfile if getProfile doesn't work
        const userResponse = await userProfileService.getMyProfile();
        const userData = userResponse?.data || userResponse;
        setProfileData(userData?.profile || userData);
      }
    } catch (e) {
      console.error('Failed to load health profile:', e);
      setError('Failed to load health profile');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-white">
      {/* Background */}
      <View className="absolute inset-0">
        <LinearGradient colors={['#EEF2FF', '#3bbaff']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1 }} />
        <LinearGradient colors={['#a78bfa55', '#60a5fa33']} style={{ position: 'absolute', width: 240, height: 240, borderRadius: 9999, top: -40, right: -40 }} />
        <LinearGradient colors={['#3bbaff', '#ef444433']} style={{ position: 'absolute', width: 260, height: 260, borderRadius: 9999, bottom: -60, left: -60 }} />
      </View>

      {/* Header */}
      <View className="px-6 pt-4 pb-6">
          <View className="flex-row items-center justify-between">
          <Pressable
            onPress={() => router.replace('/(tabs)/profile')}
            className="w-10 h-10 items-center justify-center rounded-full bg-white/80 mr-4"
            style={{
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.1,
              shadowRadius: 4,
              elevation: 3,
            }}
          >
            <MaterialIcons name="arrow-back" size={20} color="#374151" />
          </Pressable>
          <View className="flex-1">
            <Text className="text-2xl font-bold text-gray-800">Health Profile</Text>
            <Text className="text-gray-600">Your health information</Text>
          </View>
          <Pressable onPress={() => router.push('/(tabs)/health-profile-edit')} className="px-4 py-2 rounded-xl bg-white/80">
            <Text className="text-indigo-600">Edit</Text>
          </Pressable>
        </View>
      </View>

      <ScrollView
        className="flex-1 px-6"
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={isLoading} onRefresh={loadProfile} />}
      >
        <View className="bg-white rounded-3xl p-6 mb-6" style={{
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.1,
          shadowRadius: 12,
          elevation: 5,
        }}>
          {isLoading ? (
            <Text className="text-gray-500">Loading...</Text>
          ) : error ? (
            <Text className="text-red-500">{error}</Text>
          ) : (
            <View>
              <View className="flex-row justify-between py-2">
                <Text className="text-gray-500">Phone</Text>
                <Text className="text-gray-800 font-medium">{profileData?.phone_number || '—'}</Text>
              </View>
              <View className="flex-row justify-between py-2">
                <Text className="text-gray-500">Gender</Text>
                <Text className="text-gray-800 font-medium">{profileData?.gender || '—'}</Text>
              </View>
              <View className="flex-row justify-between py-2">
                <Text className="text-gray-500">Date of Birth</Text>
                <Text className="text-gray-800 font-medium">{profileData?.date_of_birth ? new Date(profileData.date_of_birth).toLocaleDateString() : '—'}</Text>
              </View>
              <View className="flex-row justify-between py-2">
                <Text className="text-gray-500">Blood Type</Text>
                <Text className="text-gray-800 font-medium">{profileData?.blood_type || '—'}</Text>
              </View>
              <View className="flex-row justify-between py-2">
                <Text className="text-gray-500">Height</Text>
                <Text className="text-gray-800 font-medium">{profileData?.height ? `${profileData.height} cm` : '—'}</Text>
              </View>
              <View className="flex-row justify-between py-2">
                <Text className="text-gray-500">Weight</Text>
                <Text className="text-gray-800 font-medium">{profileData?.weight ? `${profileData.weight} kg` : '—'}</Text>
              </View>
              <View className="py-2">
                <Text className="text-gray-500 mb-1">Allergies</Text>
                <Text className="text-gray-800 font-medium">{Array.isArray(profileData?.allergies) ? (profileData.allergies.length ? profileData.allergies.join(', ') : '—') : (profileData?.allergies || '—')}</Text>
              </View>
              <View className="py-2">
                <Text className="text-gray-500 mb-1">Medical Conditions</Text>
                <Text className="text-gray-800 font-medium">{Array.isArray(profileData?.medical_conditions) ? (profileData.medical_conditions.length ? profileData.medical_conditions.join(', ') : '—') : (profileData?.medical_conditions || '—')}</Text>
              </View>
              <View className="py-2">
                <Text className="text-gray-500 mb-1">Family History</Text>
                <Text className="text-gray-800 font-medium">{profileData?.family_history || '—'}</Text>
              </View>
            </View>
          )}
        </View>

        {/* Emergency Contacts Section */}
        {profileData?.emergency_contacts && Array.isArray(profileData.emergency_contacts) && profileData.emergency_contacts.length > 0 && (
          <View className="bg-white rounded-3xl p-6 mb-6" style={{
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.1,
            shadowRadius: 12,
            elevation: 5,
          }}>
            <View className="flex-row items-center mb-4">
              <MaterialIcons name="contacts" size={24} color="#6366f1" />
              <Text className="text-xl font-bold text-gray-800 ml-2">Emergency Contacts</Text>
            </View>
            <Text className="text-gray-500 text-sm mb-4">Relatives who will receive health alerts</Text>
            
            {profileData.emergency_contacts.map((contact, index) => (
              <View key={index} className="mb-4 p-4 bg-indigo-50 rounded-xl border border-indigo-100">
                <View className="flex-row items-center mb-2">
                  <MaterialIcons name="person" size={20} color="#6366f1" />
                  <Text className="text-gray-800 font-semibold ml-2 text-lg">{contact.name || 'Unnamed Contact'}</Text>
                </View>
                {contact.phone && (
                  <View className="flex-row items-center mb-1">
                    <MaterialIcons name="phone" size={16} color="#6b7280" />
                    <Text className="text-gray-600 ml-2">{contact.phone}</Text>
                  </View>
                )}
                {contact.email && (
                  <View className="flex-row items-center">
                    <MaterialIcons name="email" size={16} color="#6b7280" />
                    <Text className="text-gray-600 ml-2">{contact.email}</Text>
                  </View>
                )}
              </View>
            ))}
          </View>
        )}

        {/* Placeholder for future edit actions */}
        {/* <Pressable className="flex-row items-center justify-center p-4 bg-indigo-50 rounded-3xl mb-6">
          <MaterialIcons name="edit" size={24} color="#6366f1" />
          <Text className="text-indigo-600 font-medium ml-3">Edit Health Profile</Text>
        </Pressable> */}

        <View className="items-center py-6">
          <Text className="text-gray-400 text-sm">Health Profile</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}


