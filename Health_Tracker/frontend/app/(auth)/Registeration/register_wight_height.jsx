import React, { useState, useEffect } from 'react';
import { View, Text, Pressable, Platform, KeyboardAvoidingView, Alert } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Button from '../../components/Button';
import TextField from '../../components/Textfildes';
import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useRegistration } from '../../contexts/RegistrationContext';

export default function RegisterHealthInfo() {
  const { registrationData, updateRegistrationData } = useRegistration();
  const [height, setHeight] = useState(registrationData.height);
  const [weight, setWeight] = useState(registrationData.weight);
  const [bloodType, setBloodType] = useState(registrationData.bloodType || '');
  const [heightError, setHeightError] = useState('');
  const [weightError, setWeightError] = useState('');
  const [bloodTypeError, setBloodTypeError] = useState('');
  const insets = useSafeAreaInsets();
  const HEADER_H = 56;

  // Update global state when local state changes
  useEffect(() => {
    updateRegistrationData('height', height);
  }, [height, updateRegistrationData]);

  useEffect(() => {
    updateRegistrationData('weight', weight);
  }, [weight, updateRegistrationData]);

  useEffect(() => {
    updateRegistrationData('bloodType', bloodType);
  }, [bloodType, updateRegistrationData]);

  const handleContinue = () => {
    // Clear previous errors
    setHeightError('');
    setWeightError('');
    setBloodTypeError('');

    let hasErrors = false;

    // Basic validation
    if (!height.trim()) {
      setHeightError('Height is required');
      hasErrors = true;
    } else {
      const heightNum = parseFloat(height);
      if (isNaN(heightNum)) {
        setHeightError('Please enter a valid number');
        hasErrors = true;
      } else if (heightNum < 50 || heightNum > 280) {
        setHeightError('Height must be between 50-280 cm');
        hasErrors = true;
      }
    }

    if (!weight.trim()) {
      setWeightError('Weight is required');
      hasErrors = true;
    } else {
      const weightNum = parseFloat(weight);
      if (isNaN(weightNum)) {
        setWeightError('Please enter a valid number');
        hasErrors = true;
      } else if (weightNum < 20 || weightNum > 300) {
        setWeightError('Weight must be between 20-300 kg');
        hasErrors = true;
      }
    }

    if (!bloodType) {
      setBloodTypeError('Please select your blood type');
      hasErrors = true;
    }

    if (hasErrors) {
      return;
    }
    
    // Navigate to next registration stage
    router.push('./register_allergies');
    console.log('Height:', height, 'Weight:', weight);
  };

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
          <Text className="text-lg font-bold text-gray-800">Height & Weight</Text>
          <Text className="text-xs text-gray-500">Step 4 of 6</Text>
        </View>
      </View>

      {/* progress */}
      <View className="px-6 pb-2 z-10">
        <View className="flex-row items-center justify-between max-w-sm mx-auto">
          <View className="flex-1 h-1.5 rounded-full bg-green-500" />
          <View className="flex-1 h-1.5 rounded-full bg-green-500 mx-2" />
          <View className="flex-1 h-1.5 rounded-full bg-green-500" />
          <View className="flex-1 h-1.5 rounded-full bg-green-500 ml-2" />
          <View className="flex-1 h-1.5 rounded-full bg-blue-500 ml-2" />
          <View className="flex-1 h-1.5 rounded-full bg-gray-300 ml-2" />
        </View>
      </View>

      {/* keyboard-aware area */}
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={insets.top + HEADER_H}
      >
        <View className="flex-1 justify-center px-6">
          <View
            className="bg-white rounded-3xl p-8"
            style={{ shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 12, elevation: 5 }}
          >
            <View className="flex-row items-center justify-between mb-6">
              <View className="w-16 h-16 rounded-full items-center justify-center" style={{ backgroundColor: '#EEF2FF' }}>
                <MaterialIcons name="monitor-weight" size={32} color="#6366f1" />
              </View>
               <Button
                 title="Continue"
                 variant="gradient"
                 className="rounded-full px-6 py-2"
                 gradientColors={(height.trim() && weight.trim() && bloodType) ? ['#6366f1', '#22d3ee'] : ['#e5e7eb', '#d1d5db']}
                 onPress={handleContinue}
                 disabled={!height.trim() || !weight.trim() || !bloodType}
               />
            </View>

            <View className="mb-8">
              <Text className="text-2xl font-bold text-gray-800 text-center mb-2">Complete Your Profile</Text>
              <Text className="text-sm text-gray-500 text-center mb-3">What's your height and weight?</Text>
              <View className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                <Text className="text-xs text-blue-700 text-center">
                  💡 <Text className="font-medium">Optional but recommended:</Text> This helps us calculate BMI and provide personalized health recommendations.
                </Text>
              </View>
            </View>

            <View className="mb-8 space-y-6">
              <View>
                <TextField
                  label="Height (cm)"
                  placeholder="Enter your height in cm"
                  value={height}
                  onChangeText={setHeight}
                  keyboardType="numeric"
                  autoCapitalize="none"
                  style={{
                    borderColor: heightError ? '#ef4444' : '#d1d5db',
                    borderWidth: 1,
                  }}
                />
                {heightError && (
                  <Text className="text-red-500 text-xs px-2 -mt-3">{heightError}</Text>
                )}
              </View>
              
              <View>
                <TextField
                  label="Weight (kg)"
                  placeholder="Enter your weight in kg"
                  value={weight}
                  onChangeText={setWeight}
                  keyboardType="numeric"
                  autoCapitalize="none"
                  style={{
                    borderColor: weightError ? '#ef4444' : '#d1d5db',
                    borderWidth: 1,
                  }}
                />
                {weightError && (
                  <Text className="text-red-500 text-xs px-2 -mt-3">{weightError}</Text>
                )}
              </View>

              <View>
                <Text className="text-sm font-semibold text-gray-700 mb-3">Blood Type</Text>
                <View className="flex-row flex-wrap">
                  {['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'].map((type) => {
                    const active = bloodType === type;
                    return (
                      <Pressable
                        key={type}
                        onPress={() => setBloodType(type)}
                        className={`px-4 py-2 mr-2 mb-2 rounded-full border ${
                          active ? 'bg-red-100 border-red-400' : 'bg-white border-gray-300'
                        }`}
                      >
                        <Text className={`font-semibold ${active ? 'text-red-600' : 'text-gray-700'}`}>{type}</Text>
                      </Pressable>
                    );
                  })}
                </View>
                {bloodTypeError ? (
                  <Text className="text-red-500 text-xs px-2 mt-1">{bloodTypeError}</Text>
                ) : (
                  <Text className="text-xs text-gray-500 px-2 mt-1">
                    Select the blood type that appears on your medical records.
                  </Text>
                )}
              </View>
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}