import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  TextInput,
  Alert,
  ActivityIndicator,
  Switch,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import doctorService from '../services/doctorService';
import appointmentService from '../services/appointmentService';
import Sidebar from '../components/Sidebar';

const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

export default function DoctorAvailability() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [workSchedule, setWorkSchedule] = useState({});
  const [slotDuration, setSlotDuration] = useState(30);
  const [advanceBookingDays, setAdvanceBookingDays] = useState(30);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [sidebarVisible, setSidebarVisible] = useState(false);

  useEffect(() => {
    loadAvailability();
  }, []);

  const loadAvailability = async () => {
    try {
      setLoading(true);
      const response = await doctorService.getProfile();
      if (response.status === 'success') {
        const profile = response.data;
        setWorkSchedule(profile.work_schedule || {});
        setSlotDuration(profile.slot_duration || 30);
        setAdvanceBookingDays(profile.advance_booking_days || 30);
        
        // Initialize days if not set
        const schedule = profile.work_schedule || {};
        DAYS.forEach(day => {
          if (!schedule[day]) {
            schedule[day] = { available: false, start: '09:00', end: '17:00' };
          }
        });
        setWorkSchedule(schedule);
      }
    } catch (error) {
      console.error('Failed to load availability:', error);
      // Initialize empty schedule
      const schedule = {};
      DAYS.forEach(day => {
        schedule[day] = { available: false, start: '09:00', end: '17:00' };
      });
      setWorkSchedule(schedule);
    } finally {
      setLoading(false);
    }
  };

  const updateDay = (day, field, value) => {
    const updated = { ...workSchedule };
    if (!updated[day]) {
      updated[day] = { available: false, start: '09:00', end: '17:00' };
    }
    if (field === 'available') {
      updated[day].available = value;
    } else {
      updated[day][field] = value;
    }
    setWorkSchedule(updated);
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      const response = await appointmentService.setAvailability({
        availability: workSchedule,
        slot_duration: slotDuration,
        advance_booking_days: advanceBookingDays,
      });

      if (response.status === 'success') {
        Alert.alert(t('doctor.success'), t('doctor.availabilityUpdated'), [
          { text: t('common.ok'), onPress: () => router.back() }
        ]);
      }
    } catch (error) {
      console.error('Failed to save availability:', error);
      Alert.alert(t('doctor.error'), error.message || t('doctor.failedToSaveAvailability'));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: '#f8fafc' }}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator size="large" color="#6366f1" />
          <Text style={{ marginTop: 16, color: '#64748b' }}>{t('doctor.loading')}</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#f8fafc' }} edges={['left', 'right', 'bottom']}>
      <StatusBar style="light" />
      <View style={{ position: 'absolute', inset: 0 }}>
        <LinearGradient colors={['#f59e0b', '#d97706']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1 }} />
      </View>

      {/* Header */}
      <View style={{ paddingHorizontal: 24, paddingTop: 20 + (insets.top || 0), paddingBottom: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <Pressable
            onPress={() => router.back()}
            style={{
              width: 44,
              height: 44,
              borderRadius: 22,
              backgroundColor: 'rgba(255, 255, 255, 0.2)',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <MaterialIcons name="arrow-back" size={24} color="#ffffff" />
          </Pressable>
          <Pressable
            onPress={() => setSidebarVisible(true)}
            style={{
              width: 44,
              height: 44,
              borderRadius: 22,
              backgroundColor: 'rgba(255, 255, 255, 0.2)',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <MaterialIcons name="menu" size={24} color="#ffffff" />
          </Pressable>
        </View>

        <Text style={{ fontSize: 32, fontWeight: '800', color: '#ffffff', marginBottom: 8 }}>
          {t('doctor.manageAvailability')}
        </Text>
        <Text style={{ fontSize: 14, color: 'rgba(255, 255, 255, 0.7)' }}>
          {t('doctor.setWorkSchedule')}
        </Text>
      </View>

      {/* Main Content */}
      <View style={{ flex: 1, backgroundColor: '#f8fafc', borderTopLeftRadius: 32, borderTopRightRadius: 32, paddingTop: 24 }}>
        <ScrollView
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: Math.max(insets.bottom, 20) + 100 }}
          showsVerticalScrollIndicator={false}
        >
          {/* Settings */}
          <View style={{
            backgroundColor: '#ffffff',
            borderRadius: 20,
            padding: 20,
            marginBottom: 16,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.08,
            shadowRadius: 8,
            elevation: 3,
          }}>
            <Text style={{ fontSize: 18, fontWeight: '700', color: '#1e293b', marginBottom: 16 }}>
              {t('doctor.settings')}
            </Text>
            
            <View style={{ marginBottom: 16 }}>
              <Text style={{ fontSize: 14, fontWeight: '600', color: '#1e293b', marginBottom: 8 }}>
                {t('doctor.slotDuration')} (minutes)
              </Text>
              <TextInput
                style={{
                  backgroundColor: '#f8fafc',
                  borderRadius: 12,
                  padding: 14,
                  fontSize: 15,
                  borderWidth: 1,
                  borderColor: '#e2e8f0',
                }}
                placeholder="30"
                value={String(slotDuration)}
                onChangeText={(value) => setSlotDuration(parseInt(value) || 30)}
                keyboardType="numeric"
              />
            </View>

            <View>
              <Text style={{ fontSize: 14, fontWeight: '600', color: '#1e293b', marginBottom: 8 }}>
                {t('doctor.advanceBookingDays')}
              </Text>
              <TextInput
                style={{
                  backgroundColor: '#f8fafc',
                  borderRadius: 12,
                  padding: 14,
                  fontSize: 15,
                  borderWidth: 1,
                  borderColor: '#e2e8f0',
                }}
                placeholder="30"
                value={String(advanceBookingDays)}
                onChangeText={(value) => setAdvanceBookingDays(parseInt(value) || 30)}
                keyboardType="numeric"
              />
            </View>
          </View>

          {/* Work Schedule */}
          <View style={{
            backgroundColor: '#ffffff',
            borderRadius: 20,
            padding: 20,
            marginBottom: 24,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.08,
            shadowRadius: 8,
            elevation: 3,
          }}>
            <Text style={{ fontSize: 18, fontWeight: '700', color: '#1e293b', marginBottom: 16 }}>
              {t('doctor.workSchedule')}
            </Text>

            {DAYS.map((day) => {
              const daySchedule = workSchedule[day] || { available: false, start: '09:00', end: '17:00' };
              return (
                <View
                  key={day}
                  style={{
                    backgroundColor: daySchedule.available ? '#f0fdf4' : '#f8fafc',
                    borderRadius: 12,
                    padding: 16,
                    marginBottom: 12,
                    borderWidth: 1,
                    borderColor: daySchedule.available ? '#10b981' : '#e2e8f0',
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: daySchedule.available ? 12 : 0 }}>
                    <Text style={{ fontSize: 16, fontWeight: '700', color: '#1e293b', textTransform: 'capitalize' }}>
                      {t(`doctor.${day}`)}
                    </Text>
                    <Switch
                      value={daySchedule.available}
                      onValueChange={(value) => updateDay(day, 'available', value)}
                      trackColor={{ false: '#e2e8f0', true: '#10b981' }}
                      thumbColor="#ffffff"
                    />
                  </View>

                  {daySchedule.available && (
                    <View style={{ flexDirection: 'row', gap: 12, marginTop: 8 }}>
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 12, fontWeight: '600', color: '#64748b', marginBottom: 6 }}>
                          {t('doctor.startTime')}
                        </Text>
                        <TextInput
                          style={{
                            backgroundColor: '#ffffff',
                            borderRadius: 8,
                            padding: 12,
                            fontSize: 14,
                            borderWidth: 1,
                            borderColor: '#e2e8f0',
                          }}
                          placeholder="09:00"
                          value={daySchedule.start}
                          onChangeText={(value) => updateDay(day, 'start', value)}
                        />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 12, fontWeight: '600', color: '#64748b', marginBottom: 6 }}>
                          {t('doctor.endTime')}
                        </Text>
                        <TextInput
                          style={{
                            backgroundColor: '#ffffff',
                            borderRadius: 8,
                            padding: 12,
                            fontSize: 14,
                            borderWidth: 1,
                            borderColor: '#e2e8f0',
                          }}
                          placeholder="17:00"
                          value={daySchedule.end}
                          onChangeText={(value) => updateDay(day, 'end', value)}
                        />
                      </View>
                    </View>
                  )}
                </View>
              );
            })}
          </View>

          {/* Save Button */}
          <Pressable
            onPress={handleSave}
            disabled={saving}
            style={{
              backgroundColor: saving ? '#94a3b8' : '#f59e0b',
              paddingVertical: 16,
              borderRadius: 16,
              alignItems: 'center',
              justifyContent: 'center',
              flexDirection: 'row',
              marginBottom: 24,
            }}
          >
            {saving ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <>
                <MaterialIcons name="save" size={20} color="#ffffff" style={{ marginRight: 8 }} />
                <Text style={{ fontSize: 16, fontWeight: '700', color: '#ffffff' }}>
                  {t('doctor.saveAvailability')}
                </Text>
              </>
            )}
          </Pressable>
        </ScrollView>
      </View>

      <Sidebar
        visible={sidebarVisible}
        onClose={() => setSidebarVisible(false)}
        currentScreen="/(tabs)/doctor-availability"
      />
    </SafeAreaView>
  );
}
