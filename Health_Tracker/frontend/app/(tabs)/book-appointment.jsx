import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  TextInput,
  Alert,
  ActivityIndicator,
  Modal,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import appointmentService from '../services/appointmentService';
import doctorConnectionService from '../services/doctorConnectionService';
import Sidebar from '../components/Sidebar';
import DateTimePicker from '@react-native-community/datetimepicker';

export default function BookAppointment() {
  const { t } = useTranslation();
  const { doctorId } = useLocalSearchParams();
  const insets = useSafeAreaInsets();
  const [doctor, setDoctor] = useState(null);
  const [availability, setAvailability] = useState(null);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [selectedTime, setSelectedTime] = useState('');
  const [availableSlots, setAvailableSlots] = useState([]);
  const [reason, setReason] = useState('');
  const [notes, setNotes] = useState('');
  const [type, setType] = useState('in_person');
  const [loading, setLoading] = useState(true);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [saving, setSaving] = useState(false);
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);

  const toLocalDateString = (date) => {
    // IMPORTANT: don't use toISOString() here (UTC can shift the day)
    const d = date instanceof Date ? date : new Date(date);
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  };

  useEffect(() => {
    if (doctorId) {
      loadDoctor();
    }
  }, [doctorId]);

  useEffect(() => {
    if (doctorId && selectedDate) {
      loadAvailableSlots();
    }
  }, [doctorId, selectedDate]);

  const loadDoctor = async () => {
    try {
      setLoading(true);
      const response = await doctorConnectionService.getConnectedDoctors();
      if (response.status === 'success') {
        const doctors = response.data?.doctors || [];
        const foundDoctor = doctors.find(d => d.doctor_id == doctorId || d.doctor?.id == doctorId);
        if (foundDoctor) {
          setDoctor(foundDoctor.doctor || foundDoctor);
        }
      }
    } catch (error) {
      console.error('Failed to load doctor:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadAvailableSlots = async () => {
    try {
      setLoadingSlots(true);
      const dateStr = toLocalDateString(selectedDate);
      const response = await appointmentService.getDoctorAvailability(doctorId, dateStr);
      if (response.status === 'success') {
        setAvailability(response.data);
        setAvailableSlots(response.data.available_slots || []);
      } else {
        setAvailability(null);
        setAvailableSlots([]);
      }
    } catch (error) {
      console.error('Failed to load availability:', error);
      setAvailability(null);
      setAvailableSlots([]);
    } finally {
      setLoadingSlots(false);
    }
  };

  const handleBook = async () => {
    if (!selectedTime) {
      Alert.alert(t('doctor.error'), t('doctor.selectTimeSlot'));
      return;
    }

    try {
      setSaving(true);
      const dateStr = toLocalDateString(selectedDate);
      const response = await appointmentService.createAppointment({
        doctor_id: doctorId,
        appointment_date: dateStr,
        appointment_time: selectedTime,
        duration: availability?.slot_duration || 30,
        type: type,
        reason: reason || null,
        notes: notes || null,
      });

      if (response.status === 'success') {
        const appointmentId = response.data?.id;
        // Navigate to appointment detail page to see status
        router.replace(`/(tabs)/appointment-detail?id=${appointmentId}`);
      }
    } catch (error) {
      console.error('Failed to book appointment:', error);
      Alert.alert(t('doctor.error'), error.message || t('doctor.failedToBookAppointment'));
    } finally {
      setSaving(false);
    }
  };

  const formatDate = (date) => {
    return date.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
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

  const minDate = new Date();
  const maxDate = new Date();
  maxDate.setDate(maxDate.getDate() + (availability?.advance_booking_days || 30));

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#f8fafc' }} edges={['left', 'right', 'bottom']}>
      <StatusBar style="light" />
      <View style={{ position: 'absolute', inset: 0 }}>
        <LinearGradient colors={['#10b981', '#059669']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1 }} />
      </View>

      {/* Header */}
      <View style={{ paddingHorizontal: 24, paddingTop: 20 + (insets.top || 0), paddingBottom: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <Pressable
            onPress={() => router.replace('/(tabs)/connect-to-doctor')}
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
          {t('doctor.bookAppointment')}
        </Text>
        {doctor && (
          <Text style={{ fontSize: 16, color: 'rgba(255, 255, 255, 0.9)' }}>
            {t('doctor.with')} Dr. {doctor.first_name} {doctor.last_name}
          </Text>
        )}
      </View>

      {/* Main Content */}
      <View style={{ flex: 1, backgroundColor: '#f8fafc', borderTopLeftRadius: 32, borderTopRightRadius: 32, paddingTop: 24 }}>
        <ScrollView
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: Math.max(insets.bottom, 20) + 100 }}
          showsVerticalScrollIndicator={false}
        >
          {/* Date Selection */}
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
            <Text style={{ fontSize: 18, fontWeight: '700', color: '#1e293b', marginBottom: 12 }}>
              {t('doctor.selectDate')}
            </Text>
            <Pressable
              onPress={() => setShowDatePicker(true)}
              style={{
                backgroundColor: '#f8fafc',
                borderRadius: 12,
                padding: 16,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                borderWidth: 1,
                borderColor: '#e2e8f0',
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <MaterialIcons name="calendar-today" size={20} color="#6366f1" style={{ marginRight: 12 }} />
                <Text style={{ fontSize: 16, fontWeight: '600', color: '#1e293b' }}>
                  {formatDate(selectedDate)}
                </Text>
              </View>
              <MaterialIcons name="arrow-forward-ios" size={18} color="#94a3b8" />
            </Pressable>

            {showDatePicker && (
              <DateTimePicker
                value={selectedDate}
                mode="date"
                display="default"
                minimumDate={minDate}
                maximumDate={maxDate}
                onChange={(event, date) => {
                  setShowDatePicker(false);
                  if (date) {
                    setSelectedDate(date);
                    setSelectedTime(''); // Reset time when date changes
                  }
                }}
              />
            )}
          </View>

          {/* Time Slots */}
          {loadingSlots ? (
            <View style={{ alignItems: 'center', paddingVertical: 40 }}>
              <ActivityIndicator size="large" color="#6366f1" />
              <Text style={{ marginTop: 16, color: '#64748b' }}>{t('doctor.loadingSlots')}</Text>
            </View>
          ) : availableSlots.length === 0 ? (
            <View style={{
              backgroundColor: '#ffffff',
              borderRadius: 20,
              padding: 20,
              marginBottom: 16,
              alignItems: 'center',
            }}>
              <MaterialIcons name="schedule" size={48} color="#cbd5e1" />
              <Text style={{ fontSize: 16, fontWeight: '700', color: '#64748b', marginTop: 12, textAlign: 'center' }}>
                {t('doctor.noSlotsAvailable')}
              </Text>
              <Text style={{ fontSize: 14, color: '#94a3b8', marginTop: 8, textAlign: 'center' }}>
                {t('doctor.tryAnotherDate')}
              </Text>
            </View>
          ) : (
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
                {t('doctor.availableTimeSlots')}
              </Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                {availableSlots.map((slot) => (
                  <Pressable
                    key={slot}
                    onPress={() => setSelectedTime(slot)}
                    style={{
                      paddingHorizontal: 16,
                      paddingVertical: 12,
                      borderRadius: 12,
                      backgroundColor: selectedTime === slot ? '#10b981' : '#f1f5f9',
                      borderWidth: 2,
                      borderColor: selectedTime === slot ? '#10b981' : '#e2e8f0',
                    }}
                  >
                    <Text style={{
                      fontSize: 14,
                      fontWeight: '700',
                      color: selectedTime === slot ? '#ffffff' : '#1e293b',
                    }}>
                      {slot}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          )}

          {/* Appointment Type */}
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
            <Text style={{ fontSize: 18, fontWeight: '700', color: '#1e293b', marginBottom: 12 }}>
              {t('doctor.appointmentType')}
            </Text>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              {['in_person', 'video', 'phone'].map((t) => (
                <Pressable
                  key={t}
                  onPress={() => setType(t)}
                  style={{
                    flex: 1,
                    paddingVertical: 12,
                    borderRadius: 12,
                    backgroundColor: type === t ? '#6366f1' : '#f1f5f9',
                    borderWidth: 2,
                    borderColor: type === t ? '#6366f1' : '#e2e8f0',
                    alignItems: 'center',
                  }}
                >
                  <Text style={{
                    fontSize: 13,
                    fontWeight: '700',
                    color: type === t ? '#ffffff' : '#1e293b',
                    textTransform: 'capitalize',
                  }}>
                    {t.replace('_', ' ')}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          {/* Reason */}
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
            <Text style={{ fontSize: 18, fontWeight: '700', color: '#1e293b', marginBottom: 12 }}>
              {t('doctor.reason')} ({t('doctor.optional')})
            </Text>
            <TextInput
              style={{
                backgroundColor: '#f8fafc',
                borderRadius: 12,
                padding: 14,
                fontSize: 15,
                borderWidth: 1,
                borderColor: '#e2e8f0',
                minHeight: 80,
                textAlignVertical: 'top',
              }}
              placeholder={t('doctor.enterReason')}
              value={reason}
              onChangeText={setReason}
              multiline
            />
          </View>

          {/* Notes */}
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
            <Text style={{ fontSize: 18, fontWeight: '700', color: '#1e293b', marginBottom: 12 }}>
              {t('doctor.notes')} ({t('doctor.optional')})
            </Text>
            <TextInput
              style={{
                backgroundColor: '#f8fafc',
                borderRadius: 12,
                padding: 14,
                fontSize: 15,
                borderWidth: 1,
                borderColor: '#e2e8f0',
                minHeight: 80,
                textAlignVertical: 'top',
              }}
              placeholder={t('doctor.enterNotes')}
              value={notes}
              onChangeText={setNotes}
              multiline
            />
          </View>

          {/* Book Button */}
          <Pressable
            onPress={handleBook}
            disabled={saving || !selectedTime}
            style={{
              backgroundColor: saving || !selectedTime ? '#94a3b8' : '#10b981',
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
                <MaterialIcons name="event" size={20} color="#ffffff" style={{ marginRight: 8 }} />
                <Text style={{ fontSize: 16, fontWeight: '700', color: '#ffffff' }}>
                  {t('doctor.bookAppointment')}
                </Text>
              </>
            )}
          </Pressable>
        </ScrollView>
      </View>

      <Sidebar
        visible={sidebarVisible}
        onClose={() => setSidebarVisible(false)}
        currentScreen="/(tabs)/book-appointment"
      />
    </SafeAreaView>
  );
}
