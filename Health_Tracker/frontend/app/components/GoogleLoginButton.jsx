import React, { useState } from 'react';
import { View, Text, Pressable, Alert, ActivityIndicator, Platform } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import googleAuthService from '../services/googleAuth';
import apiService from '../services/api';
import storage from '../utils/storage';
import ManualOAuthCodeEntry from './ManualOAuthCodeEntry';

const GoogleLoginButton = ({ onSuccess, onError, style, textStyle }) => {
  const [loading, setLoading] = useState(false);
  const [showManualEntry, setShowManualEntry] = useState(false);

  const handleGoogleLogin = async () => {
    if (loading) return;
    
    setLoading(true);
    
    try {
      console.log('🔐 Starting Google login...');
      
       // Step 1: Start Google OAuth flow
       const googleResult = await googleAuthService.signInWithGoogle();
       
       // For mobile, if OAuth fails, show manual entry modal
       if (Platform.OS !== 'web' && !googleResult.success && googleResult.error !== 'Redirecting to Google...') {
         console.log('📱 Mobile OAuth failed, showing manual entry modal');
         console.log('📱 Error details:', googleResult.error);
         
         // Check if it's specifically the manual code needed error
         if (googleResult.error === 'MOBILE_MANUAL_CODE_NEEDED') {
           console.log('📱 Showing manual entry modal for code entry');
         }
         
         setShowManualEntry(true);
         return;
       }
      
      // For web, this will redirect to Google, so we won't reach the success callback
      // The callback page will handle the rest of the flow
      if (googleResult.success) {
        console.log('✅ Google OAuth successful:', googleResult.user);

        // Step 2: Send to backend
        const response = await apiService.post('/google-auth', {
          googleId: googleResult.user.googleId,
          email: googleResult.user.email,
          firstName: googleResult.user.firstName,
          lastName: googleResult.user.lastName,
          profilePicture: googleResult.user.profilePicture,
        });

        console.log('✅ Backend response:', response);

        if (response.status === 'success') {
          // Step 3: Save token and user data
          await storage.saveToken(response.data.token);
          await storage.saveUser(response.data.user);
          
          console.log('✅ Google login complete!');
          
          // Step 4: Get route based on user role
          const user = response.data.user;
          const role = user?.role || 'user';
          let route = '/(tabs)/home';
          
          if (role === 'admin') {
            route = '/(admin)/dashboard';
          } else if (role === 'doctor') {
            route = '/(tabs)/home'; // Placeholder - will be doctor dashboard later
          }
          
          // Call success callback and redirect based on role
          if (onSuccess) {
            onSuccess(response.data.user);
          } else {
            router.replace(route);
          }
        } else {
          throw new Error(response.message || 'Backend authentication failed');
        }
      } else {
        // For web: "Redirecting to Google..." message (handled by callback page)
        // For mobile: OAuth was cancelled or failed
        console.log('🔄 OAuth result:', googleResult.error);
        
        // Only show error for mobile (not for web redirect)
        if (googleResult.error !== 'Redirecting to Google...') {
          // Check if we need manual code entry for mobile
          if (googleResult.error === 'MOBILE_MANUAL_CODE_NEEDED') {
            setShowManualEntry(true);
            return;
          }
          throw new Error(googleResult.error || 'OAuth failed');
        }
      }

    } catch (error) {
      console.error('❌ Google login error:', error);
      
      if (onError) {
        onError(error.message || 'Login failed');
      } else {
        Alert.alert('Login Failed', error.message || 'Google authentication failed. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleManualEntrySuccess = (user) => {
    setShowManualEntry(false);
    
    // Get route based on user role
    const role = user?.role || 'user';
    let route = '/(tabs)/home';
    
    if (role === 'admin') {
      route = '/(admin)/dashboard';
    } else if (role === 'doctor') {
      route = '/(tabs)/home'; // Placeholder - will be doctor dashboard later
    }
    
    if (onSuccess) {
      onSuccess(user);
    } else {
      router.replace(route);
    }
  };

  return (
    <>
    <Pressable
      onPress={handleGoogleLogin}
      disabled={loading}
      style={[
        {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#ffffff',
          borderWidth: 1,
          borderColor: '#dadce0',
          borderRadius: 8,
          paddingVertical: 12,
          paddingHorizontal: 16,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 1 },
          shadowOpacity: 0.1,
          shadowRadius: 2,
          elevation: 2,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color="#5f6368" />
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          {/* Google G Logo */}
          <View
            style={{
              width: 18,
              height: 18,
              backgroundColor: '#4285f4',
              borderRadius: 2,
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: 12,
            }}
          >
            <Text
              style={{
                color: 'white',
                fontSize: 12,
                fontWeight: 'bold',
                fontFamily: 'Roboto',
              }}
            >
              G
            </Text>
          </View>
          
          <Text
            style={[
              {
                color: '#3c4043',
                fontSize: 14,
                fontWeight: '500',
                fontFamily: 'Roboto',
              },
              textStyle,
            ]}
          >
            Continue with Google
          </Text>
        </View>
      )}
    </Pressable>

    <ManualOAuthCodeEntry
      visible={showManualEntry}
      onClose={() => setShowManualEntry(false)}
      onSuccess={handleManualEntrySuccess}
    />
    </>
  );
};

export default GoogleLoginButton;
