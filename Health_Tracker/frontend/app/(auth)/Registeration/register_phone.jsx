import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Pressable,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Keyboard,
  ScrollView,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import Button from '../../components/Button';
import TextField from '../../components/Textfildes';
import { useRegistration } from '../../contexts/RegistrationContext';
import {
  isWeb,
  AUTH_CARD_MAX_WIDTH,
  AUTH_WEB_PADDING,
} from '../../constants/authLayout';

export default function RegisterPhone() {
  const { registrationData, updateRegistrationData } = useRegistration();
  const [phoneNumber, setPhoneNumber] = useState(registrationData.phoneNumber || '');
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);
  const insets = useSafeAreaInsets();
  const HEADER_H = 56;

  useEffect(() => {
    updateRegistrationData('phoneNumber', phoneNumber);
  }, [phoneNumber]);

  useEffect(() => {
    const keyboardDidShowListener = Keyboard.addListener('keyboardDidShow', () => {
      setIsKeyboardVisible(true);
    });
    const keyboardDidHideListener = Keyboard.addListener('keyboardDidHide', () => {
      setIsKeyboardVisible(false);
    });

    return () => {
      keyboardDidHideListener?.remove();
      keyboardDidShowListener?.remove();
    };
  }, []);

  const handleContinue = () => {
    if (!phoneNumber.trim()) {
      return Alert.alert('Required', 'Please enter your phone number');
    }
    
    const phoneRegex = /^[\+]?[0-9\s\-\(\)]{10,}$/;
    if (!phoneRegex.test(phoneNumber.trim())) {
      return Alert.alert('Invalid Phone', 'Please enter a valid phone number');
    }
    
             router.push('./register_age');
  };

  const webWrap = { width: '100%', maxWidth: AUTH_CARD_MAX_WIDTH, alignSelf: 'center' };

  const content = (
    <>
      <View className="px-6 pt-2 pb-4 flex-row items-center z-10">
        <Pressable
          onPress={() => router.back()}
          className="mr-4 w-10 h-10 items-center justify-center rounded-full bg-white/80"
          style={{ shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 3 }}
        >
          <MaterialIcons name="arrow-back" size={20} color="#374151" />
        </Pressable>
        <View className="flex-1">
                   <Text className="text-lg font-bold text-gray-800">Phone Number</Text>
                   <Text className="text-xs text-gray-500">Step 1 of 6</Text>
        </View>
      </View>

      {/* Progress Bar */}
      <View className="px-6 pb-2 z-10">
        <View className="flex-row items-center justify-between max-w-sm mx-auto">
          <View className="flex-1 h-1.5 rounded-full bg-blue-500" />
          <View className="flex-1 h-1.5 rounded-full bg-gray-300 mx-1" />
          <View className="flex-1 h-1.5 rounded-full bg-gray-300 mx-1" />
          <View className="flex-1 h-1.5 rounded-full bg-gray-300 mx-1" />
          <View className="flex-1 h-1.5 rounded-full bg-gray-300 mx-1" />
          <View className="flex-1 h-1.5 rounded-full bg-gray-300" />
        </View>
      </View>

      {/* Form Area */}
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.select({ ios: 'padding', web: undefined, default: undefined })}
        keyboardVerticalOffset={Platform.OS === 'web' ? 0 : insets.top + HEADER_H + 32}
      >
        <View className="flex-1 justify-center px-6">
          <View
            className="bg-white rounded-3xl p-8"
            style={{
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.1,
              shadowRadius: 12,
              elevation: 5,
              minHeight: isWeb ? undefined : 400,
            }}
          >
            <View className="flex-row items-center justify-between mb-6">
              <View className="w-16 h-16 rounded-full items-center justify-center" style={{ backgroundColor: '#EEF2FF' }}>
                <MaterialIcons name="phone" size={32} color="#6366f1" />
              </View>
              <Button
                title="Continue"
                variant="gradient"
                className="rounded-full px-6 py-2"
                gradientColors={phoneNumber.trim() ? ['#6366f1', '#22d3ee'] : ['#e5e7eb', '#d1d5db']}
                onPress={handleContinue}
                disabled={!phoneNumber.trim()}
              />
            </View>

            <View className="mb-8">
              <Text className="text-2xl font-bold text-gray-800 text-center mb-2">What's your phone number?</Text>
              <Text className="text-sm text-gray-500 text-center">We'll use this to contact you if needed</Text>
            </View>

            <View className="space-y-4">
              <TextField
                label="Phone Number"
                placeholder="Enter your phone number"
                value={phoneNumber}
                onChangeText={setPhoneNumber}
                keyboardType="phone-pad"
                autoFocus
              />
              <Text className="text-xs text-gray-400 text-center mt-2">
                Format: +1234567890 or 1234567890
              </Text>
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </>
  );

  return (
    <SafeAreaView className="flex-1 bg-white">
      <View className="absolute inset-0">
        <LinearGradient colors={['#EEF2FF', '#3bbaff']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1 }} />
        <LinearGradient colors={['#a78bfa55', '#60a5fa33']} style={{ position: 'absolute', width: 240, height: 240, borderRadius: 9999, top: -40, right: -40 }} />
        <LinearGradient colors={['#3bbaff', '#ef444433']} style={{ position: 'absolute', width: 260, height: 260, borderRadius: 9999, bottom: -60, left: -60 }} />
      </View>
      {isWeb ? (
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{
            flexGrow: 1,
            alignItems: 'center',
            paddingHorizontal: AUTH_WEB_PADDING,
            paddingVertical: 24,
            paddingBottom: 48,
          }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={webWrap}>{content}</View>
        </ScrollView>
      ) : (
        content
      )}
    </SafeAreaView>
  );
}
