import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, Pressable, TextInput, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import userProfileService from '../services/user_profile';

export default function HealthProfileEditScreen() {
  const [form, setForm] = useState({
    phoneNumber: '',
    gender: '',
    dateOfBirth: '',
    bloodType: '',
    height: '',
    weight: '',
    allergies: '',
    conditions: '',
    familyHistory: '',
    emergencyContacts: [],
  });
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadExisting();
  }, []);

  const loadExisting = async () => {
    try {
      setLoading(true);
      const response = await userProfileService.getProfile();
      const p = response?.status === 'success' ? response.data : (response?.data || response);
      setForm({
        phoneNumber: p?.phone_number || '',
        gender: p?.gender || '',
        dateOfBirth: p?.date_of_birth || '',
        bloodType: p?.blood_type || '',
        height: p?.height ? String(p.height) : '',
        weight: p?.weight ? String(p.weight) : '',
        allergies: Array.isArray(p?.allergies) ? p.allergies.join(', ') : (p?.allergies || ''),
        conditions: Array.isArray(p?.medical_conditions) ? p.medical_conditions.join(', ') : (p?.medical_conditions || ''),
        familyHistory: p?.family_history || '',
        emergencyContacts: Array.isArray(p?.emergency_contacts) ? p.emergency_contacts : [],
      });
    } catch (e) {
      console.error('Failed to load profile for edit:', e);
    } finally {
      setLoading(false);
    }
  };

  const updateField = (key, value) => setForm(prev => ({ ...prev, [key]: value }));

  const onSave = async () => {
    try {
      setSaving(true);
      await userProfileService.createProfile({
        phoneNumber: form.phoneNumber.trim(),
        gender: form.gender.trim(),
        dateOfBirth: form.dateOfBirth.trim(),
        bloodType: form.bloodType,
        height: form.height.trim(),
        weight: form.weight.trim(),
        // Backend expects strings for these fields
        allergies: form.allergies.trim(),
        conditions: form.conditions.trim(),
        familyHistory: form.familyHistory.trim(),
        emergencyContacts: form.emergencyContacts,
      });
      Alert.alert('Success', 'Health profile saved successfully', [
        {
          text: 'OK',
          onPress: () => router.replace('/(tabs)/health-profile'),
        }
      ]);
    } catch (e) {
      console.error('Failed to save health profile:', e);
      Alert.alert('Error', 'Failed to save health profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-white">
      <View className="absolute inset-0">
        <LinearGradient colors={['#EEF2FF', '#3bbaff']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1 }} />
        <LinearGradient colors={['#a78bfa55', '#60a5fa33']} style={{ position: 'absolute', width: 240, height: 240, borderRadius: 9999, top: -40, right: -40 }} />
        <LinearGradient colors={['#3bbaff', '#ef444433']} style={{ position: 'absolute', width: 260, height: 260, borderRadius: 9999, bottom: -60, left: -60 }} />
      </View>

      <View className="px-6 pt-4 pb-6">
        <View className="flex-row items-center">
          <Pressable
            onPress={() => router.replace('/(tabs)/health-profile')}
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
            <Text className="text-2xl font-bold text-gray-800">Edit Health Profile</Text>
            <Text className="text-gray-600">Update your health information</Text>
          </View>
        </View>
      </View>

      <ScrollView className="flex-1 px-6" showsVerticalScrollIndicator={false}>
        {/* Phone */}
        <View className="bg-white rounded-3xl p-5 mb-4" style={{ shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 3 }}>
          <Text className="text-gray-700 mb-2">Phone Number</Text>
          <TextInput
            value={form.phoneNumber}
            onChangeText={(t) => updateField('phoneNumber', t)}
            keyboardType="phone-pad"
            placeholder="e.g. +1 555 123 4567"
            className="bg-gray-50 rounded-xl px-4 py-3"
          />
        </View>

        {/* Gender */}
        <View className="bg-white rounded-3xl p-5 mb-4" style={{ shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 3 }}>
          <Text className="text-gray-700 mb-2">Gender</Text>
          <View className="flex-row">
            {['male','female','other'].map(g => (
              <Pressable key={g} onPress={() => updateField('gender', g)} className={`px-4 py-2 mr-2 rounded-xl ${form.gender === g ? 'bg-indigo-100' : 'bg-gray-50'}`}>
                <Text className={`capitalize ${form.gender === g ? 'text-indigo-700' : 'text-gray-700'}`}>{g}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Blood Type */}
        <View className="bg-white rounded-3xl p-5 mb-4" style={{ shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 3 }}>
          <Text className="text-gray-700 mb-2">Blood Type</Text>
          <View className="flex-row flex-wrap">
            {['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'].map((type) => {
              const active = form.bloodType === type;
              return (
                <Pressable
                  key={type}
                  onPress={() => updateField('bloodType', type)}
                  className={`px-4 py-2 mr-2 mb-2 rounded-full border ${
                    active ? 'bg-red-100 border-red-400' : 'bg-gray-50 border-gray-200'
                  }`}
                >
                  <Text className={`font-semibold ${active ? 'text-red-600' : 'text-gray-700'}`}>{type}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* DOB */}
        <View className="bg-white rounded-3xl p-5 mb-4" style={{ shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 3 }}>
          <Text className="text-gray-700 mb-2">Date of Birth</Text>
          <TextInput
            value={form.dateOfBirth}
            onChangeText={(t) => updateField('dateOfBirth', t)}
            placeholder="YYYY-MM-DD"
            className="bg-gray-50 rounded-xl px-4 py-3"
          />
        </View>

        {/* Height/Weight */}
        <View className="bg-white rounded-3xl p-5 mb-4" style={{ shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 3 }}>
          <Text className="text-gray-700 mb-2">Physical</Text>
          <View className="flex-row">
            <View style={{ flex: 1, marginRight: 8 }}>
              <Text className="text-gray-500 mb-1">Height (cm)</Text>
              <TextInput
                value={form.height}
                onChangeText={(t) => updateField('height', t.replace(/[^0-9.]/g, ''))}
                keyboardType="decimal-pad"
                placeholder="e.g. 172"
                className="bg-gray-50 rounded-xl px-4 py-3"
              />
            </View>
            <View style={{ flex: 1, marginLeft: 8 }}>
              <Text className="text-gray-500 mb-1">Weight (kg)</Text>
              <TextInput
                value={form.weight}
                onChangeText={(t) => updateField('weight', t.replace(/[^0-9.]/g, ''))}
                keyboardType="decimal-pad"
                placeholder="e.g. 68"
                className="bg-gray-50 rounded-xl px-4 py-3"
              />
            </View>
          </View>
        </View>

        {/* Allergies */}
        <View className="bg-white rounded-3xl p-5 mb-4" style={{ shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 3 }}>
          <Text className="text-gray-700 mb-2">Allergies (comma separated)</Text>
          <TextInput
            value={form.allergies}
            onChangeText={(t) => updateField('allergies', t)}
            placeholder="e.g. Penicillin, Nuts"
            className="bg-gray-50 rounded-xl px-4 py-3"
          />
        </View>

        {/* Conditions */}
        <View className="bg-white rounded-3xl p-5 mb-4" style={{ shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 3 }}>
          <Text className="text-gray-700 mb-2">Medical Conditions (comma separated)</Text>
          <TextInput
            value={form.conditions}
            onChangeText={(t) => updateField('conditions', t)}
            placeholder="e.g. Hypertension, Asthma"
            className="bg-gray-50 rounded-xl px-4 py-3"
          />
        </View>

        {/* Family History */}
        <View className="bg-white rounded-3xl p-5 mb-4" style={{ shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 3 }}>
          <Text className="text-gray-700 mb-2">Family History</Text>
          <TextInput
            value={form.familyHistory}
            onChangeText={(t) => updateField('familyHistory', t)}
            placeholder="e.g. Father: diabetes"
            className="bg-gray-50 rounded-xl px-4 py-3"
            multiline
          />
        </View>

        {/* Emergency Contacts (Relatives) */}
        <View className="bg-white rounded-3xl p-5 mb-4" style={{ shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 3 }}>
          <View className="flex-row items-center justify-between mb-3">
            <Text className="text-gray-700 font-semibold">Emergency Contacts (Relatives)</Text>
            <Pressable
              onPress={() => {
                setForm(prev => ({
                  ...prev,
                  emergencyContacts: [...prev.emergencyContacts, { name: '', phone: '', email: '' }]
                }));
              }}
              className="px-3 py-1.5 bg-indigo-500 rounded-lg"
            >
              <View className="flex-row items-center">
                <MaterialIcons name="add" size={18} color="#fff" />
                <Text className="text-white text-sm font-medium ml-1">Add</Text>
              </View>
            </Pressable>
          </View>
          <Text className="text-gray-500 text-xs mb-3">Add relatives to receive health alerts</Text>
          
          {form.emergencyContacts.map((contact, index) => (
            <View key={index} className="mb-3 p-3 bg-gray-50 rounded-xl border border-gray-200">
              <View className="flex-row items-center justify-between mb-2">
                <Text className="text-gray-600 font-medium">Relative #{index + 1}</Text>
                <Pressable
                  onPress={() => {
                    setForm(prev => ({
                      ...prev,
                      emergencyContacts: prev.emergencyContacts.filter((_, i) => i !== index)
                    }));
                  }}
                  className="p-1"
                >
                  <MaterialIcons name="delete" size={20} color="#ef4444" />
                </Pressable>
              </View>
              
              <TextInput
                value={contact.name}
                onChangeText={(text) => {
                  const updated = [...form.emergencyContacts];
                  updated[index].name = text;
                  setForm(prev => ({ ...prev, emergencyContacts: updated }));
                }}
                placeholder="Full Name *"
                className="bg-white rounded-lg px-3 py-2 mb-2 border border-gray-200"
              />
              
              <TextInput
                value={contact.phone}
                onChangeText={(text) => {
                  const updated = [...form.emergencyContacts];
                  updated[index].phone = text;
                  setForm(prev => ({ ...prev, emergencyContacts: updated }));
                }}
                placeholder="Phone Number"
                keyboardType="phone-pad"
                className="bg-white rounded-lg px-3 py-2 mb-2 border border-gray-200"
              />
              
              <TextInput
                value={contact.email}
                onChangeText={(text) => {
                  const updated = [...form.emergencyContacts];
                  updated[index].email = text;
                  setForm(prev => ({ ...prev, emergencyContacts: updated }));
                }}
                placeholder="Email Address"
                keyboardType="email-address"
                autoCapitalize="none"
                className="bg-white rounded-lg px-3 py-2 border border-gray-200"
              />
            </View>
          ))}
          
          {form.emergencyContacts.length === 0 && (
            <Text className="text-gray-400 text-sm text-center py-4">No emergency contacts added yet</Text>
          )}
        </View>

        <Pressable disabled={saving} onPress={onSave} className="flex-row items-center justify-center p-4 bg-indigo-500 rounded-3xl mb-10" style={{ opacity: saving ? 0.7 : 1 }}>
          <MaterialIcons name="save" size={24} color="#fff" />
          <Text className="text-white font-medium ml-3">{saving ? 'Saving...' : 'Save Health Profile'}</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}


