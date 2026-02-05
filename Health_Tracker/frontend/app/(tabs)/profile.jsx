import React, { useEffect, useState } from 'react';
import { 
  View, 
  Text, 
  SafeAreaView, 
  ScrollView, 
  Pressable, 
  Alert,
  Image,
  ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import authService from '../services/authService';
import userProfileService from '../services/user_profile';
import apiService from '../services/api';
import storage from '../utils/storage';
import Sidebar from '../components/Sidebar';

export default function Profile() {
  const [userData, setUserData] = useState(null);
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  useEffect(() => {
    loadUserData();
  }, []);

  const loadUserData = async () => {
    try {
      // Try to get fresh user data from API first
      try {
        const freshUser = await authService.fetchCurrentUser();
        if (freshUser) {
          setUserData(freshUser);
          // Also update stored user data
          await storage.saveUser(freshUser);
          return;
        }
      } catch (apiError) {
        console.log('Could not fetch from API, using cached data');
      }
      
      // Fallback to cached data
      const user = await authService.getCurrentUser();
      setUserData(user);
    } catch (error) {
      console.error('Failed to load user data:', error);
    }
  };

  const handleProfileImageUpload = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Required', 'Please grant permission to access your photos.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (result.canceled || !result.assets[0]) return;

      setUploadingImage(true);
      const imageUri = result.assets[0].uri;

      // Create form data
      const formData = new FormData();
      formData.append('profile_picture', {
        uri: imageUri,
        type: 'image/jpeg',
        name: `profile_${Date.now()}.jpg`,
      });

      // Upload to backend using direct fetch (FormData needs special handling)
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

      console.log('Upload response:', JSON.stringify(response, null, 2)); // Debug log

      if (response.status === 'success' || response.data) {
        // Get the new profile picture URL from response
        const newProfilePicture = response.data?.profile_picture;
        const fullUserData = response.data?.user; // Full user object from backend
        
        console.log('New profile picture URL:', newProfilePicture); // Debug log
        console.log('Full user data from response:', fullUserData); // Debug log
        
        // Update user data - use full user object if available, otherwise merge
        let updatedUser;
        if (fullUserData) {
          // Use full user object from response
          updatedUser = fullUserData;
        } else if (newProfilePicture) {
          // Fallback: merge with existing user data
          const currentUser = userData || {};
          updatedUser = { ...currentUser, profile_picture: newProfilePicture };
        }
        
        if (updatedUser) {
          console.log('Setting userData to:', updatedUser);
          setUserData(updatedUser);
          // Update stored user data
          await storage.saveUser(updatedUser);
          console.log('Updated user data with profile picture');
        }
        
        // Also fetch fresh user data from API to ensure everything is in sync
        // This will get the updated user from /api/user endpoint
        await loadUserData();
        Alert.alert('Success', 'Profile picture updated successfully!');
      } else {
        console.log('Upload failed - response:', response);
        Alert.alert('Error', response.message || 'Failed to update profile picture');
      }
    } catch (error) {
      console.error('Error uploading profile picture:', error);
      Alert.alert('Error', 'Failed to upload profile picture');
    } finally {
      setUploadingImage(false);
    }
  };

  const toggleSidebar = () => {
    setSidebarVisible(!sidebarVisible);
  };

  const handleLogout = async () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: async () => {
            try {
              await authService.logout();
              router.replace('/welcome_page');
            } catch (error) {
              console.error('Logout error:', error);
              router.replace('/welcome_page');
            }
          }
        }
      ]
    );
  };

  const menuItems = [
    {
      id: 'personal-info',
      title: 'Personal Information',
      subtitle: 'Update your basic details',
      icon: 'person',
      color: '#3b82f6',
      onPress: () => Alert.alert('Coming Soon', 'Personal information editing will be available soon.')
    },
    {
      id: 'health-profile',
      title: 'Health Profile',
      subtitle: 'Manage your health information',
      icon: 'favorite',
      color: '#ef4444',
      onPress: () => router.push('/(tabs)/health-profile')
    },
    {
      id: 'notifications',
      title: 'Notifications',
      subtitle: 'Configure your preferences',
      icon: 'notifications',
      color: '#f59e0b',
      onPress: () => router.push('/(tabs)/notifications')
    },
    {
      id: 'privacy',
      title: 'Privacy & Security',
      subtitle: 'Manage your data and security',
      icon: 'security',
      color: '#10b981',
      onPress: () => router.push('/(tabs)/privacy-security')
    },
    {
      id: 'help',
      title: 'Help & Support',
      subtitle: 'Get help and contact support',
      icon: 'help',
      color: '#8b5cf6',
      onPress: () => Alert.alert('Coming Soon', 'Help and support will be available soon.')
    },
  ];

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
            onPress={toggleSidebar}
            className="w-10 h-10 items-center justify-center rounded-full bg-white/80 mr-4"
            style={{
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.1,
              shadowRadius: 4,
              elevation: 3,
            }}
          >
            <MaterialIcons name="menu" size={20} color="#374151" />
          </Pressable>
          
          <View className="flex-1">
            <Text className="text-2xl font-bold text-gray-800">Profile</Text>
            <Text className="text-gray-600">Manage your account settings</Text>
          </View>
        </View>
      </View>

      {/* Main Content */}
      <ScrollView className="flex-1 px-6" showsVerticalScrollIndicator={false}>
        {/* User Profile Card */}
        <View className="bg-white rounded-3xl p-6 mb-6" style={{
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.1,
          shadowRadius: 12,
          elevation: 5,
        }}>
          <View className="items-center mb-6">
            <View style={{ position: 'relative' }}>
              {userData?.profile_picture ? (
                <Image
                  key={userData.profile_picture} // Force re-render when URL changes
                  source={{ uri: userData.profile_picture }}
                  style={{ 
                    width: 96, 
                    height: 96, 
                    borderRadius: 48,
                    marginBottom: 16,
                  }}
                  onError={(error) => {
                    console.error('Image load error:', error.nativeEvent?.error || error);
                    console.log('Failed to load image URL:', userData.profile_picture);
                  }}
                  onLoad={() => {
                    console.log('Image loaded successfully:', userData.profile_picture);
                  }}
                />
              ) : (
                <View style={{
                  width: 96,
                  height: 96,
                  borderRadius: 48,
                  backgroundColor: '#dbeafe',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 16,
                }}>
                  <MaterialIcons name="person" size={48} color="#3b82f6" />
                </View>
              )}
              
              {/* Small button to change image - positioned above avatar */}
              <Pressable
                onPress={handleProfileImageUpload}
                disabled={uploadingImage}
                style={{
                  position: 'absolute',
                  top: -8,
                  right: 0,
                  backgroundColor: '#3b82f6',
                  width: 32,
                  height: 32,
                  borderRadius: 16,
                  alignItems: 'center',
                  justifyContent: 'center',
                  shadowColor: '#000',
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.25,
                  shadowRadius: 3.84,
                  elevation: 5,
                  borderWidth: 2,
                  borderColor: '#ffffff',
                }}
              >
                {uploadingImage ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <MaterialIcons name="camera-alt" size={18} color="#ffffff" />
                )}
              </Pressable>
            </View>
            <Text className="text-xl font-bold text-gray-800">
              {userData?.first_name || 'User'} {userData?.last_name || ''}
            </Text>
            <Text className="text-gray-500">
              {userData?.email || 'user@example.com'}
            </Text>
          </View>

          <View className="bg-gray-50 rounded-xl p-4">
            <Text className="text-gray-600 text-sm text-center">
              Member since {userData?.created_at ? new Date(userData.created_at).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) : 'Recently'}
            </Text>
          </View>
        </View>


        {/* Menu Items */}
        <View className="bg-white rounded-3xl p-6 mb-6" style={{
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.1,
          shadowRadius: 12,
          elevation: 5,
        }}>
          <Text className="text-lg font-bold text-gray-800 mb-4">Settings</Text>
          
          {menuItems.map((item, index) => (
            <Pressable
              key={item.id}
              onPress={item.onPress}
              className={`flex-row items-center p-4 rounded-xl ${
                index < menuItems.length - 1 ? 'mb-2' : ''
              }`}
              style={{
                backgroundColor: '#f9fafb'
              }}
            >
              <View 
                className="w-12 h-12 rounded-full items-center justify-center mr-4"
                style={{ backgroundColor: `${item.color}20` }}
              >
                <MaterialIcons name={item.icon} size={24} color={item.color} />
              </View>
              
              <View className="flex-1">
                <Text className="text-gray-800 font-medium">{item.title}</Text>
                <Text className="text-gray-500 text-sm">{item.subtitle}</Text>
              </View>
              
              <MaterialIcons name="chevron-right" size={24} color="#9ca3af" />
            </Pressable>
          ))}
        </View>

        {/* Logout Button */}
        <Pressable
          onPress={handleLogout}
          className="flex-row items-center justify-center p-4 bg-red-50 rounded-3xl mb-6"
        >
          <MaterialIcons name="logout" size={24} color="#ef4444" />
          <Text className="text-red-600 font-medium ml-3">Logout</Text>
        </Pressable>

        {/* App Info */}
        <View className="items-center py-6">
          <Text className="text-gray-400 text-sm">Health Tracker v1.0.0</Text>
          <Text className="text-gray-400 text-xs mt-1">
            Powered by AI-powered medical analysis
          </Text>
        </View>
      </ScrollView>

      {/* Sidebar */}
      <Sidebar
        visible={sidebarVisible}
        onClose={() => setSidebarVisible(false)}
        currentScreen="/(tabs)/profile"
      />
    </SafeAreaView>
  );
}
