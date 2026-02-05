import React from 'react';
import { View, Text, Image, Pressable, Platform, ScrollView } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRegistration } from '../contexts/RegistrationContext';
import Button from '../components/Button';
import {
  isWeb,
  AUTH_PAGE_MAX_WIDTH,
  AUTH_WEB_PADDING,
  WEB_HEADER_HEIGHT,
} from '../constants/authLayout';

const ROLE_STORAGE_KEY = '@selected_role';

export default function RoleSelection() {
  const { updateRegistrationData } = useRegistration();
  const insets = useSafeAreaInsets();

  const handleRoleSelection = async (role) => {
    try {
      await AsyncStorage.setItem(ROLE_STORAGE_KEY, role);
      updateRegistrationData('role', role);
      if (role === 'doctor') {
        router.push('/(auth)/Registeration/doctor/doctor_register_name');
      } else {
        router.push('/(auth)/Registeration/register_name');
      }
    } catch (error) {
      console.error('❌ Error storing role:', error);
    }
  };

  const handleLogin = () => {
    router.push('/(auth)/login');
  };

  const headerHeight = isWeb ? WEB_HEADER_HEIGHT : 220 + (insets.top || 0);
  const cardShadow = {
    elevation: 3,
    shadowColor: '#000',
    shadowOpacity: 0.07,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
  };

  const widthConstraint = isWeb
    ? { width: '100%', maxWidth: AUTH_PAGE_MAX_WIDTH, alignSelf: 'center' }
    : null;

  const content = (
    <>
      <View style={widthConstraint}>
        <View className="overflow-hidden rounded-b-[32px]">
          <LinearGradient
            colors={['#0072bb', '#3bbaff']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{ height: headerHeight, paddingTop: isWeb ? 0 : insets.top || 0 }}
          >
            <View className="flex-1 items-center justify-center">
              <Image
                source={require('../../assets/images/cropped_circle_image.png')}
                style={{ width: 80, height: 80, borderRadius: 28 }}
                resizeMode="cover"
              />
              <Text className="text-white mt-2 text-xl font-semibold">Health Care</Text>
            </View>
          </LinearGradient>
        </View>
      </View>

      <View
        className="flex-1 px-5"
        style={[
          { marginTop: -28 },
          isWeb && {
            width: '100%',
            maxWidth: AUTH_PAGE_MAX_WIDTH,
            alignSelf: 'center',
            paddingHorizontal: AUTH_WEB_PADDING,
            paddingBottom: 32,
            flex: 0,
          },
        ]}
      >
        <View
          className="rounded-[30px] bg-white px-6 pt-8 pb-20 items-center"
          style={cardShadow}
        >
          <Text className="text-2xl font-bold text-gray-800 text-center mb-2">
            Choose Your Role
          </Text>
          <Text className="text-gray-500 text-center mb-8">
            Select how you want to use the app
          </Text>

          <Pressable onPress={() => handleRoleSelection('user')} className="w-full mb-4">
            <View
              className="rounded-2xl p-6 border-2 border-blue-200 bg-blue-50"
              style={{
                elevation: 2,
                shadowColor: '#000',
                shadowOpacity: 0.1,
                shadowRadius: 8,
                shadowOffset: { width: 0, height: 4 },
              }}
            >
              <View className="flex-row items-center mb-3">
                <View className="w-12 h-12 rounded-full bg-blue-500 items-center justify-center mr-4">
                  <MaterialIcons name="person" size={28} color="white" />
                </View>
                <View className="flex-1">
                  <Text className="text-xl font-bold text-gray-800">Patient</Text>
                  <Text className="text-sm text-gray-600">
                    Track your health and medications
                  </Text>
                </View>
                <MaterialIcons name="arrow-forward" size={24} color="#3b82f6" />
              </View>
            </View>
          </Pressable>

          <Pressable onPress={() => handleRoleSelection('doctor')} className="w-full mb-6">
            <View
              className="rounded-2xl p-6 border-2 border-green-200 bg-green-50"
              style={{
                elevation: 2,
                shadowColor: '#000',
                shadowOpacity: 0.1,
                shadowRadius: 8,
                shadowOffset: { width: 0, height: 4 },
              }}
            >
              <View className="flex-row items-center mb-3">
                <View className="w-12 h-12 rounded-full bg-green-500 items-center justify-center mr-4">
                  <MaterialIcons name="medical-services" size={28} color="white" />
                </View>
                <View className="flex-1">
                  <Text className="text-xl font-bold text-gray-800">Doctor</Text>
                  <Text className="text-sm text-gray-600">
                    Manage patients and provide care
                  </Text>
                </View>
                <MaterialIcons name="arrow-forward" size={24} color="#10b981" />
              </View>
            </View>
          </Pressable>

          <View className="w-full items-center my-4">
            <View className="w-full flex-row items-center">
              <View className="flex-1 h-px bg-gray-300" />
              <Text className="mx-3 text-gray-400">or</Text>
              <View className="flex-1 h-px bg-gray-300" />
            </View>
          </View>

          <View className="w-full mt-4">
            <Button
              title="Already have an account? Login"
              variant="outline"
              className="rounded-full border border-gray-400"
              textClassName="text-gray"
              onPress={handleLogin}
            />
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
