import React, { useState } from 'react';
import { View, Text, TextInput, Pressable, Alert, Modal } from 'react-native';
import { router } from 'expo-router';
import googleAuthService from '../services/googleAuth';
import apiService from '../services/api';
import storage from '../utils/storage';
import authService from '../services/authService';

const ManualOAuthCodeEntry = ({ visible, onClose, onSuccess }) => {
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmitCode = async () => {
    if (!code.trim()) {
      Alert.alert('Error', 'Please enter the authorization code');
      return;
    }

    setLoading(true);
    
    try {
      console.log('🔄 Processing manual authorization code...');
      
      // Exchange code for tokens
      const tokenData = await googleAuthService.exchangeCodeForToken(code.trim());
      console.log('✅ Tokens received:', tokenData);

      // Get user info
      const userInfo = await googleAuthService.getUserInfo(tokenData.access_token);
      console.log('✅ User info received:', userInfo);

      // Send to backend
      const response = await apiService.post('/google-auth', {
        googleId: userInfo.id,
        email: userInfo.email,
        firstName: userInfo.given_name,
        lastName: userInfo.family_name,
        profilePicture: userInfo.picture,
      });

      console.log('✅ Backend response:', response);

      if (response.status === 'success') {
        // Save token and user data
        await storage.saveToken(response.data.token);
        await storage.saveUser(response.data.user);
        
        console.log('✅ Manual Google login complete!');
        
        // Close modal and redirect based on role
        onClose();
        if (onSuccess) {
          onSuccess(response.data.user);
        } else {
          const user = response.data.user;
          const route = authService.getRoleBasedRoute(user);
          router.replace(route);
        }
      } else {
        throw new Error(response.message || 'Backend authentication failed');
      }
    } catch (error) {
      console.error('❌ Manual OAuth error:', error);
      Alert.alert('Login Failed', error.message || 'Failed to process authorization code. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={{
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
      }}>
        <View style={{
          backgroundColor: 'white',
          borderRadius: 12,
          padding: 24,
          width: '100%',
          maxWidth: 400,
        }}>
          <Text style={{
            fontSize: 18,
            fontWeight: 'bold',
            marginBottom: 8,
            textAlign: 'center',
          }}>
            Enter Authorization Code
          </Text>
          
          <Text style={{
            fontSize: 14,
            color: '#666',
            marginBottom: 16,
            textAlign: 'center',
            lineHeight: 20,
          }}>
            Copy the authorization code from the browser URL and paste it here:
          </Text>

          <TextInput
            style={{
              borderWidth: 1,
              borderColor: '#ddd',
              borderRadius: 8,
              padding: 12,
              fontSize: 14,
              marginBottom: 16,
              backgroundColor: '#f9f9f9',
            }}
            placeholder="Paste authorization code here..."
            value={code}
            onChangeText={setCode}
            multiline={true}
            numberOfLines={3}
            autoCapitalize="none"
            autoCorrect={false}
          />

          <View style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
          }}>
            <Pressable
              onPress={onClose}
              style={{
                flex: 1,
                padding: 12,
                marginRight: 8,
                borderRadius: 8,
                backgroundColor: '#f0f0f0',
                alignItems: 'center',
              }}
            >
              <Text style={{
                color: '#666',
                fontWeight: '500',
              }}>
                Cancel
              </Text>
            </Pressable>

            <Pressable
              onPress={handleSubmitCode}
              disabled={loading || !code.trim()}
              style={{
                flex: 1,
                padding: 12,
                marginLeft: 8,
                borderRadius: 8,
                backgroundColor: loading || !code.trim() ? '#ccc' : '#4285f4',
                alignItems: 'center',
              }}
            >
              <Text style={{
                color: 'white',
                fontWeight: '500',
              }}>
                {loading ? 'Processing...' : 'Continue'}
              </Text>
            </Pressable>
          </View>

          <Text style={{
            fontSize: 12,
            color: '#999',
            marginTop: 12,
            textAlign: 'center',
            lineHeight: 16,
          }}>
            The authorization code should start with "4/" and be quite long
          </Text>
        </View>
      </View>
    </Modal>
  );
};

export default ManualOAuthCodeEntry;
