import React, { useState, useEffect } from 'react';
import { View, Text, Pressable, Platform, KeyboardAvoidingView, Alert } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Button from '../../../components/Button';
import TextField from '../../../components/Textfildes';
import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useRegistration } from '../../../contexts/RegistrationContext';
import doctorService from '../../../services/doctorService';
import apiService from '../../../services/api';

export default function DoctorRegisterVerification() {
  const { registrationData, updateRegistrationData } = useRegistration();
  const [email, setEmail] = useState(registrationData.email || '');
  const [password, setPassword] = useState(registrationData.password || '');
  const [showPassword, setShowPassword] = useState(false);
  const [passwordStrength, setPasswordStrength] = useState('');
  const [loading, setLoading] = useState(false);
  const [isFormValid, setIsFormValid] = useState(false);
  const insets = useSafeAreaInsets();
  const HEADER_H = 56;

  useEffect(() => {
    updateRegistrationData('email', email);
  }, [email]);

  useEffect(() => {
    updateRegistrationData('password', password);
  }, [password]);

  const validatePassword = (pwd) => {
    const errors = [];
    
    // Length check (8-12 characters)
    if (pwd.length < 8) {
      errors.push('At least 8 characters');
    }
    if (pwd.length > 12) {
      errors.push('Maximum 12 characters');
    }
    
    // Character type requirements
    if (!/[A-Z]/.test(pwd)) {
      errors.push('One uppercase letter (A-Z)');
    }
    if (!/[a-z]/.test(pwd)) {
      errors.push('One lowercase letter (a-z)');
    }
    if (!/[0-9]/.test(pwd)) {
      errors.push('One number (0-9)');
    }
    if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(pwd)) {
      errors.push('One special character (!@#$%^&*...)');
    }
    
    return errors;
  };

  const calculatePasswordStrength = (pwd) => {
    if (pwd.length === 0) return '';
    
    const errors = validatePassword(pwd);
    // Count valid requirements (5 total: length, uppercase, lowercase, number, special)
    const validRequirements = 5 - errors.length;
    
    if (validRequirements <= 1) return 'Very Weak';
    if (validRequirements <= 2) return 'Weak';
    if (validRequirements <= 3) return 'Fair';
    if (validRequirements === 4) return 'Good';
    return 'Strong';
  };

  useEffect(() => {
    setPasswordStrength(calculatePasswordStrength(password));
    const errors = validatePassword(password);
    const valid = email.trim() && password.trim() && errors.length === 0;
    setIsFormValid(valid);
    
    // Debug: Log validation status
    if (__DEV__) {
      console.log('Password validation:', {
        email: email.trim() ? '✓' : '✗',
        password: password.trim() ? '✓' : '✗',
        errors: errors,
        isValid: errors.length === 0,
        formValid: valid
      });
    }
  }, [password, email]);

  const handleCreateAccount = async () => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email.trim()) {
      Alert.alert('Required', 'Please enter your email address');
      return;
    }
    if (!emailRegex.test(email)) {
      Alert.alert('Invalid Email', 'Please enter a valid email address');
      return;
    }

    if (!password.trim()) {
      Alert.alert('Required', 'Please enter a password');
      return;
    }

    const passwordErrors = validatePassword(password);
    if (passwordErrors.length > 0) {
      Alert.alert('Password Requirements', `Password must include:\n• ${passwordErrors.join('\n• ')}`);
      return;
    }

    if (!registrationData.firstName || !registrationData.lastName) {
      Alert.alert('Error', 'Please complete the previous steps first');
      return;
    }

    setLoading(true);
    try {
      const result = await doctorService.register({
        firstName: registrationData.firstName,
        lastName: registrationData.lastName,
        email: email,
        password: password,
        phoneNumber: registrationData.phoneNumber,
      });
      
      // Send OTP email
      try {
        await apiService.post('/send-otp', { email });
      } catch (otpError) {
        console.error('❌ Failed to send OTP:', otpError);
      }
      
      Alert.alert(
        'Account Created Successfully! 🎉',
        `Welcome Dr. ${registrationData.firstName}! Your doctor account has been created.\n\nPlease complete your profile to start seeing patients.`,
        [
          {
            text: 'Continue',
            onPress: () => {
              router.push('./doctor_register_profile');
            }
          }
        ]
      );
    } catch (error) {
      Alert.alert(
        'Registration Failed',
        error?.message || 'Failed to create account. Please try again.'
      );
      console.error('Registration error:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-white">
      <View className="absolute inset-0">
        <LinearGradient colors={['#EEF2FF', '#3bbaff']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1 }} />
        <LinearGradient colors={['#a78bfa55', '#60a5fa33']} style={{ position: 'absolute', width: 240, height: 240, borderRadius: 9999, top: -40, right: -40 }} />
        <LinearGradient colors={['#3bbaff', '#ef444433']} style={{ position: 'absolute', width: 260, height: 260, borderRadius: 9999, bottom: -60, left: -60 }} />
      </View>

      <View className="px-6 pt-2 pb-4 flex-row items-center z-10">
        <Pressable
          onPress={() => router.back()}
          className="mr-4 w-10 h-10 items-center justify-center rounded-full bg-white/80"
          style={{ shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 3 }}
        >
          <MaterialIcons name="arrow-back" size={20} color="#374151" />
        </Pressable>
        <View className="flex-1">
          <Text className="text-lg font-bold text-gray-800">Create Account</Text>
          <Text className="text-xs text-gray-500">Step 3 of 4</Text>
        </View>
      </View>

      <View className="px-6 pb-2 z-10">
        <View className="flex-row items-center justify-between max-w-sm mx-auto">
          <View className="flex-1 h-1.5 rounded-full bg-blue-500" />
          <View className="flex-1 h-1.5 rounded-full bg-blue-500 mx-2" />
          <View className="flex-1 h-1.5 rounded-full bg-blue-500" />
          <View className="flex-1 h-1.5 rounded-full bg-gray-300 ml-2" />
        </View>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={insets.top + HEADER_H}
      >
        <View className="flex-1 justify-center px-6">
          <View className="bg-white rounded-3xl p-8" style={{ shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 12, elevation: 5 }}>
            <View className="flex-row items-center justify-between mb-6">
              <View className="w-16 h-16 rounded-full items-center justify-center" style={{ backgroundColor: '#EEF2FF' }}>
                <MaterialIcons name="lock" size={32} color="#6366f1" />
              </View>
              <Button
                title={loading ? "Creating..." : "Create"}
                variant="gradient"
                className="rounded-full px-6 py-2"
                gradientColors={isFormValid ? ['#6366f1', '#22d3ee'] : ['#e5e7eb', '#d1d5db']}
                onPress={handleCreateAccount}
                disabled={loading || !isFormValid}
              />
            </View>

            <View className="mb-6">
              <Text className="text-2xl font-bold text-gray-800 text-center mb-2">Create your doctor account</Text>
              <Text className="text-sm text-gray-500 text-center">Enter your email and password to continue</Text>
              <View className="mt-3 bg-blue-50 rounded-lg p-3">
                <Text className="text-xs font-semibold text-blue-800 mb-1">Password Requirements:</Text>
                <Text className="text-xs text-blue-700">• 8-12 characters</Text>
                <Text className="text-xs text-blue-700">• One uppercase letter</Text>
                <Text className="text-xs text-blue-700">• One lowercase letter</Text>
                <Text className="text-xs text-blue-700">• One number</Text>
                <Text className="text-xs text-blue-700">• One special character</Text>
              </View>
            </View>

            <View className="mb-6 space-y-4">
              <View>
                <TextField
                  label="Email Address"
                  placeholder="Enter your email address"
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoComplete="email"
                  style={{ borderColor: '#d1d5db', borderWidth: 1 }}
                />
              </View>

              <View>
                <TextField
                  label="Password"
                  placeholder="Enter your password"
                  value={password}
                  onChangeText={(text) => {
                    setPassword(text);
                    setPasswordStrength(calculatePasswordStrength(text));
                  }}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoComplete="new-password"
                  style={{
                    borderColor: password ? (passwordStrength === 'Strong' ? '#10b981' : passwordStrength === 'Good' ? '#22c55e' : passwordStrength === 'Fair' ? '#f59e0b' : '#ef4444') : '#d1d5db',
                    borderWidth: 1,
                  }}
                />
                <Pressable
                  onPress={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-8"
                >
                  <MaterialIcons name={showPassword ? 'visibility-off' : 'visibility'} size={24} color="#6b7280" />
                </Pressable>
              </View>

              {password && (
                <View className="bg-gray-50 rounded-lg p-3">
                  <Text className="text-sm font-medium text-gray-700 mb-2">
                    Password Strength: <Text className={`font-bold ${
                      passwordStrength === 'Strong' ? 'text-green-600' : 
                      passwordStrength === 'Good' ? 'text-green-500' :
                      passwordStrength === 'Fair' ? 'text-yellow-600' :
                      passwordStrength === 'Weak' ? 'text-orange-600' : 'text-red-600'
                    }`}>{passwordStrength}</Text>
                  </Text>
                  {validatePassword(password).length > 0 && (
                    <View className="mt-2">
                      <Text className="text-xs font-medium text-gray-600 mb-1">Requirements:</Text>
                      {validatePassword(password).map((error, index) => (
                        <Text key={index} className="text-xs text-red-600">• {error}</Text>
                      ))}
                    </View>
                  )}
                </View>
              )}
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
