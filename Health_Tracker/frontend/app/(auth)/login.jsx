import React, { useState } from 'react';
import {
  View,
  Text,
  Pressable,
  TouchableOpacity,
  Platform,
  KeyboardAvoidingView,
  Image,
  Alert,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Button from '../components/Button';
import TextField from '../components/Textfildes';
import { AntDesign } from '@expo/vector-icons';
import { router } from 'expo-router';
import authService from '../services/authService';
import {
  isWeb,
  AUTH_CARD_MAX_WIDTH,
  AUTH_WEB_PADDING,
} from '../constants/authLayout';

import logo from '../../assets/images/cropped_circle_image.png';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('Error', 'Please enter both email and password');
      return;
    }
    setLoading(true);
    try {
      const result = await authService.login(email, password);
      if (result.status === 'success') {
        const user = result.data?.user;
        const route = authService.getRoleBasedRoute(user);
        
        // Navigate immediately - Alert on web can be unreliable
        router.replace(route);
        
        // Optionally show success message on mobile only
        if (!isWeb) {
          setTimeout(() => {
            Alert.alert('Success', 'Login successful!');
          }, 100);
        }
      }
    } catch (error) {
      Alert.alert('Login Failed', error.message || 'Invalid credentials. Please try again.');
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

  const cardInner = (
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
      <View className="absolute -top-7 self-center">
        <LinearGradient
          colors={['#6366f1', '#f59e0b']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{
            width: 64,
            height: 64,
            borderRadius: 9999,
            padding: 4,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Image
            source={logo}
            style={{ width: 56, height: 56, borderRadius: 9999 }}
            resizeMode="cover"
          />
        </LinearGradient>
      </View>

      <Text className="text-2xl font-semibold text-gray-900 text-center">Welcome back</Text>
      <Text className="mt-1 text-xs text-gray-500 text-center">Sign in to continue</Text>

      <View className="mt-5 space-y-4">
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
          label="Password"
          placeholder="••••••••"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoComplete="password"
        />
      </View>

      <View className="flex-row justify-between items-center mt-3">
        <TouchableOpacity
          onPress={() => setRememberMe(!rememberMe)}
          className="flex-row items-center"
        >
          <View
            className={`w-4 h-4 border rounded mr-2 items-center justify-center ${
              rememberMe ? 'bg-blue-600 border-blue-600' : 'border-gray-300'
            }`}
          >
            {rememberMe ? <AntDesign name="check" size={10} color="white" /> : null}
          </View>
          <Text className="text-gray-600 text-xs">Remember me</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => router.push('/(auth)/forgot-password')}>
          <Text className="text-blue-600 font-medium text-xs">Forgot password?</Text>
        </TouchableOpacity>
      </View>

      <View className="w-full mt-5">
        <Button
          title={loading ? 'Logging in...' : 'Login'}
          variant="gradient"
          className="rounded-full py-3"
          gradientColors={['#6366f1', '#22d3ee']}
          onPress={handleLogin}
          disabled={loading}
        />
      </View>

      <View className="w-full mt-5 items-center">
        <View className="w-full flex-row items-center">
          <View className="flex-1 h-px bg-gray-200" />
          <Text className="mx-2 text-gray-400 text-xs">or</Text>
          <View className="flex-1 h-px bg-gray-200" />
        </View>
        <Pressable
          onPress={() => {}}
          className="mt-3 w-full flex-row items-center justify-center border border-gray-300 rounded-full py-2.5 bg-white"
        >
          <AntDesign name="google" size={16} color="#4285F4" />
          <Text className="ml-2 text-gray-700 font-semibold text-sm">Continue with Google</Text>
        </Pressable>
      </View>

      <View className="flex-row justify-center mt-4">
        <Text className="text-gray-600 text-sm">New here? </Text>
        <TouchableOpacity onPress={() => router.push('./welcome_page')}>
          <Text className="text-blue-600 font-semibold text-sm">Create account</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const mobileWrap = (
    <View className="flex-1 items-center justify-center px-5">
      <LinearGradient
        colors={['#8b5cf6', '#22d3ee', '#f59e0b']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={gradientWrapStyle}
      >
        {cardInner}
      </LinearGradient>
    </View>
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
              <LinearGradient
                colors={['#8b5cf6', '#22d3ee', '#f59e0b']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={[gradientWrapStyle, { overflow: 'hidden' }]}
              >
                {cardInner}
              </LinearGradient>
            </View>
          </ScrollView>
        ) : (
          mobileWrap
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
