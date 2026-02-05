import React, { useState, useEffect } from 'react';
import {
  View, Text, Pressable, Platform, KeyboardAvoidingView, ScrollView, Keyboard, Alert, Dimensions
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Button from '../../../components/Button';
import TextField from '../../../components/Textfildes';
import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useRegistration } from '../../../contexts/RegistrationContext';

const ROLE_STORAGE_KEY = '@selected_role';

export default function DoctorRegisterName() {
  const { registrationData, updateRegistrationData } = useRegistration();
  const [firstName, setFirstName] = useState(registrationData.firstName || '');
  const [lastName, setLastName] = useState(registrationData.lastName || '');
  const [firstNameError, setFirstNameError] = useState('');
  const [lastNameError, setLastNameError] = useState('');
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);
  const insets = useSafeAreaInsets();
  const HEADER_H = 56;
  
  const { width: screenWidth } = Dimensions.get('window');
  const isWeb = Platform.OS === 'web';
  
  const getContainerWidth = () => {
    if (isWeb) {
      return Math.min(480, screenWidth * 0.9);
    }
    return screenWidth;
  };

  useEffect(() => {
    updateRegistrationData('firstName', firstName);
    updateRegistrationData('lastName', lastName);
    
    // Ensure role is set to doctor
    const loadRole = async () => {
      try {
        const selectedRole = await AsyncStorage.getItem(ROLE_STORAGE_KEY);
        if (selectedRole === 'doctor') {
          updateRegistrationData('role', 'doctor');
        }
      } catch (error) {
        console.error('❌ Error loading role:', error);
      }
    };
    loadRole();
  }, [firstName, lastName]);

  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => setIsKeyboardVisible(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setIsKeyboardVisible(false));
    return () => {
      show?.remove();
      hide?.remove();
    };
  }, []);

  const handleContinue = () => {
    setFirstNameError('');
    setLastNameError('');
    let hasErrors = false;

    if (!firstName.trim()) {
      setFirstNameError('First name is required');
      hasErrors = true;
    } else if (firstName.trim().length < 3) {
      setFirstNameError('First name must be at least 3 characters');
      hasErrors = true;
    }

    if (!lastName.trim()) {
      setLastNameError('Last name is required');
      hasErrors = true;
    }

    if (hasErrors) return;

    router.push('./doctor_register_phone');
  };

  return (
    <SafeAreaView className="flex-1 bg-white">
      <View className="absolute inset-0">
        <LinearGradient colors={['#EEF2FF', '#3bbaff']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1 }} />
        <LinearGradient colors={['#a78bfa55', '#60a5fa33']} style={{ position: 'absolute', width: 240, height: 240, borderRadius: 9999, top: -40, right: -40 }} />
        <LinearGradient colors={['#3bbaff', '#ef444433']} style={{ position: 'absolute', width: 260, height: 260, borderRadius: 9999, bottom: -60, left: -60 }} />
      </View>

      {isWeb && (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 20 }}>
          <View style={{ width: getContainerWidth() }}>
            <View className="px-6 pt-2 pb-4 flex-row items-center z-10">
              <Pressable
                onPress={() => router.back()}
                className="mr-4 w-10 h-10 items-center justify-center rounded-full bg-white/80"
                style={{ shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 3 }}
              >
                <MaterialIcons name="arrow-back" size={20} color="#374151" />
              </Pressable>
              <View className="flex-1">
                <Text className="text-lg font-bold text-gray-800">Doctor Registration</Text>
                <Text className="text-xs text-gray-500">Step 1 of 4</Text>
              </View>
            </View>

            <View className="px-6 pb-2 z-10">
              <View className="flex-row items-center justify-between max-w-sm mx-auto">
                <View className="flex-1 h-1.5 rounded-full bg-blue-500" />
                <View className="flex-1 h-1.5 rounded-full bg-gray-300 mx-2" />
                <View className="flex-1 h-1.5 rounded-full bg-gray-300" />
                <View className="flex-1 h-1.5 rounded-full bg-gray-300 ml-2" />
              </View>
            </View>

            <KeyboardAvoidingView
              style={{ flex: 1 }}
              behavior={Platform.OS === 'ios' ? 'padding' : undefined}
              keyboardVerticalOffset={insets.top + HEADER_H + 32}
            >
              <ScrollView
                contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 16, paddingBottom: isKeyboardVisible ? 120 : 140, flexGrow: 1 }}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
              >
                <View className="mt-6 bg-white rounded-3xl p-8" style={{ shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 12, elevation: 5, minHeight: 400 }}>
                  <View className="flex-row items-center justify-between mb-6">
                    <View className="w-16 h-16 rounded-full items-center justify-center" style={{ backgroundColor: '#EEF2FF' }}>
                      <MaterialIcons name="medical-services" size={32} color="#6366f1" />
                    </View>
                    <Button
                      title="Continue"
                      variant="gradient"
                      className="rounded-full px-6 py-2"
                      gradientColors={firstName.trim() && lastName.trim() ? ['#6366f1', '#22d3ee'] : ['#e5e7eb', '#d1d5db']}
                      onPress={handleContinue}
                      disabled={!firstName.trim() || !lastName.trim()}
                    />
                  </View>

                  <View className="mb-6">
                    <Text className="text-2xl font-bold text-gray-800 text-center mb-2">What's your name?</Text>
                    <Text className="text-sm text-gray-500 text-center">We'll use this for your doctor profile</Text>
                  </View>

                  <View className="mb-6 space-y-4">
                    <View>
                      <TextField
                        label="First Name"
                        placeholder="Enter your first name"
                        value={firstName}
                        onChangeText={setFirstName}
                        autoCapitalize="words"
                        autoComplete="given-name"
                        style={{ borderColor: firstNameError ? '#ef4444' : '#d1d5db', borderWidth: 1 }}
                      />
                      {firstNameError && <Text className="text-red-500 text-xs px-2 -mt-3">{firstNameError}</Text>}
                    </View>

                    <View>
                      <TextField
                        label="Last Name"
                        placeholder="Enter your last name"
                        value={lastName}
                        onChangeText={setLastName}
                        autoCapitalize="words"
                        autoComplete="family-name"
                        style={{ borderColor: lastNameError ? '#ef4444' : '#d1d5db', borderWidth: 1 }}
                      />
                      {lastNameError && <Text className="text-red-500 text-xs px-2 -mt-3">{lastNameError}</Text>}
                    </View>
                  </View>
                </View>
              </ScrollView>
            </KeyboardAvoidingView>
          </View>
        </View>
      )}
      
      {!isWeb && (
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          keyboardVerticalOffset={Platform.OS === 'ios' ? insets.top : 0}
        >
          <ScrollView
            contentContainerStyle={{
              paddingHorizontal: 24,
              paddingTop: 12,
              paddingBottom: isKeyboardVisible ? 320 : 100,
              flexGrow: 1,
            }}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="interactive"
            showsVerticalScrollIndicator={false}
          >
            <View className="pt-2 pb-4 flex-row items-center">
              <Pressable
                onPress={() => router.back()}
                className="mr-4 w-10 h-10 items-center justify-center rounded-full bg-white/80"
                style={{ shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 3 }}
              >
                <MaterialIcons name="arrow-back" size={20} color="#374151" />
              </Pressable>
              <View className="flex-1">
                <Text className="text-lg font-bold text-gray-800">Doctor Registration</Text>
                <Text className="text-xs text-gray-500">Step 1 of 4</Text>
              </View>
            </View>

            <View className="pb-4">
              <View className="flex-row items-center justify-between max-w-sm">
                <View className="flex-1 h-1.5 rounded-full bg-blue-500" />
                <View className="flex-1 h-1.5 rounded-full bg-gray-300 mx-2" />
                <View className="flex-1 h-1.5 rounded-full bg-gray-300" />
                <View className="flex-1 h-1.5 rounded-full bg-gray-300 ml-2" />
              </View>
            </View>

            <View className="mt-2 bg-white rounded-3xl p-8" style={{ shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 12, elevation: 5 }}>
                <View className="flex-row items-center justify-between mb-6">
                  <View className="w-16 h-16 rounded-full items-center justify-center" style={{ backgroundColor: '#EEF2FF' }}>
                    <MaterialIcons name="medical-services" size={32} color="#6366f1" />
                  </View>
                  <Button
                    title="Continue"
                    variant="gradient"
                    className="rounded-full px-6 py-2"
                    gradientColors={firstName.trim() && lastName.trim() ? ['#6366f1', '#22d3ee'] : ['#e5e7eb', '#d1d5db']}
                    onPress={handleContinue}
                    disabled={!firstName.trim() || !lastName.trim()}
                  />
                </View>

                <View className="mb-6">
                  <Text className="text-2xl font-bold text-gray-800 text-center mb-2">What's your name?</Text>
                  <Text className="text-sm text-gray-500 text-center">We'll use this for your doctor profile</Text>
                </View>

                <View className="mb-6 space-y-4">
                  <View>
                    <TextField
                      label="First Name"
                      placeholder="Enter your first name"
                      value={firstName}
                      onChangeText={setFirstName}
                      autoCapitalize="words"
                      autoComplete="given-name"
                      style={{ borderColor: firstNameError ? '#ef4444' : '#d1d5db', borderWidth: 1 }}
                    />
                    {firstNameError && <Text className="text-red-500 text-xs px-2 -mt-3">{firstNameError}</Text>}
                  </View>

                  <View>
                    <TextField
                      label="Last Name"
                      placeholder="Enter your last name"
                      value={lastName}
                      onChangeText={setLastName}
                      autoCapitalize="words"
                      autoComplete="family-name"
                      style={{ borderColor: lastNameError ? '#ef4444' : '#d1d5db', borderWidth: 1 }}
                    />
                    {lastNameError && <Text className="text-red-500 text-xs px-2 -mt-3">{lastNameError}</Text>}
                  </View>
                </View>
              </View>
          </ScrollView>
        </KeyboardAvoidingView>
      )}
    </SafeAreaView>
  );
}
