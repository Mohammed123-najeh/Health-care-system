import React from 'react';
import {
  View,
  Text,
  Platform,
  KeyboardAvoidingView,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Button from '../../components/Button';
import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useRegistration } from '../../contexts/RegistrationContext';
import authService from '../../services/authService';
import storage from '../../utils/storage';
import {
  isWeb,
  AUTH_CARD_MAX_WIDTH,
  AUTH_WEB_PADDING,
} from '../../constants/authLayout';

export default function ProfileCompletionChoice() {
  const { registrationData } = useRegistration();

  const handleBuildProfile = () => {
    router.push('./register_phone');
  };

  const handleSkipForLater = async () => {
    try {
      const user = await storage.getUser();
      const route = authService.getRoleBasedRoute(user);
      router.push(route);
    } catch {
      router.push('/(tabs)/home');
    }
  };

  const card = (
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
      <View className="items-center mb-4">
        <View
          className="w-16 h-16 rounded-full items-center justify-center mb-3"
          style={{ backgroundColor: '#EEF2FF' }}
        >
          <MaterialIcons name="check-circle" size={36} color="#10b981" />
        </View>
      </View>

      <View className="items-center mb-4">
        <Text className="text-2xl font-bold text-gray-800 text-center mb-2">
          Welcome, {registrationData.firstName}! 🎉
        </Text>
        <Text className="text-base text-gray-600 text-center mb-3">
          Your email has been verified successfully!
        </Text>
        <Text className="text-sm text-gray-500 text-center leading-5">
          Now you can start using the app, or complete your profile for a more personalized
          experience.
        </Text>
      </View>

      <View className="bg-blue-50 border border-blue-200 rounded-xl p-3 mb-4">
        <Text className="text-sm font-medium text-blue-800 mb-2">
          ✨ Benefits of completing your profile:
        </Text>
        <View className="space-y-1">
          <Text className="text-xs text-blue-700">• Personalized health recommendations</Text>
          <Text className="text-xs text-blue-700">• BMI tracking and health insights</Text>
          <Text className="text-xs text-blue-700">• Allergy and medical history tracking</Text>
          <Text className="text-xs text-blue-700">• Better appointment scheduling</Text>
        </View>
      </View>

      <View className="space-y-2 mt-8">
        <Button
          title="Let's Build Your Profile"
          variant="gradient"
          className="rounded-full m-2 py-3"
          gradientColors={['#6366f1', '#22d3ee']}
          onPress={handleBuildProfile}
        />
        <Button
          title="Skip for Later"
          variant="outline"
          className="rounded-full py-3 m-2 border-gray-300"
          textClassName="text-gray-600"
          onPress={handleSkipForLater}
        />
      </View>
    </View>
  );

  const scrollContent = (
    <ScrollView
      contentContainerStyle={{
        paddingHorizontal: isWeb ? AUTH_WEB_PADDING : 24,
        paddingTop: 10,
        paddingBottom: 32,
        flexGrow: 1,
        justifyContent: 'center',
        alignItems: 'center',
      }}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <View
        style={
          isWeb
            ? { width: '100%', maxWidth: AUTH_CARD_MAX_WIDTH, alignSelf: 'center' }
            : undefined
        }
      >
        {card}
      </View>
    </ScrollView>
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
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 12 : 0}
      >
        {scrollContent}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
