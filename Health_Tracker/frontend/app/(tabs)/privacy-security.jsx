import React, { useState } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  ScrollView,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import TextField from '../components/Textfildes';
import Button from '../components/Button';
import authService from '../services/authService';

export default function PrivacySecurity() {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChangePassword = async () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      Alert.alert('Missing Information', 'Please fill in all password fields.');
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

    if (currentPassword === newPassword) {
      Alert.alert('No Change Detected', 'New password must be different from the current password.');
      return;
    }

    setLoading(true);
    try {
      const response = await authService.changePassword(
        currentPassword,
        newPassword,
        confirmPassword
      );

      if (response.status === 'success') {
        Alert.alert('Success', response.message ?? 'Password updated successfully.', [
          {
            text: 'OK',
            onPress: () => {
              router.replace('/(tabs)/settings');
            },
          },
        ]);
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      } else {
        Alert.alert('Update Failed', response.message || 'Could not update password.');
      }
    } catch (error) {
      Alert.alert('Update Failed', error.message || 'Could not update password.');
    } finally {
      setLoading(false);
    }
  };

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
          style={{ position: 'absolute', width: 240, height: 240, borderRadius: 9999, top: -40, right: -40 }}
        />
        <LinearGradient
          colors={['#3bbaff', '#ef444433']}
          style={{ position: 'absolute', width: 260, height: 260, borderRadius: 9999, bottom: -60, left: -60 }}
        />
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.select({ ios: 'padding', android: undefined })}
        keyboardVerticalOffset={Platform.select({ ios: 12, android: 0 })}
      >
        <ScrollView
          className="flex-1 px-6"
          contentContainerStyle={{ paddingBottom: 40 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View className="flex-row items-center justify-between pt-6 pb-4">
            <Pressable
              onPress={() => router.replace('/(tabs)/settings')}
              className="w-10 h-10 items-center justify-center rounded-full bg-white/80 mr-4"
              style={{
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.1,
                shadowRadius: 4,
                elevation: 3,
              }}
            >
              <MaterialIcons name="arrow-back" size={20} color="#374151" />
            </Pressable>

            <View className="flex-1">
              <Text className="text-2xl font-bold text-gray-800">Privacy & Security</Text>
              <Text className="text-gray-600">Update your password to keep your account secure</Text>
            </View>
          </View>

          <View
            className="bg-white rounded-3xl p-6"
            style={{
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.1,
              shadowRadius: 12,
              elevation: 5,
            }}
          >
            <View className="flex-row items-center mb-6">
              <View className="w-12 h-12 rounded-full items-center justify-center mr-4" style={{ backgroundColor: '#10b98120' }}>
                <MaterialIcons name="security" size={24} color="#10b981" />
              </View>
              <View className="flex-1">
                <Text className="text-gray-800 font-semibold text-lg">Change Password</Text>
                <Text className="text-gray-500 text-sm">
                  Choose a strong password with at least 8 characters, including a mix of letters and numbers.
                </Text>
              </View>
            </View>

            <TextField
              label="Current Password"
              placeholder="Enter current password"
              value={currentPassword}
              onChangeText={setCurrentPassword}
              secureTextEntry
              autoComplete="password"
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

            <Button
              title={loading ? 'Updating...' : 'Update Password'}
              onPress={handleChangePassword}
              disabled={loading}
              variant="gradient"
              className="mt-4"
              gradientColors={['#10b981', '#3b82f6']}
            />
          </View>

          <View className="mt-6 bg-white/80 rounded-3xl p-4">
            <Text className="text-gray-700 font-semibold mb-2">Security Tips</Text>
            <Text className="text-gray-600 text-sm mb-1">- Avoid using the same password as on other websites.</Text>
            <Text className="text-gray-600 text-sm mb-1">- Combine uppercase, lowercase, numbers, and symbols.</Text>
            <Text className="text-gray-600 text-sm">- Update your password regularly to keep your data safe.</Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

