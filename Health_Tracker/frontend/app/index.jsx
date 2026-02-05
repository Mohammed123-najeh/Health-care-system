import React, { useEffect, useRef } from 'react';
import { View, Text, ActivityIndicator } from 'react-native';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import googleAuthService from './services/googleAuth';
import apiService from './services/api';
import storage from './utils/storage';

export default function IndexPage() {
  const params = useLocalSearchParams();
  const hasOAuthParams = params?.code || params?.error;
  const cancelledRef = useRef(false);

  useEffect(() => {
    if (!hasOAuthParams) return;
    cancelledRef.current = false;
    (async () => {
      try {
        const urlParams = new URLSearchParams();
        Object.entries(params || {}).forEach(([k, v]) => { if (v) urlParams.set(k, v); });
        const result = await googleAuthService.handleCallback(urlParams);
        if (cancelledRef.current) return;
        if (!result.success) throw new Error(result.error || 'OAuth failed');
        const response = await apiService.post('/google-auth', {
          googleId: result.user.googleId,
          email: result.user.email,
          firstName: result.user.firstName,
          lastName: result.user.lastName,
          profilePicture: result.user.profilePicture,
        });
        if (cancelledRef.current) return;
        if (response.status !== 'success') throw new Error(response.message || 'Auth failed');
        await storage.saveToken(response.data.token);
        await storage.saveUser(response.data.user);
        const user = response.data.user;
        const role = user?.role || 'user';
        let route = '/(tabs)/home';
        if (role === 'admin') route = '/(admin)/dashboard';
        else if (role === 'doctor') route = '/(tabs)/doctor-home';
        try { router.replace(route); } catch (_) {}
      } catch (e) {
        if (!cancelledRef.current) {
          try { router.replace('/welcome_page'); } catch (_) {}
        }
      }
    })();
    return () => { cancelledRef.current = true; };
  }, [hasOAuthParams, params]);

  if (!hasOAuthParams) {
    return <Redirect href="/welcome_page" />;
  }

  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f8f9fa' }}>
      <ActivityIndicator size="large" color="#4285f4" />
      <Text style={{ marginTop: 16, fontSize: 16, color: '#5f6368' }}>
        Processing authentication...
      </Text>
    </View>
  );
}
