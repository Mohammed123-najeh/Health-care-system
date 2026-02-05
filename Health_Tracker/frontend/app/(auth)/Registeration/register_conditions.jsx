import React, { useState, useEffect } from 'react';
import { View, Text, Pressable, Platform, KeyboardAvoidingView, Alert } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Button from '../../components/Button';
import TextField from '../../components/Textfildes';
import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useRegistration } from '../../contexts/RegistrationContext';
import userProfileService from '../../services/user_profile';
import authService from '../../services/authService';
import storage from '../../utils/storage';

export default function RegisterConditions() {
  const { registrationData, updateRegistrationData } = useRegistration();
  const [familyHistory, setFamilyHistory] = useState(registrationData.familyHistory || '');
  const [conditions, setConditions] = useState(registrationData.conditions || '');
  const [loading, setLoading] = useState(false);
  const insets = useSafeAreaInsets();
  const HEADER_H = 56;

  // Update global state when local state changes
  useEffect(() => {
    updateRegistrationData('familyHistory', familyHistory);
  }, [familyHistory]);

  useEffect(() => {
    updateRegistrationData('conditions', conditions);
  }, [conditions]);

  const handleContinue = async () => {
    setLoading(true);
    try {
      // Prepare profile data from registration context
      const profileData = {
        phoneNumber: registrationData.phoneNumber || '',
        gender: registrationData.gender || '',
        dateOfBirth: registrationData.dateOfBirth || '',
        bloodType: registrationData.bloodType || '',
        height: registrationData.height || '',
        weight: registrationData.weight || '',
        allergies: registrationData.allergies || '',
        familyHistory: familyHistory || '',
        conditions: conditions || '',
      };

      console.log('📤 Sending profile data:', profileData);

      // Call API to create profile
      const result = await userProfileService.createProfile(profileData);

      console.log('✅ Profile created successfully:', result);

      // Get route based on user role
      const user = await storage.getUser();
      const route = authService.getRoleBasedRoute(user);
      
      // Show success message
      Alert.alert(
        '🎉 Success!',
        'You have successfully finished your profile!',
        [
          {
            text: 'Continue',
            onPress: () => router.replace(route)
          }
        ]
      );
    } catch (error) {
      console.error('❌ Profile creation error:', error);
      Alert.alert(
        'Error',
        `Failed to save profile: ${error.message}`,
        [
          {
            text: 'Retry',
            onPress: handleContinue
          },
          {
            text: 'Skip',
            style: 'cancel',
            onPress: async () => {
              const user = await storage.getUser();
              const route = authService.getRoleBasedRoute(user);
              router.replace(route);
            }
          }
        ]
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-white">
      {/* background */}
      <View className="absolute inset-0">
        <LinearGradient colors={['#EEF2FF', '#3bbaff']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1 }} />
        <LinearGradient colors={['#a78bfa55', '#60a5fa33']} style={{ position: 'absolute', width: 240, height: 240, borderRadius: 9999, top: -40, right: -40 }} />
        <LinearGradient colors={['#3bbaff', '#ef444433']} style={{ position: 'absolute', width: 260, height: 260, borderRadius: 9999, bottom: -60, left: -60 }} />
      </View>

      {/* header */}
      <View className="px-6 pt-2 pb-4 flex-row items-center z-10">
        <Pressable
          onPress={() => router.back()}
          className="mr-4 w-10 h-10 items-center justify-center rounded-full bg-white/80"
          style={{ shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 3 }}
        >
          <MaterialIcons name="arrow-back" size={20} color="#374151" />
        </Pressable>
        <View className="flex-1">
          <Text className="text-lg font-bold text-gray-800">Medical Conditions</Text>
          <Text className="text-xs text-gray-500">Step 6 of 6</Text>
        </View>
      </View>

      {/* progress */}
      <View className="px-6 pb-2 z-10">
        <View className="flex-row items-center justify-between max-w-sm mx-auto">
          <View className="flex-1 h-1.5 rounded-full bg-green-500" />
          <View className="flex-1 h-1.5 rounded-full bg-green-500 mx-2" />
          <View className="flex-1 h-1.5 rounded-full bg-green-500" />
          <View className="flex-1 h-1.5 rounded-full bg-green-500 ml-2" />
          <View className="flex-1 h-1.5 rounded-full bg-green-500 ml-2" />
          <View className="flex-1 h-1.5 rounded-full bg-green-500 ml-2" />
          <View className="flex-1 h-1.5 rounded-full bg-blue-500 ml-2" />
        </View>
      </View>

      {/* keyboard-aware area */}
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={insets.top + HEADER_H}
      >
        <View className="flex-1 justify-center px-6">
          <View
            className="bg-white rounded-3xl p-8"
            style={{ shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 12, elevation: 5 }}
          >
            <View className="flex-row items-center justify-between mb-6">
              <View className="w-16 h-16 rounded-full items-center justify-center" style={{ backgroundColor: '#EEF2FF' }}>
                <MaterialIcons name="health-and-safety" size={32} color="#6366f1" />
              </View>
               <Button
                 title={loading ? "Saving..." : "Continue"}
                 variant="gradient"
                 className="rounded-full px-6 py-2"
                 gradientColors={['#6366f1', '#22d3ee']}
                 onPress={handleContinue}
                 disabled={loading}
               />
            </View>

            <View className="mb-8">
              <Text className="text-2xl font-bold text-gray-800 text-center mb-2">Complete Your Profile</Text>
              <Text className="text-sm text-gray-500 text-center mb-3">Any medical conditions?</Text>
              <View className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                <Text className="text-xs text-blue-700 text-center">
                  💡 <Text className="font-medium">Optional but recommended:</Text> This helps us provide more accurate health recommendations and track your medical history.
                </Text>
              </View>
            </View>

            <View className="mb-8 space-y-6">
              <View>
                <TextField
                  label="Current Medical Conditions"
                  placeholder="Enter any current medical conditions (e.g., diabetes, hypertension)"
                  value={conditions}
                  onChangeText={setConditions}
                  multiline
                  numberOfLines={3}
                  style={{
                    borderColor: '#d1d5db',
                    borderWidth: 1,
                  }}
                />
              </View>
              
              <View>
                <TextField
                  label="Family Medical History"
                  placeholder="Enter any relevant family medical history"
                  value={familyHistory}
                  onChangeText={setFamilyHistory}
                  multiline
                  numberOfLines={3}
                  style={{
                    borderColor: '#d1d5db',
                    borderWidth: 1,
                  }}
                />
              </View>
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}