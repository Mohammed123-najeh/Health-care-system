import React, { useEffect, useState } from 'react';
import { View, Text, ActivityIndicator, Alert } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import googleAuthService from '../services/googleAuth';
import apiService from '../services/api';
import storage from '../utils/storage';

export default function AuthCallback() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    handleOAuthCallback();
  }, []);

  const handleOAuthCallback = async () => {
    try {
      console.log('🔄 Handling OAuth callback...');
      console.log('📋 URL params:', params);

      // Convert params to URLSearchParams-like object
      const urlParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value) {
          urlParams.set(key, value);
        }
      });

      // Handle the callback
      const result = await googleAuthService.handleCallback(urlParams);

      if (result.success) {
        console.log('✅ OAuth callback successful:', result.user);

        // Send to backend
        const response = await apiService.post('/google-auth', {
          googleId: result.user.googleId,
          email: result.user.email,
          firstName: result.user.firstName,
          lastName: result.user.lastName,
          profilePicture: result.user.profilePicture,
        });

        console.log('✅ Backend response:', response);

        if (response.status === 'success') {
          // Save token and user data
          await storage.saveToken(response.data.token);
          await storage.saveUser(response.data.user);
          
          console.log('✅ Google login complete!');
          
          // Redirect to home page
          router.replace('/(tabs)/home');
        } else {
          throw new Error(response.message || 'Backend authentication failed');
        }
      } else {
        throw new Error(result.error || 'OAuth callback failed');
      }
    } catch (error) {
      console.error('❌ OAuth callback error:', error);
      setError(error.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f8f9fa' }}>
        <ActivityIndicator size="large" color="#4285f4" />
        <Text style={{ marginTop: 16, fontSize: 16, color: '#5f6368' }}>
          Completing Google sign-in...
        </Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f8f9fa', padding: 20 }}>
        <Text style={{ fontSize: 18, color: '#ea4335', marginBottom: 16, textAlign: 'center' }}>
          Authentication Failed
        </Text>
        <Text style={{ fontSize: 14, color: '#5f6368', marginBottom: 24, textAlign: 'center' }}>
          {error}
        </Text>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Text
            style={{ 
              color: '#4285f4', 
              fontSize: 16, 
              textDecorationLine: 'underline',
              padding: 12
            }}
            onPress={() => router.replace('/welcome_page')}
          >
            Try Again
          </Text>
          <Text
            style={{ 
              color: '#5f6368', 
              fontSize: 16,
              padding: 12
            }}
            onPress={() => router.replace('/welcome_page')}
          >
            Go Back
          </Text>
        </View>
      </View>
    );
  }

  return null;
}
