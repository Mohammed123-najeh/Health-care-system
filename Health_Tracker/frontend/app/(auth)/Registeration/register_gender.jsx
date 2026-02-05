import React, { useState, useEffect } from 'react';
import { View, Text, Pressable, Platform, KeyboardAvoidingView } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Button from '../../components/Button';
import { AntDesign, MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useRegistration } from '../../contexts/RegistrationContext';

export default function RegisterGender() {
  const { registrationData, updateRegistrationData } = useRegistration();
  const [selectedGender, setSelectedGender] = useState(registrationData.gender);
  const insets = useSafeAreaInsets();
  const HEADER_H = 56;

  // Update global state when local state changes
  useEffect(() => {
    updateRegistrationData('gender', selectedGender);
  }, [selectedGender, updateRegistrationData]);

  const handleContinue = () => {
    if (!selectedGender) {
      return;
    }
    
    // Navigate to next registration stage
    router.push('./register_wight_height');
    console.log('Selected Gender:', selectedGender);
  };

  const genderOptions = [
    { value: 'male', label: 'Male', icon: 'male', color: '#3b82f6', bgColor: '#dbeafe' },
    { value: 'female', label: 'Female', icon: 'female', color: '#ec4899', bgColor: '#fce7f3' },
  ];

  return (
    <SafeAreaView className="flex-1 bg-white">
      {/* background */}
      <View className="absolute inset-0">
        <LinearGradient colors={['#EEF2FF', '#3bbaff']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1 }} />
        <LinearGradient colors={['#a78bfa55', '#60a5fa33']} style={{ position: 'absolute', width: 240, height: 240, borderRadius: 9999, top: -40, right: -40 }} />
        <LinearGradient colors={['#3bbaff', '#ef444433']} style={{ position: 'absolute', width: 260, height: 260, borderRadius: 9999, bottom: -60, left: -60 }} />
      </View>

      {/* header */}
      <View className="px-6 pt-2 pb-4 flex-row items-center z-10">
        <Pressable
          onPress={() => router.back()}
          className="mr-4 w-10 h-10 items-center justify-center rounded-full bg-white/80"
          style={{ shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 3 }}
        >
          <MaterialIcons name="arrow-back" size={20} color="#374151" />
        </Pressable>
        <View className="flex-1">
          <Text className="text-lg font-bold text-gray-800">Gender</Text>
          <Text className="text-xs text-gray-500">Step 3 of 6</Text>
        </View>
      </View>

      {/* progress */}
      <View className="px-6 pb-2 z-10">
        <View className="flex-row items-center justify-between max-w-sm mx-auto">
          <View className="flex-1 h-1.5 rounded-full bg-blue-500" />
          <View className="flex-1 h-1.5 rounded-full bg-blue-500 mx-1" />
          <View className="flex-1 h-1.5 rounded-full bg-blue-500 mx-1" />
          <View className="flex-1 h-1.5 rounded-full bg-gray-300 mx-1" />
          <View className="flex-1 h-1.5 rounded-full bg-gray-300 mx-1" />
          <View className="flex-1 h-1.5 rounded-full bg-gray-300" />
        </View>
      </View>

      {/* main content area */}
      <View className="flex-1 justify-center px-6">
        <View
          className="bg-white rounded-3xl p-8"
          style={{ shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 12, elevation: 5 }}
        >
          <View className="flex-row items-center justify-between mb-6">
            <View className="w-16 h-16 rounded-full items-center justify-center" style={{ backgroundColor: '#EEF2FF' }}>
              <MaterialIcons name="wc" size={32} color="#6366f1" />
            </View>
             <Button
               title="Continue"
               variant="gradient"
               className="rounded-full px-6 py-2"
               gradientColors={selectedGender ? ['#6366f1', '#22d3ee'] : ['#e5e7eb', '#d1d5db']}
               onPress={handleContinue}
               disabled={!selectedGender}
             />
          </View>

          <View className="mb-8">
            <Text className="text-2xl font-bold text-gray-800 text-center mb-2">Complete Your Profile</Text>
            <Text className="text-sm text-gray-500 text-center mb-3">What's your gender?</Text>
            <View className="bg-blue-50 border border-blue-200 rounded-lg p-3">
              <Text className="text-xs text-blue-700 text-center">
                💡 <Text className="font-medium">Optional but recommended:</Text> This helps us provide better health recommendations and personalize your experience.
              </Text>
            </View>
          </View>

          <View className="mb-8 space-y-4">
            {genderOptions.map((option) => (
              <Pressable
                key={option.value}
                onPress={() => setSelectedGender(option.value)}
                className={`p-4 rounded-xl border-2 flex-row items-center ${
                  selectedGender === option.value
                    ? `border-${option.color.replace('#', '')}`
                    : 'border-gray-200 bg-white'
                }`}
                style={{
                  backgroundColor: selectedGender === option.value ? option.bgColor : 'white',
                  shadowColor: '#000',
                  shadowOffset: { width: 0, height: 1 },
                  shadowOpacity: 0.05,
                  shadowRadius: 2,
                  elevation: 1,
                }}
              >
                <View
                  className="w-12 h-12 rounded-full items-center justify-center mr-4"
                  style={{
                    backgroundColor: selectedGender === option.value ? option.color : '#f3f4f6'
                  }}
                >
                  <MaterialIcons
                    name={option.icon}
                    size={24}
                    color={selectedGender === option.value ? 'white' : '#6b7280'}
                  />
                </View>
                <Text 
                  className={`text-lg font-medium flex-1 ${
                    selectedGender === option.value ? '' : 'text-gray-700'
                  }`}
                  style={{
                    color: selectedGender === option.value ? option.color : '#374151'
                  }}
                >
                  {option.label}
                </Text>
                {selectedGender === option.value && (
                  <View className="ml-auto">
                    <AntDesign name="checkcircle" size={24} color={option.color} />
                  </View>
                )}
              </Pressable>
            ))}
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}