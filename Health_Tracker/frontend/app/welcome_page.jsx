import React, { useEffect } from 'react';
import { View, Text, Image, Pressable, Alert, Platform, ScrollView } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import Button from './components/Button';
import GoogleLoginButton from './components/GoogleLoginButton';
import TypingText from './components/TypingText';
import { router, useLocalSearchParams } from 'expo-router';
import authService from './services/authService';
import {
  isWeb,
  AUTH_PAGE_MAX_WIDTH,
  AUTH_WEB_PADDING,
  WEB_HEADER_HEIGHT,
} from './constants/authLayout';

export default function WelcomePage() {
  const params = useLocalSearchParams();
  const insets = useSafeAreaInsets();

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    if (params.code || params.error) return;
    const isAuth = await authService.isAuthenticated();
    if (isAuth) {
      const user = await authService.getCurrentUser();
      const route = authService.getRoleBasedRoute(user);
      router.replace(route);
    }
  };

  const handleGoogleLoginSuccess = (user) => {
    const role = user?.role || 'user';
    let route = '/(tabs)/home';
    if (role === 'admin') route = '/(admin)/dashboard';
    else if (role === 'doctor') route = '/(tabs)/doctor-home';
    router.replace(route);
  };

  const handleGoogleLoginError = (error) => {
    Alert.alert('Login Failed', error || 'Google authentication failed. Please try again.');
  };

  const headerHeight = isWeb ? WEB_HEADER_HEIGHT : 220 + (insets.top || 0);
  const cardShadow = {
    elevation: 3,
    shadowColor: '#000',
    shadowOpacity: 0.07,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
  };

  const content = (
    <>
      <View style={[isWeb && { width: '100%', maxWidth: AUTH_PAGE_MAX_WIDTH, alignSelf: 'center' }]}>
        <View className="overflow-hidden rounded-b-[32px]">
          <LinearGradient
            colors={['#0072bb', '#3bbaff']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{ height: headerHeight, paddingTop: isWeb ? 0 : (insets.top || 0) }}
          >
            <View className="flex-1 items-center justify-center">
              <Image
                source={require('../assets/images/cropped_circle_image.png')}
                style={{ width: 80, height: 80, borderRadius: 28 }}
                resizeMode="cover"
              />
              <Text className="text-white mt-2 text-xl font-semibold">Health Care</Text>
            </View>
          </LinearGradient>
        </View>
      </View>

      <View
        className="px-5 flex-1"
        style={[
          { marginTop: -28 },
          isWeb && {
            width: '100%',
            maxWidth: AUTH_PAGE_MAX_WIDTH,
            alignSelf: 'center',
            paddingBottom: 32,
            flex: 0,
          },
        ]}
      >
        <View
          className="rounded-[30px] bg-white px-6 pt-8 pb-20 items-center"
          style={cardShadow}
        >
          <TypingText text="We care about your health.." speed={55} className="mt-2 text-gray-500" />

          <View className="w-full mt-8">
            <Button
              title="Create Account"
              variant="gradient"
              className="rounded-full"
              gradientColors={['#3d78ff', '#3bbaff']}
              onPress={() => router.push('/(auth)/role-selection')}
            />
          </View>
          <View className="w-full mt-4">
            <Button
              title="Login"
              variant="outline"
              className="rounded-full border border-gray-400"
              textClassName="text-gray"
              onPress={() => router.push('/(auth)/login')}
            />
          </View>

          <View className="w-full mt-8 items-center">
            <View className="w-full flex-row items-center">
              <View className="flex-1 h-px bg-gray-300" />
              <Text className="mx-3 text-gray-400">or</Text>
              <View className="flex-1 h-px bg-gray-300" />
            </View>
            <View className="mt-6 w-full">
              <GoogleLoginButton
                onSuccess={handleGoogleLoginSuccess}
                onError={handleGoogleLoginError}
                style={{ borderRadius: 12, paddingVertical: 16 }}
              />
            </View>
          </View>
        </View>
      </View>
    </>
  );

  return (
    <SafeAreaView className="flex-1 bg-white" edges={['left', 'right', 'bottom']}>
      <StatusBar style="light" />
      {isWeb ? (
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{
            flexGrow: 1,
            alignItems: 'center',
            paddingHorizontal: AUTH_WEB_PADDING,
            paddingBottom: 48,
          }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {content}
        </ScrollView>
      ) : (
        <View className="flex-1">{content}</View>
      )}
    </SafeAreaView>
  );
}
