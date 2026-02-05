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
import { router } from 'expo-router';
import TextField from '../components/Textfildes';
import Button from '../components/Button';
import authService from '../services/authService';
import {
  isWeb,
  AUTH_CARD_MAX_WIDTH,
  AUTH_WEB_PADDING,
} from '../constants/authLayout';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!email) {
      Alert.alert('Missing Email', 'Please enter the email associated with your account.');
      return;
    }
    setLoading(true);
    try {
      const response = await authService.requestPasswordReset(email.trim());
      if (response.status === 'success') {
        Alert.alert('Email Sent', response.message ?? 'Check your inbox for the reset code.', [
          {
            text: 'Continue',
            onPress: () => {
              router.push({ pathname: '/(auth)/reset-password', params: { email: email.trim() } });
            },
          },
        ]);
      } else {
        Alert.alert('Request Failed', response.message || 'We could not send the reset email.');
      }
    } catch (error) {
      Alert.alert('Request Failed', error.message || 'We could not send the reset email.');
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
      colors={['#34d399', '#22d3ee', '#3b82f6']}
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
          Reset Password
        </Text>
        <Text className="mt-1 text-xs text-gray-500 text-center">
          Enter your registered email and we will send you a verification code.
        </Text>

        <View className="mt-5">
          <TextField
            label="Email"
            placeholder="you@example.com"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
          />
        </View>

        <View className="w-full mt-4">
          <Button
            title={loading ? 'Sending...' : 'Send Reset Code'}
            variant="gradient"
            onPress={handleSubmit}
            disabled={loading}
            className="rounded-full py-3"
            gradientColors={['#34d399', '#3b82f6']}
          />
        </View>

        <View className="flex-row justify-center mt-5">
          <Text className="text-gray-600 text-sm">Remembered your password? </Text>
          <TouchableOpacity onPress={() => router.replace('/(auth)/login')}>
            <Text className="text-blue-600 font-semibold text-sm">Go back to login</Text>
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
