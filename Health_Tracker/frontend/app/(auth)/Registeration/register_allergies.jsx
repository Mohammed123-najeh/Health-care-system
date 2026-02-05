import React, { useState, useEffect } from 'react';
import { View, Text, Pressable, Platform, KeyboardAvoidingView, Alert } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Button from '../../components/Button';
import TextField from '../../components/Textfildes';
import { AntDesign, MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useRegistration } from '../../contexts/RegistrationContext';

export default function RegisterAllergies() {
  const { registrationData, updateRegistrationData } = useRegistration();
  const [allergies, setAllergies] = useState(registrationData.allergies);
  const [showAllergySuggestions, setShowAllergySuggestions] = useState(false);
  const [hasAllergies, setHasAllergies] = useState(registrationData.allergies ? true : false);
  const insets = useSafeAreaInsets();
  const HEADER_H = 56;

  // Update global state when local state changes
  useEffect(() => {
    updateRegistrationData('allergies', allergies);
  }, [allergies, updateRegistrationData]);

  const allergySuggestions = [
    'Peanuts',
    'Tree nuts (almonds, walnuts, cashews, hazelnuts)',
    'Milk / Dairy (lactose, casein, whey)',
    'Eggs',
    'Shellfish (shrimp, crab, lobster)',
    'Fish (salmon, tuna, cod, etc.)',
    'Wheat / Gluten',
    'Soy'
  ];

  const handleNoAllergies = () => {
    setHasAllergies(false);
    setAllergies('No known allergies');
    setShowAllergySuggestions(false);
  };

  const handleHasAllergies = () => {
    setHasAllergies(true);
    setAllergies('');
  };

  const addAllergySuggestion = (allergy) => {
    const currentAllergies = allergies.trim();
    if (currentAllergies && currentAllergies !== 'No known allergies') {
      setAllergies(currentAllergies + ', ' + allergy);
    } else {
      setAllergies(allergy);
    }
    setShowAllergySuggestions(false);
  };

  const handleContinue = () => {
    if (hasAllergies && !allergies.trim()) {
      Alert.alert('Required', 'Please enter your allergies or select "No allergies"');
      return;
    }
    
    // Navigate to next registration stage
    router.push('./register_conditions');
    console.log('Allergies:', allergies);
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
          <Text className="text-lg font-bold text-gray-800">Allergies</Text>
          <Text className="text-xs text-gray-500">Step 5 of 6</Text>
        </View>
      </View>

      {/* progress */}
      <View className="px-6 pb-2 z-10">
        <View className="flex-row items-center justify-between max-w-sm mx-auto">
          <View className="flex-1 h-1.5 rounded-full bg-green-500" />
          <View className="flex-1 h-1.5 rounded-full bg-green-500 mx-2" />
          <View className="flex-1 h-1.5 rounded-full bg-green-500" />
          <View className="flex-1 h-1.5 rounded-full bg-green-500 ml-2" />
          <View className="flex-1 h-1.5 rounded-full bg-green-500 ml-2" />
          <View className="flex-1 h-1.5 rounded-full bg-blue-500 ml-2" />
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
                <MaterialIcons name="warning" size={32} color="#6366f1" />
              </View>
               <Button
                 title="Continue"
                 variant="gradient"
                 className="rounded-full px-6 py-2"
                 gradientColors={allergies.trim() ? ['#6366f1', '#22d3ee'] : ['#e5e7eb', '#d1d5db']}
                 onPress={handleContinue}
                 disabled={!allergies.trim()}
               />
            </View>

            <View className="mb-8">
              <Text className="text-2xl font-bold text-gray-800 text-center mb-2">Complete Your Profile</Text>
              <Text className="text-sm text-gray-500 text-center mb-3">Do you have any allergies?</Text>
              <View className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                <Text className="text-xs text-blue-700 text-center">
                  💡 <Text className="font-medium">Optional but recommended:</Text> This helps us provide safer health recommendations and avoid potential allergic reactions.
                </Text>
              </View>
            </View>

            <View className="mb-8 space-y-6">
              {/* Yes/No Buttons */}
              <View className="flex-row space-x-4">
                <Pressable
                  onPress={handleHasAllergies}
                  className={`flex-1 p-4 rounded-xl border-2 ${
                    hasAllergies ? 'border-blue-500 bg-blue-50' : 'border-gray-200 bg-white'
                  }`}
                  style={{
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: 1 },
                    shadowOpacity: 0.05,
                    shadowRadius: 2,
                    elevation: 1,
                  }}
                >
                  <Text className={`text-center font-medium ${
                    hasAllergies ? 'text-blue-600' : 'text-gray-700'
                  }`}>
                    Yes, I have allergies
                  </Text>
                </Pressable>
                
                <Pressable
                  onPress={handleNoAllergies}
                  className={`flex-1 p-4 rounded-xl border-2 ${
                    !hasAllergies ? 'border-blue-500 bg-blue-50' : 'border-gray-200 bg-white'
                  }`}
                  style={{
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: 1 },
                    shadowOpacity: 0.05,
                    shadowRadius: 2,
                    elevation: 1,
                  }}
                >
                  <Text className={`text-center font-medium ${
                    !hasAllergies ? 'text-blue-600' : 'text-gray-700'
                  }`}>
                    No allergies
                  </Text>
                </Pressable>
              </View>

              {/* Allergy Input */}
              {hasAllergies && (
                <View>
                  <TextField
                    label="Allergies"
                    placeholder="Enter your allergies (e.g., peanuts, dairy, shellfish)"
                    value={allergies}
                    onChangeText={setAllergies}
                    multiline
                    numberOfLines={3}
                    style={{
                      borderColor: '#d1d5db',
                      borderWidth: 1,
                    }}
                  />
                  
                  {/* Allergy Suggestions */}
                  <Pressable
                    onPress={() => setShowAllergySuggestions(!showAllergySuggestions)}
                    className="mt-2 p-2 bg-blue-50 rounded-lg"
                  >
                    <Text className="text-blue-600 text-sm text-center">
                      {showAllergySuggestions ? 'Hide suggestions' : 'Show common allergies'}
                    </Text>
                  </Pressable>

                  {showAllergySuggestions && (
                    <View className="mt-3 space-y-2">
                      <Text className="text-sm font-medium text-gray-700">Common allergies:</Text>
                      <View className="flex-row flex-wrap gap-2">
                        {allergySuggestions.map((allergy, index) => (
                          <Pressable
                            key={index}
                            onPress={() => addAllergySuggestion(allergy)}
                            className="px-3 py-1 bg-gray-100 rounded-full"
                          >
                            <Text className="text-xs text-gray-700">{allergy}</Text>
                          </Pressable>
                        ))}
                      </View>
                    </View>
                  )}
                </View>
              )}
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}