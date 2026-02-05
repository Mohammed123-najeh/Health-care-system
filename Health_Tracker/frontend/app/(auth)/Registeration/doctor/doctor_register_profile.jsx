import React, { useEffect, useState } from 'react';
import { View, Text, Pressable, Alert, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import Button from '../../../components/Button';
import TextField from '../../../components/Textfildes';
import doctorService from '../../../services/doctorService';
import authService from '../../../services/authService';
import storage from '../../../utils/storage';
import GooglePlacesAutocomplete from '../../../components/GooglePlacesAutocomplete';

const SPECIALIZATIONS = [
  'Cardiology', 'Dermatology', 'Endocrinology', 'Gastroenterology',
  'General Practice', 'Internal Medicine', 'Neurology', 'Oncology',
  'Orthopedics', 'Pediatrics', 'Psychiatry', 'Pulmonology',
  'Rheumatology', 'Urology', 'Other'
];

export default function DoctorRegisterProfile() {
  const [licenseNumber, setLicenseNumber] = useState('');
  const [specialization, setSpecialization] = useState([]);
  const [yearsOfExperience, setYearsOfExperience] = useState('');
  const [hasClinic, setHasClinic] = useState(true);
  const [clinicName, setClinicName] = useState('');
  const [clinicAddress, setClinicAddress] = useState('');
  const [clinicPhone, setClinicPhone] = useState('');
  const [consultationFee, setConsultationFee] = useState('');
  const [bio, setBio] = useState('');
  const [loading, setLoading] = useState(false);
  const [clinicLocation, setClinicLocation] = useState({
    address: '',
    city: '',
    area: '',
    latitude: null,
    longitude: null,
    placeId: null,
  });
  const insets = useSafeAreaInsets();
  const HEADER_H = 56;

  useEffect(() => {
    if (!hasClinic) {
      // Clear clinic fields when doctor selects "no clinic"
      setClinicName('');
      setClinicPhone('');
      setClinicAddress('');
      setClinicLocation({
        address: '',
        city: '',
        area: '',
        latitude: null,
        longitude: null,
        placeId: null,
      });
    }
  }, [hasClinic]);

  const toggleSpecialization = (spec) => {
    setSpecialization(prev => 
      prev.includes(spec) 
        ? prev.filter(s => s !== spec)
        : [...prev, spec]
    );
  };

  const handleComplete = async () => {
    if (!licenseNumber.trim()) {
      return Alert.alert('Required', 'Please enter your license number');
    }

    if (specialization.length === 0) {
      return Alert.alert('Required', 'Please select at least one specialization');
    }

    if (hasClinic) {
      // Require selecting clinic location from Google Places (address + coordinates)
      if (!clinicLocation?.address || clinicLocation?.latitude == null || clinicLocation?.longitude == null) {
        return Alert.alert('Clinic location required', 'Please select your clinic location from Google Maps.');
      }
    }

    setLoading(true);
    try {
      const profileData = {
        license_number: licenseNumber.trim(),
        specialization: specialization,
        years_of_experience: yearsOfExperience ? parseInt(yearsOfExperience) : null,
        works_online: !hasClinic,
        clinic_name: hasClinic ? (clinicName.trim() || null) : null,
        clinic_address: hasClinic ? (clinicLocation.address || clinicAddress.trim() || null) : null,
        clinic_phone: hasClinic ? (clinicPhone.trim() || null) : null,
        city: hasClinic ? (clinicLocation.city || null) : null,
        area: hasClinic ? (clinicLocation.area || null) : null,
        latitude: hasClinic ? (clinicLocation.latitude ?? null) : null,
        longitude: hasClinic ? (clinicLocation.longitude ?? null) : null,
        consultation_fee: consultationFee ? parseFloat(consultationFee) : null,
        bio: bio.trim() || null,
      };

      await doctorService.completeProfile(profileData);

      // Refresh user data to get updated role
      try {
        const userResponse = await authService.fetchCurrentUser();
        if (userResponse?.data) {
          await storage.saveUser(userResponse.data);
        }
      } catch (error) {
        console.log('Could not refresh user data:', error);
      }

      // Get current user to determine route
      const user = await authService.getCurrentUser();
      const route = authService.getRoleBasedRoute(user);

      Alert.alert(
        'Profile Completed! 🎉',
        'Your doctor profile has been submitted for verification. You will be notified once it\'s approved.',
        [
          {
            text: 'Continue',
            onPress: () => {
              router.replace(route);
            }
          }
        ]
      );
    } catch (error) {
      Alert.alert(
        'Profile Completion Failed',
        error.response?.data?.message || error.message || 'Failed to complete profile. Please try again.'
      );
      console.error('Profile completion error:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-white">
      <View className="absolute inset-0">
        <LinearGradient colors={['#EEF2FF', '#3bbaff']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1 }} />
        <LinearGradient colors={['#a78bfa55', '#60a5fa33']} style={{ position: 'absolute', width: 240, height: 240, borderRadius: 9999, top: -40, right: -40 }} />
        <LinearGradient colors={['#3bbaff', '#ef444433']} style={{ position: 'absolute', width: 260, height: 260, borderRadius: 9999, bottom: -60, left: -60 }} />
      </View>

      <View className="px-6 pt-2 pb-4 flex-row items-center z-10">
        <Pressable
          onPress={() => router.back()}
          className="mr-4 w-10 h-10 items-center justify-center rounded-full bg-white/80"
          style={{ shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 3 }}
        >
          <MaterialIcons name="arrow-back" size={20} color="#374151" />
        </Pressable>
        <View className="flex-1">
          <Text className="text-lg font-bold text-gray-800">Complete Profile</Text>
          <Text className="text-xs text-gray-500">Step 4 of 4</Text>
        </View>
      </View>

      <View className="px-6 pb-2 z-10">
        <View className="flex-row items-center justify-between max-w-sm mx-auto">
          <View className="flex-1 h-1.5 rounded-full bg-blue-500" />
          <View className="flex-1 h-1.5 rounded-full bg-blue-500 mx-2" />
          <View className="flex-1 h-1.5 rounded-full bg-blue-500" />
          <View className="flex-1 h-1.5 rounded-full bg-blue-500 ml-2" />
        </View>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={insets.top + HEADER_H + 32}
      >
        <ScrollView
          contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 16, paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}
        >
          <View className="mt-6 bg-white rounded-3xl p-8" style={{ shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 12, elevation: 5 }}>
            <View className="mb-6">
              <Text className="text-2xl font-bold text-gray-800 text-center mb-2">Complete Your Doctor Profile</Text>
              <Text className="text-sm text-gray-500 text-center">This information will be visible to patients</Text>
            </View>

            <View className="space-y-4">
              <View>
                <TextField
                  label="Medical License Number *"
                  placeholder="Enter your license number"
                  value={licenseNumber}
                  onChangeText={setLicenseNumber}
                  autoCapitalize="characters"
                />
              </View>

              <View>
                <Text className="text-sm font-medium text-gray-700 mb-2">Specialization *</Text>
                <View className="flex-row flex-wrap gap-2">
                  {SPECIALIZATIONS.map((spec) => (
                    <Pressable
                      key={spec}
                      onPress={() => toggleSpecialization(spec)}
                      className={`px-4 py-2 rounded-full border-2 ${
                        specialization.includes(spec)
                          ? 'bg-blue-500 border-blue-500'
                          : 'bg-white border-gray-300'
                      }`}
                    >
                      <Text className={`text-sm font-medium ${
                        specialization.includes(spec) ? 'text-white' : 'text-gray-700'
                      }`}>
                        {spec}
                      </Text>
                    </Pressable>
                  ))}
                </View>
                {specialization.length > 0 && (
                  <Text className="text-xs text-gray-500 mt-2">
                    Selected: {specialization.join(', ')}
                  </Text>
                )}
              </View>

              <View>
                <TextField
                  label="Years of Experience"
                  placeholder="e.g., 5"
                  value={yearsOfExperience}
                  onChangeText={setYearsOfExperience}
                  keyboardType="numeric"
                />
              </View>

              {/* Clinic choice */}
              <View>
                <Text className="text-sm font-medium text-gray-700 mb-2">Do you have a clinic?</Text>
                <View className="flex-row gap-3">
                  <Pressable
                    onPress={() => setHasClinic(true)}
                    className={`flex-1 rounded-2xl border-2 p-4 ${
                      hasClinic ? 'bg-blue-50 border-blue-500' : 'bg-white border-gray-200'
                    }`}
                  >
                    <View className="flex-row items-center">
                      <View className="w-10 h-10 rounded-full items-center justify-center" style={{ backgroundColor: hasClinic ? '#DBEAFE' : '#F1F5F9' }}>
                        <MaterialIcons name="business" size={20} color={hasClinic ? '#2563eb' : '#64748b'} />
                      </View>
                      <View className="ml-3 flex-1">
                        <Text className={`text-sm font-bold ${hasClinic ? 'text-blue-700' : 'text-gray-800'}`}>Yes</Text>
                        <Text className="text-xs text-gray-500">I have a clinic</Text>
                      </View>
                    </View>
                  </Pressable>

                  <Pressable
                    onPress={() => setHasClinic(false)}
                    className={`flex-1 rounded-2xl border-2 p-4 ${
                      !hasClinic ? 'bg-purple-50 border-purple-500' : 'bg-white border-gray-200'
                    }`}
                  >
                    <View className="flex-row items-center">
                      <View className="w-10 h-10 rounded-full items-center justify-center" style={{ backgroundColor: !hasClinic ? '#EDE9FE' : '#F1F5F9' }}>
                        <MaterialIcons name="wifi" size={20} color={!hasClinic ? '#7c3aed' : '#64748b'} />
                      </View>
                      <View className="ml-3 flex-1">
                        <Text className={`text-sm font-bold ${!hasClinic ? 'text-purple-700' : 'text-gray-800'}`}>No</Text>
                        <Text className="text-xs text-gray-500">Online only</Text>
                      </View>
                    </View>
                  </Pressable>
                </View>

                {!hasClinic && (
                  <View className="mt-3 bg-purple-50 rounded-xl p-3 border border-purple-200">
                    <Text className="text-xs text-purple-800 font-semibold">
                      Online-only profile: clinic location won’t be required.
                    </Text>
                  </View>
                )}
              </View>

              {/* Clinic info (only if has clinic) */}
              {hasClinic && (
                <>
                  <View>
                    <TextField
                      label="Clinic Name"
                      placeholder="Enter clinic name"
                      value={clinicName}
                      onChangeText={setClinicName}
                    />
                  </View>

                  <View>
                    <Text className="text-sm font-medium text-gray-700 mb-2">Clinic Location *</Text>
                    <GooglePlacesAutocomplete
                      value={clinicLocation.address || clinicAddress}
                      onChange={(text) => {
                        setClinicAddress(text);
                        setClinicLocation((prev) => ({ ...prev, address: text }));
                      }}
                      onSelect={(place) => {
                        setClinicLocation(place);
                        setClinicAddress(place.address || '');
                      }}
                      placeholder="Search clinic location on Google Maps..."
                      restrictToPalestine={true}
                      style={{ zIndex: 9999 }}
                    />
                    {(clinicLocation.city || clinicLocation.area) ? (
                      <Text className="text-xs text-gray-500 mt-2">
                        {clinicLocation.city ? `City: ${clinicLocation.city}` : ''}{clinicLocation.city && clinicLocation.area ? ' • ' : ''}{clinicLocation.area ? `Area: ${clinicLocation.area}` : ''}
                      </Text>
                    ) : null}
                  </View>

                  <View>
                    <TextField
                      label="Clinic Phone"
                      placeholder="Enter clinic phone"
                      value={clinicPhone}
                      onChangeText={setClinicPhone}
                      keyboardType="phone-pad"
                    />
                  </View>
                </>
              )}

              <View>
                <TextField
                  label="Consultation Fee"
                  placeholder="e.g., 100"
                  value={consultationFee}
                  onChangeText={setConsultationFee}
                  keyboardType="decimal-pad"
                />
              </View>

              <View>
                <TextField
                  label="Bio"
                  placeholder="Tell patients about yourself"
                  value={bio}
                  onChangeText={setBio}
                  multiline
                  numberOfLines={4}
                />
              </View>
            </View>

            <View className="mt-6">
              <Button
                title={loading ? "Submitting..." : "Complete Profile"}
                variant="gradient"
                className="rounded-full"
                gradientColors={licenseNumber.trim() && specialization.length > 0 ? ['#6366f1', '#22d3ee'] : ['#e5e7eb', '#d1d5db']}
                onPress={handleComplete}
                disabled={loading || !licenseNumber.trim() || specialization.length === 0}
              />
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
