import React, { useState } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import TextField from '../components/Textfildes';
import Button from '../components/Button';
import authService from '../services/authService';
import {
  isWeb,
  AUTH_CARD_MAX_WIDTH,
  AUTH_WEB_PADDING,
} from '../constants/authLayout';

export default function ResetPassword() {
  const params = useLocalSearchParams();
  const [email, setEmail] = useState(params.email ? String(params.email) : '');
  const [otpCode, setOtpCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleReset = async () => {
    if (!email || !otpCode || !newPassword || !confirmPassword) {
      Alert.alert('Missing Information', 'Please fill in all fields.');
      return;
    }
    if (newPassword.length < 8) {
      Alert.alert('Weak Password', 'New password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert('Mismatch', 'New password and confirmation do not match.');
      return;
    }
    setLoading(true);
    try {
      const response = await authService.resetPassword(
        email.trim(),
        otpCode.trim(),
        newPassword,
        confirmPassword
      );
      if (response.status === 'success') {
        Alert.alert('Password Updated', response.message ?? 'Your password has been reset.', [
          { text: 'Login', onPress: () => router.replace('/(auth)/login') },
        ]);
        setOtpCode('');
        setNewPassword('');
        setConfirmPassword('');
      } else {
        Alert.alert('Reset Failed', response.message || 'Unable to reset password.');
      }
    } catch (error) {
      Alert.alert('Reset Failed', error.message || 'Unable to reset password.');
    } finally {
      setLoading(false);
    }
  };

  const gradientWrapStyle = {
    borderRadius: 28,
    padding: 1.5,
    width: '100%',
    maxWidth: isWeb ? AUTH_CARD_MAX_WIDTH : 380,
    ...(isWeb && { alignSelf: 'center' }),
  };

  const card = (
    <LinearGradient
      colors={['#8b5cf6', '#22d3ee', '#3b82f6']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={gradientWrapStyle}
    >
      <View
        className="rounded-[26px] bg-white/95 px-6 pt-10 pb-6"
        style={{
          elevation: 6,
          shadowColor: '#000',
          shadowOpacity: 0.08,
          shadowRadius: 16,
          shadowOffset: { width: 0, height: 8 },
        }}
      >
        <Text className="text-2xl font-semibold text-gray-900 text-center">
          Enter Reset Code
        </Text>
        <Text className="mt-1 text-xs text-gray-500 text-center">
          Check your email for the 6-digit code and choose a new password.
        </Text>

        <View className="mt-5 space-y-3">
          <TextField
            label="Email"
            placeholder="you@example.com"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
          />
          <TextField
            label="Verification Code"
            placeholder="123456"
            value={otpCode}
            onChangeText={setOtpCode}
            keyboardType="number-pad"
            maxLength={6}
          />
          <TextField
            label="New Password"
            placeholder="Enter new password"
            value={newPassword}
            onChangeText={setNewPassword}
            secureTextEntry
            autoComplete="password-new"
          />
          <TextField
            label="Confirm New Password"
            placeholder="Re-enter new password"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            secureTextEntry
            autoComplete="password-new"
          />
        </View>

        <View className="w-full mt-4">
          <Button
            title={loading ? 'Updating...' : 'Reset Password'}
            variant="gradient"
            onPress={handleReset}
            disabled={loading}
            className="rounded-full py-3"
            gradientColors={['#8b5cf6', '#3b82f6']}
          />
        </View>

        <View className="flex-row justify-center mt-5">
          <Text className="text-gray-600 text-sm">Back to </Text>
          <TouchableOpacity onPress={() => router.replace('/(auth)/login')}>
            <Text className="text-blue-600 font-semibold text-sm">login</Text>
          </TouchableOpacity>
        </View>
      </View>
    </LinearGradient>
  );

  const mobileWrap = (
    <View className="flex-1 items-center justify-center px-5">{card}</View>
  );

  return (
    <SafeAreaView className="flex-1 bg-white">
      <View className="absolute inset-0">
        <LinearGradient
          colors={['#EEF2FF', '#3bbaff']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{ flex: 1 }}
        />
        <LinearGradient
          colors={['#a78bfa55', '#60a5fa33']}
          style={{
            position: 'absolute',
            width: 240,
            height: 240,
            borderRadius: 9999,
            top: -40,
            right: -40,
          }}
        />
        <LinearGradient
          colors={['#3bbaff', '#ef444433']}
          style={{
            position: 'absolute',
            width: 260,
            height: 260,
            borderRadius: 9999,
            bottom: -60,
            left: -60,
          }}
        />
      </View>

      <KeyboardAvoidingView
        behavior={Platform.select({ ios: 'padding', web: undefined, default: undefined })}
        style={{ flex: 1 }}
        keyboardVerticalOffset={Platform.select({ ios: 8, android: 0, web: 0 })}
      >
        {isWeb ? (
          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={{
              flexGrow: 1,
              justifyContent: 'center',
              alignItems: 'center',
              paddingHorizontal: AUTH_WEB_PADDING,
              paddingVertical: 24,
              paddingBottom: 48,
            }}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={{ width: '100%', maxWidth: AUTH_CARD_MAX_WIDTH, alignSelf: 'center' }}>
              {card}
            </View>
          </ScrollView>
        ) : (
          mobileWrap
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
