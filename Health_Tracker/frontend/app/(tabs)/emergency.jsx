import React, { useEffect, useState } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  ScrollView,
  Pressable,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import authService from '../services/authService';
import userProfileService from '../services/user_profile';
import medicationService from '../services/medicationService';

export default function Emergency() {
  const [loading, setLoading] = useState(true);
  const [userData, setUserData] = useState(null);
  const [profile, setProfile] = useState(null);
  const [medications, setMedications] = useState([]);




  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        const [user, profileResponse, medsResponse] = await Promise.all([
          authService.getCurrentUser(),
          userProfileService.getProfile().catch(() => null),
          medicationService.getMedications({ active: true }),
        ]);

        setUserData(user);

        // Handle profile response
        if (profileResponse) {
          if (profileResponse.status === 'success') {
            setProfile(profileResponse.data);
          } else {
            // Fallback: try to get from user profile relationship
            const userResponse = await userProfileService.getMyProfile().catch(() => null);
            if (userResponse?.profile) {
              setProfile(userResponse.profile);
            }
          }
        }

        if (medsResponse?.status === 'success') {
          setMedications(medsResponse.data || medsResponse.data?.medications || []);
        }
      } catch (error) {
        console.error('Failed to load emergency data:', error);
        Alert.alert('Error', 'Unable to load emergency information. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  const renderDataField = (label, value) => (
    <View style={{ marginBottom: 12 }}>
      <Text style={{ fontSize: 12, color: '#6b7280', textTransform: 'uppercase', letterSpacing: 1 }}>
        {label}
      </Text>
      <Text style={{ fontSize: 18, color: '#111827', fontWeight: '700', marginTop: 4 }}>
        {value || 'Not Provided'}
      </Text>
    </View>
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <View style={{ position: 'absolute', inset: 0 }}>
        <LinearGradient
          colors={['#ef4444', '#7f1d1d']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{ flex: 1 }}
        />
      </View>
      

      <View style={{ paddingHorizontal: 20, paddingTop: 20, paddingBottom: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Pressable
            onPress={() => router.replace('/(tabs)/home')}
            style={{
              width: 44,
              height: 44,
              borderRadius: 22,
              backgroundColor: 'rgba(255,255,255,0.2)',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <MaterialIcons name="arrow-back" size={24} color="#ffffff" />
          </Pressable>

          <Text style={{ fontSize: 18, fontWeight: '800', color: '#ffffff', textTransform: 'uppercase', letterSpacing: 1 }}>
            Emergency Profile
          </Text>

          <View style={{ width: 44, height: 44 }} />
        </View>
      </View>

      <ScrollView
        style={{
          flex: 1,
          backgroundColor: '#ffffff',
          borderTopLeftRadius: 32,
          borderTopRightRadius: 32,
          paddingTop: 24,
        }}
        contentContainerStyle={{ paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
      >

        {loading ? (
          <View style={{ paddingVertical: 60, alignItems: 'center' }}>
            <ActivityIndicator size="large" color="#ef4444" />
            <Text style={{ marginTop: 12, color: '#6b7280' }}>Loading patient summary...</Text>
          </View>
        ) : (
          <View style={{ paddingHorizontal: 20 }}>
            <View
              style={{
                backgroundColor: '#fee2e2',
                borderRadius: 24,
                padding: 24,
                marginBottom: 20,
                borderWidth: 2,
                borderColor: '#fecaca',
              }}
            >
              <Text style={{ fontSize: 12, color: '#b91c1c', textTransform: 'uppercase', fontWeight: '700', letterSpacing: 1 }}>
                Patient
              </Text>
              <Text style={{ fontSize: 28, fontWeight: '800', color: '#991b1b', marginTop: 8 }}>
                {`${userData?.first_name || ''} ${userData?.last_name || ''}`.trim() || 'Unknown Patient'}
              </Text>
              <Text style={{ fontSize: 16, color: '#991b1b', marginTop: 6 }}>
                DOB: {profile?.date_of_birth ? new Date(profile.date_of_birth).toLocaleDateString() : 'Not Provided'}
              </Text>
            </View>

            {/* Health Details */}
            <View
              style={{
                backgroundColor: '#f9fafb',
                borderRadius: 20,
                padding: 20,
                marginBottom: 20,
                borderWidth: 1,
                borderColor: '#e5e7eb',
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
                <MaterialIcons name="health-and-safety" size={22} color="#ef4444" />
                <Text style={{ fontSize: 16, fontWeight: '800', color: '#111827', marginLeft: 8 }}>
                  Health Profile
                </Text>
              </View>

              {renderDataField('Blood Type', profile?.blood_type)}
              {renderDataField('Known Allergies', profile?.allergies)}
              {renderDataField('Medical Conditions', profile?.medical_conditions)}
              {renderDataField('Family History', profile?.family_history)}
            </View>

            {/* Emergency Contacts */}
            {profile?.emergency_contact && (
              <View
                style={{
                  backgroundColor: '#fef3c7',
                  borderRadius: 20,
                  padding: 20,
                  marginBottom: 20,
                  borderWidth: 1,
                  borderColor: '#fcd34d',
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
                  <MaterialIcons name="phone-in-talk" size={22} color="#d97706" />
                  <Text style={{ fontSize: 16, fontWeight: '800', color: '#92400e', marginLeft: 8 }}>
                    Emergency Contact
                  </Text>
                </View>
                <Text style={{ fontSize: 18, fontWeight: '700', color: '#92400e' }}>
                  {profile.emergency_contact.name || 'Not Provided'}
                </Text>
                <Text style={{ fontSize: 16, color: '#b45309', marginTop: 4 }}>
                  {profile.emergency_contact.phone || profile.emergency_contact?.phone_number || 'No phone provided'}
                </Text>
                {profile.emergency_contact.relationship && (
                  <Text style={{ fontSize: 14, color: '#b45309', marginTop: 2 }}>
                    Relationship: {profile.emergency_contact.relationship}
                  </Text>
                )}
              </View>
            )}

            {/* Medication List */}
            <View
              style={{
                backgroundColor: '#f1f5f9',
                borderRadius: 20,
                padding: 20,
                marginBottom: 20,
                borderWidth: 1,
                borderColor: '#e2e8f0',
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
                <MaterialIcons name="medication" size={22} color="#334155" />
                <Text style={{ fontSize: 16, fontWeight: '800', color: '#0f172a', marginLeft: 8 }}>
                  Current Medications
                </Text>
              </View>

              {medications.length === 0 ? (
                <Text style={{ color: '#64748b' }}>No active medications recorded.</Text>
              ) : (
                medications.map((med) => (
                  <View
                    key={med.id}
                    style={{
                      backgroundColor: '#ffffff',
                      borderRadius: 16,
                      padding: 16,
                      marginBottom: 12,
                      borderWidth: 1,
                      borderColor: '#e2e8f0',
                    }}
                  >
                    <Text style={{ fontSize: 18, fontWeight: '800', color: '#1e293b' }}>
                      {med.name}
                    </Text>
                    <Text style={{ fontSize: 14, color: '#475569', marginTop: 4 }}>
                      Purpose: {med.purpose || 'N/A'}
                    </Text>
                    <Text style={{ fontSize: 14, color: '#475569', marginTop: 4 }}>
                      Dosage: {med.dose} {med.unit}
                    </Text>
                    {Array.isArray(med.times_per_day) && med.times_per_day.length > 0 && (
                      <>
                        <Text style={{ fontSize: 14, color: '#475569', marginTop: 4 }}>
                          Times: {med.times_per_day.join(', ')}
                        </Text>
                        <Text style={{ fontSize: 14, color: '#475569', marginTop: 4 }}>
                          Frequency: {med.times_per_day.length} {med.times_per_day.length === 1 ? 'time' : 'times'} daily
                        </Text>
                      </>
                    )}
                  </View>
                ))
              )}
            </View>

            {/* Additional Notes */}
            {profile?.additional_notes && (
              <View
                style={{
                  backgroundColor: '#ede9fe',
                  borderRadius: 20,
                  padding: 20,
                  marginBottom: 20,
                  borderWidth: 1,
                  borderColor: '#ddd6fe',
                }}
              >
                <Text style={{ fontSize: 16, fontWeight: '800', color: '#4338ca', marginBottom: 8 }}>
                  Additional Notes
                </Text>
                <Text style={{ fontSize: 15, color: '#3730a3' }}>
                  {profile.additional_notes}
                </Text>
              </View>
            )}

            {/* Quick Risk - Find Hospitals */}
            <Pressable
              onPress={() => router.push('/(tabs)/quick-risk')}
              style={{
                backgroundColor: '#ffffff',
                borderRadius: 20,
                padding: 20,
                marginBottom: 20,
                borderWidth: 2,
                borderColor: '#ef4444',
                shadowColor: '#ef4444',
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.2,
                shadowRadius: 8,
                elevation: 5,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                    <MaterialIcons name="local-hospital" size={24} color="#ef4444" />
                    <Text style={{ fontSize: 18, fontWeight: '800', color: '#111827', marginLeft: 12 }}>
                      Find Nearest Hospitals
                    </Text>
                  </View>
                  <Text style={{ fontSize: 14, color: '#6b7280', marginLeft: 36 }}>
                    Tap to view nearby hospitals on map and get directions
                  </Text>
                </View>
                <MaterialIcons name="arrow-forward" size={24} color="#ef4444" />
              </View>
            </Pressable>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

