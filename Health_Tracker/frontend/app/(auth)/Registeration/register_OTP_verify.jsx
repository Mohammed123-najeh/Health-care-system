import React, { useState, useEffect, useRef } from 'react';
import { View, Text, Pressable, Platform, KeyboardAvoidingView, Image, Alert, TextInput, ScrollView, Keyboard } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Button from '../../components/Button';
import TextField from '../../components/Textfildes';
import { AntDesign, MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import TypingText from '../../components/TypingText';
import { useRegistration } from '../../contexts/RegistrationContext';
import apiService from '../../services/api';

import logo from '../../../assets/images/cropped_circle_image.png';

export default function RegisterEmailVerify() {
  const { registrationData, updateRegistrationData } = useRegistration();
  const [verificationCode, setVerificationCode] = useState(registrationData.verificationCode);
  const [codeError, setCodeError] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [timeLeft, setTimeLeft] = useState(60); // 60 seconds
  const [canResend, setCanResend] = useState(false);
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);
  const insets = useSafeAreaInsets();
  const HEADER_H = 56;
  const textInputRef = useRef(null);

  // Split verification code into individual digits
  const codeDigits = verificationCode.split('').concat(Array(6 - verificationCode.length).fill(''));

  // Update global state when local state changes
  useEffect(() => {
    updateRegistrationData('verificationCode', verificationCode);
  }, [verificationCode, updateRegistrationData]);

  useEffect(() => {
    const keyboardDidShowListener = Keyboard.addListener('keyboardDidShow', () => {
      setIsKeyboardVisible(true);
    });
    const keyboardDidHideListener = Keyboard.addListener('keyboardDidHide', () => {
      setIsKeyboardVisible(false);
    });

    return () => {
      keyboardDidHideListener?.remove();
      keyboardDidShowListener?.remove();
    };
  }, []);

  // Timer for resend functionality
  useEffect(() => {
    if (timeLeft > 0) {
      const timer = setTimeout(() => setTimeLeft(timeLeft - 1), 1000);
      return () => clearTimeout(timer);
    } else {
      setCanResend(true);
    }
  }, [timeLeft]);

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleBoxPress = (index) => {
    // Focus the hidden input when a box is pressed
    if (textInputRef.current) {
      textInputRef.current.focus();
    }
  };

  const handleCodeChange = (text) => {
    // Only allow digits and limit to 6 characters
    const cleanText = text.replace(/[^0-9]/g, '').slice(0, 6);
    setVerificationCode(cleanText);
    setCodeError(''); // Clear error when user types

    // Auto-verify when 6 digits are entered
    if (cleanText.length === 6) {
      handleVerifyCode(cleanText);
    }
  };

  const handleVerifyCode = async (code = verificationCode) => {
    if (code.length !== 6) {
      setCodeError('Please enter all 6 digits');
      return;
    }

    setIsVerifying(true);
    setCodeError('');

    try {
      // Call the API to verify OTP
      console.log('🔍 Verifying OTP for email:', registrationData.email);
      const response = await apiService.post('/verify-otp', {
        email: registrationData.email,
        otp_code: code
      });

      if (response.status === 'success') {
        Alert.alert(
          'Verification Successful! ✅',
          'Your email has been verified successfully.',
          [
            {
              text: 'Continue',
              onPress: () => {
                // Navigate to profile completion choice
                console.log('✅ Email verified successfully with code:', code);
                router.push('./profile_completion_choice');
              }
            }
          ]
        );
      } else {
        setCodeError(response.message || 'Invalid verification code. Please try again.');
      }
    } catch (error) {
      console.error('❌ OTP verification failed:', error);
      setCodeError(error.message || 'Verification failed. Please try again.');
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResendCode = async () => {
    if (!canResend) return;

    setTimeLeft(60);
    setCanResend(false);
    setVerificationCode('');
    setCodeError('');

    try {
      // Call the API to resend OTP
      console.log('📧 Resending OTP to email:', registrationData.email);
      const response = await apiService.post('/send-otp', { 
        email: registrationData.email 
      });
      
      if (response.status === 'success') {
        Alert.alert('Code Sent ✅', 'A new verification code has been sent to your email.');
      } else {
        throw new Error(response.message || 'Failed to resend code');
      }
    } catch (error) {
      console.error('❌ Failed to resend OTP:', error);
      Alert.alert('Error', 'Failed to resend verification code. Please try again.');
      setCanResend(true); // Allow user to try again
    }
  };

  const isCodeComplete = verificationCode.length === 6;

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
          <Text className="text-lg font-bold text-gray-800">Email Verification</Text>
          <Text className="text-xs text-gray-500">Step 3 of 3</Text>
        </View>
      </View>

      {/* progress */}
      <View className="px-6 pb-2 z-10">
        <View className="flex-row items-center justify-between max-w-sm mx-auto">
          <View className="flex-1 h-1.5 rounded-full bg-green-500" />
          <View className="flex-1 h-1.5 rounded-full bg-green-500 mx-2" />
          <View className="flex-1 h-1.5 rounded-full bg-blue-500" />
        </View>
      </View>

      {/* keyboard-aware area */}
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={insets.top + HEADER_H}
      >
        <ScrollView
          contentContainerStyle={{ 
            paddingHorizontal: 24, 
            paddingBottom: isKeyboardVisible ? 220 : 140,
            paddingTop: 16
          }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View
            className="mt-6 bg-white rounded-3xl p-8"
            style={{ shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 12, elevation: 5 }}
          >
            <View className="flex-row items-center justify-between mb-6">
              <View className="w-16 h-16 rounded-full items-center justify-center" style={{ backgroundColor: '#EEF2FF' }}>
                <MaterialIcons name="verified-user" size={32} color="#6366f1" />
              </View>
               <Button
                 title={isVerifying ? "Verifying..." : "Verify"}
                 variant="gradient"
                 className="rounded-full px-6 py-2"
                 gradientColors={isCodeComplete ? ['#6366f1', '#22d3ee'] : ['#e5e7eb', '#d1d5db']}
                 onPress={() => handleVerifyCode()}
                 disabled={!isCodeComplete || isVerifying}
               />
            </View>

            <View className="mb-6">
              <Text className="text-2xl font-bold text-gray-800 text-center mb-2">Verify your email</Text>
              <Text className="text-sm text-gray-500 text-center">
                We've sent a 6-digit code to {registrationData.email || 'your email'}
              </Text>
            </View>

            <View className="mb-6">
              {/* OTP Input Boxes */}
              <View className="flex-row justify-between mb-4">
                {codeDigits.map((digit, index) => (
                  <Pressable
                    key={index}
                    onPress={() => handleBoxPress(index)}
                    className={`w-12 h-12 rounded-xl border-2 items-center justify-center ${
                      digit ? 'border-blue-500 bg-blue-50' : 'border-gray-300 bg-white'
                    }`}
                    style={{
                      shadowColor: '#000',
                      shadowOffset: { width: 0, height: 1 },
                      shadowOpacity: 0.05,
                      shadowRadius: 2,
                      elevation: 1,
                    }}
                  >
                    <Text className="text-xl font-bold text-gray-800">
                      {digit}
                    </Text>
                  </Pressable>
                ))}
              </View>

              {/* Hidden TextInput for actual input */}
              <TextInput
                ref={textInputRef}
                value={verificationCode}
                onChangeText={handleCodeChange}
                keyboardType="numeric"
                maxLength={6}
                style={{ position: 'absolute', opacity: 0, height: 0 }}
                autoFocus={true}
              />

              {/* Error Display */}
              {codeError && (
                <View className="bg-red-50 border border-red-200 rounded-lg p-3 mb-4">
                  <Text className="text-red-600 text-sm text-center">{codeError}</Text>
                </View>
              )}

              {/* Resend Code */}
              <View className="items-center">
                <Text className="text-sm text-gray-500 mb-2">
                  Didn't receive the code?
                </Text>
                <Pressable
                  onPress={handleResendCode}
                  disabled={!canResend}
                  className={`${canResend ? 'opacity-100' : 'opacity-50'}`}
                >
                  <Text className={`text-sm font-medium ${canResend ? 'text-blue-600' : 'text-gray-400'}`}>
                    {canResend ? 'Resend Code' : `Resend in ${formatTime(timeLeft)}`}
                  </Text>
                </Pressable>
              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}