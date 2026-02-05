import React, { useState, useEffect } from 'react';
import { View, Text, Pressable, Platform, KeyboardAvoidingView, Image, Alert, Modal, ScrollView, Keyboard } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Button from '../../components/Button';
import TextField from '../../components/Textfildes';
import { AntDesign, MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import TypingText from '../../components/TypingText';
import { useRegistration } from '../../contexts/RegistrationContext';

import logo from '../../../assets/images/cropped_circle_image.png';

export default function RegisterAge() {
  const { registrationData, updateRegistrationData } = useRegistration();
  const [dateOfBirth, setDateOfBirth] = useState(registrationData.dateOfBirth);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear() - 25);
  const [selectedMonth, setSelectedMonth] = useState(1);
  const [selectedDay, setSelectedDay] = useState(1);
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);
  const insets = useSafeAreaInsets();
  const HEADER_H = 56;

  // Update global state when local state changes
  useEffect(() => {
    updateRegistrationData('dateOfBirth', dateOfBirth);
  }, [dateOfBirth, updateRegistrationData]);


  // Initialize date picker values from saved date
  useEffect(() => {
    if (registrationData.dateOfBirth) {
      const date = new Date(registrationData.dateOfBirth);
      setSelectedYear(date.getFullYear());
      setSelectedMonth(date.getMonth() + 1);
      setSelectedDay(date.getDate());
    }
  }, [registrationData.dateOfBirth]);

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

  const showDatePickerModal = () => {
    setShowDatePicker(true);
  };

  const confirmDate = () => {
    const date = new Date(selectedYear, selectedMonth - 1, selectedDay);
    setDateOfBirth(date.toISOString().split('T')[0]);
    setShowDatePicker(false);
  };

  const cancelDatePicker = () => {
    setShowDatePicker(false);
  };

  // Generate arrays for years, months, days
  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 100 }, (_, i) => currentYear - i);
  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  const daysInMonth = new Date(selectedYear, selectedMonth, 0).getDate();
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  const handleContinue = () => {
    // Basic validation
    if (!dateOfBirth) {
      Alert.alert('Required', 'Please select your date of birth');
      return;
    }
    
    // Navigate to next registration stage (Create Account)
    router.push('./register_gender');
    console.log('Date of Birth:', dateOfBirth);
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
          <Text className="text-lg font-bold text-gray-800">Date of Birth</Text>
          <Text className="text-xs text-gray-500">Step 2 of 6</Text>
        </View>
      </View>

      {/* progress */}
      <View className="px-6 pb-2 z-10">
        <View className="flex-row items-center justify-between max-w-sm mx-auto">
          <View className="flex-1 h-1.5 rounded-full bg-blue-500" />
          <View className="flex-1 h-1.5 rounded-full bg-blue-500 mx-1" />
          <View className="flex-1 h-1.5 rounded-full bg-gray-300 mx-1" />
          <View className="flex-1 h-1.5 rounded-full bg-gray-300 mx-1" />
          <View className="flex-1 h-1.5 rounded-full bg-gray-300 mx-1" />
          <View className="flex-1 h-1.5 rounded-full bg-gray-300" />
        </View>
      </View>

      {/* keyboard-aware area */}
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={insets.top + HEADER_H}
      >
        <ScrollView
          contentContainerStyle={{ 
            paddingHorizontal: 24, 
            paddingBottom: isKeyboardVisible ? 220 : 140,
            paddingTop: 16
          }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View
            className="mt-6 bg-white rounded-3xl p-8"
            style={{ shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 12, elevation: 5 }}
          >
            <View className="flex-row items-center justify-between mb-6">
              <View className="w-16 h-16 rounded-full items-center justify-center" style={{ backgroundColor: '#EEF2FF' }}>
                <MaterialIcons name="cake" size={32} color="#6366f1" />
              </View>
               <Button
                 title="Continue"
                 variant="gradient"
                 className="rounded-full px-6 py-2"
                 gradientColors={dateOfBirth ? ['#6366f1', '#22d3ee'] : ['#e5e7eb', '#d1d5db']}
                 onPress={handleContinue}
                 disabled={!dateOfBirth}
               />
            </View>

            <View className="mb-6">
              <Text className="text-2xl font-bold text-gray-800 text-center mb-2">What's your birth date?</Text>
              <Text className="text-sm text-gray-500 text-center">We'll use this to calculate your age</Text>
            </View>

            <View className="mb-6">
              <Pressable
                onPress={showDatePickerModal}
                className="w-full bg-gray-50 border border-gray-300 rounded-xl py-4 px-4 flex-row items-center justify-between"
                style={{
                  shadowColor: '#000',
                  shadowOffset: { width: 0, height: 1 },
                  shadowOpacity: 0.05,
                  shadowRadius: 2,
                  elevation: 1,
                }}
              >
                <View className="flex-row items-center">
                  <View 
                    className="w-10 h-10 rounded-full items-center justify-center mr-3"
                    style={{ backgroundColor: '#6366f1' }}
                  >
                    <MaterialIcons 
                      name="calendar-today" 
                      size={20} 
                      color="white" 
                    />
                  </View>
                  <Text className="text-gray-700 font-medium text-base">
                    {dateOfBirth || 'Select Date of Birth'}
                  </Text>
                </View>
                <MaterialIcons 
                  name="keyboard-arrow-down" 
                  size={24} 
                  color="#6b7280" 
                />
              </Pressable>
              
              {/* Age Display */}
              {dateOfBirth && (
                <View className="mt-4 bg-blue-50 rounded-lg px-4 py-2">
                  <Text className="text-blue-600 font-medium text-sm">
                    Age: {calculateAge(dateOfBirth)} years old
                  </Text>
                </View>
              )}
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Custom Date Picker Modal */}
      <Modal
        visible={showDatePicker}
        transparent={true}
        animationType="slide"
        onRequestClose={cancelDatePicker}
      >
        <View className="flex-1 bg-black/50 justify-end">
          <View className="bg-white rounded-t-3xl p-6 max-h-96">
            <Text className="text-xl font-bold text-center mb-4">Select Date of Birth</Text>
            
            <View className="flex-row justify-between mb-4">
              {/* Year Picker */}
              <View className="flex-1 mr-2">
                <Text className="text-sm font-medium text-gray-600 mb-2">Year</Text>
                <ScrollView className="h-32" showsVerticalScrollIndicator={false}>
                  {years.map((year) => (
                    <Pressable
                      key={year}
                      onPress={() => setSelectedYear(year)}
                      className={`py-2 px-3 rounded-lg mb-1 ${
                        selectedYear === year ? 'bg-blue-500' : 'bg-gray-100'
                      }`}
                    >
                      <Text className={`text-center ${
                        selectedYear === year ? 'text-white font-semibold' : 'text-gray-700'
                      }`}>
                        {year}
                      </Text>
                    </Pressable>
                  ))}
                </ScrollView>
              </View>

              {/* Month Picker */}
              <View className="flex-1 mx-1">
                <Text className="text-sm font-medium text-gray-600 mb-2">Month</Text>
                <ScrollView className="h-32" showsVerticalScrollIndicator={false}>
                  {months.map((month, index) => (
                    <Pressable
                      key={index}
                      onPress={() => setSelectedMonth(index + 1)}
                      className={`py-2 px-3 rounded-lg mb-1 ${
                        selectedMonth === index + 1 ? 'bg-blue-500' : 'bg-gray-100'
                      }`}
                    >
                      <Text className={`text-center text-xs ${
                        selectedMonth === index + 1 ? 'text-white font-semibold' : 'text-gray-700'
                      }`}>
                        {month}
                      </Text>
                    </Pressable>
                  ))}
                </ScrollView>
              </View>

              {/* Day Picker */}
              <View className="flex-1 ml-2">
                <Text className="text-sm font-medium text-gray-600 mb-2">Day</Text>
                <ScrollView className="h-32" showsVerticalScrollIndicator={false}>
                  {days.map((day) => (
                    <Pressable
                      key={day}
                      onPress={() => setSelectedDay(day)}
                      className={`py-2 px-3 rounded-lg mb-1 ${
                        selectedDay === day ? 'bg-blue-500' : 'bg-gray-100'
                      }`}
                    >
                      <Text className={`text-center ${
                        selectedDay === day ? 'text-white font-semibold' : 'text-gray-700'
                      }`}>
                        {day}
                      </Text>
                    </Pressable>
                  ))}
                </ScrollView>
              </View>
            </View>

            {/* Action Buttons */}
            <View className="flex-row space-x-3">
              <Pressable
                onPress={cancelDatePicker}
                className="flex-1 bg-gray-200 py-3 rounded-xl"
              >
                <Text className="text-center font-semibold text-gray-700">Cancel</Text>
              </Pressable>
              <Pressable
                onPress={confirmDate}
                className="flex-1 bg-blue-500 py-3 rounded-xl"
              >
                <Text className="text-center font-semibold text-white">Confirm</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

// Helper function to calculate age from date of birth
function calculateAge(dateOfBirth) {
  const today = new Date();
  const birthDate = new Date(dateOfBirth);
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  
  return age;
}
