import React, { useEffect, useState } from 'react';
import { View, Text, Pressable, ScrollView, RefreshControl, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import appointmentService from '../services/appointmentService';
import Sidebar from '../components/Sidebar';

export default function DoctorAppointments() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [filter, setFilter] = useState('upcoming'); // upcoming, all, past

  useEffect(() => {
    loadAppointments();
  }, [filter]);

  const loadAppointments = async () => {
    try {
      setLoading(true);
      const params = filter === 'upcoming' ? { upcoming_only: true } : {};
      const response = filter === 'upcoming' 
        ? await appointmentService.getUpcomingAppointments(params)
        : await appointmentService.getAppointments(params);
      if (response.status === 'success') {
        setAppointments(response.data?.appointments || []);
      }
    } catch (error) {
      console.error('Failed to load appointments:', error);
      Alert.alert('Error', 'Failed to load appointments. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadAppointments();
    setRefreshing(false);
  };

  const toggleSidebar = () => {
    setSidebarVisible(!sidebarVisible);
  };

  const handleConfirm = async (appointmentId) => {
    try {
      await appointmentService.confirmAppointment(appointmentId);
      Alert.alert('Success', 'Appointment confirmed');
      loadAppointments();
    } catch (error) {
      Alert.alert('Error', 'Failed to confirm appointment');
    }
  };

  const handleCancel = async (appointmentId) => {
    Alert.alert(
      'Cancel Appointment',
      'Are you sure you want to cancel this appointment?',
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Yes',
          style: 'destructive',
          onPress: async () => {
            try {
              await appointmentService.cancelAppointment(appointmentId, 'Cancelled by doctor');
              Alert.alert('Success', 'Appointment cancelled');
              loadAppointments();
            } catch (error) {
              Alert.alert('Error', 'Failed to cancel appointment');
            }
          }
        }
      ]
    );
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  };

  const formatTime = (timeString) => {
    if (!timeString) return '';
    const time = typeof timeString === 'string' ? timeString : timeString;
    return time.substring(0, 5);
  };

  const getStatusColor = (status) => {
    const colors = {
      pending: '#f59e0b',
      confirmed: '#10b981',
      completed: '#6366f1',
      cancelled: '#ef4444',
      no_show: '#94a3b8',
    };
    return colors[status] || '#64748b';
  };

  return (
    <SafeAreaView className="flex-1 bg-white" edges={['left', 'right', 'bottom']}>
      <StatusBar style="light" />
      <View className="absolute inset-0">
        <LinearGradient colors={['#3b82f6', '#2563eb']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1 }} />
      </View>

      {/* Header */}
      <View style={{ paddingHorizontal: 24, paddingTop: 20 + (insets.top || 0), paddingBottom: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <Pressable
            onPress={toggleSidebar}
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
          {t('doctor.appointments')}
        </Text>
        <Text style={{ fontSize: 14, color: 'rgba(255, 255, 255, 0.7)' }}>
          {t('doctor.manageAppointments')}
        </Text>
      </View>

      {/* Filter Tabs */}
      <View style={{ paddingHorizontal: 24, marginBottom: 16 }}>
        <View style={{ flexDirection: 'row', backgroundColor: 'rgba(255, 255, 255, 0.2)', borderRadius: 12, padding: 4 }}>
          {['upcoming', 'all'].map((f) => (
            <Pressable
              key={f}
              onPress={() => setFilter(f)}
              style={{
                flex: 1,
                paddingVertical: 10,
                borderRadius: 8,
                backgroundColor: filter === f ? '#ffffff' : 'transparent',
                alignItems: 'center',
              }}
            >
              <Text style={{
                fontSize: 14,
                fontWeight: '700',
                color: filter === f ? '#3b82f6' : 'rgba(255, 255, 255, 0.8)',
                textTransform: 'capitalize',
              }}>
                {f === 'upcoming' ? t('doctor.upcoming') : t('doctor.all')}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {/* Main Content */}
      <View style={{ flex: 1, backgroundColor: '#f8fafc', borderTopLeftRadius: 32, borderTopRightRadius: 32, paddingTop: 24 }}>
        {loading ? (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 60 }}>
            <ActivityIndicator size="large" color="#6366f1" />
            <Text style={{ color: '#64748b', marginTop: 16 }}>{t('doctor.loadingAppointments')}</Text>
          </View>
        ) : appointments.length === 0 ? (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 60, paddingHorizontal: 40 }}>
            <View style={{
              width: 120,
              height: 120,
              borderRadius: 60,
              backgroundColor: '#e2e8f0',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 24,
            }}>
              <MaterialIcons name="event" size={64} color="#94a3b8" />
            </View>
            <Text style={{ fontSize: 24, fontWeight: '800', color: '#1e293b', marginBottom: 8, textAlign: 'center' }}>
              {t('doctor.noAppointments')}
            </Text>
            <Text style={{ fontSize: 16, color: '#64748b', textAlign: 'center' }}>
              {filter === 'upcoming' ? t('doctor.noUpcomingAppointments') : t('doctor.noAppointmentsFound')}
            </Text>
          </View>
        ) : (
          <ScrollView
            contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: Math.max(insets.bottom, 20) + 100 }}
            showsVerticalScrollIndicator={false}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          >
            {appointments.map((appointment) => (
              <View
                key={appointment.id}
                style={{
                  backgroundColor: '#ffffff',
                  borderRadius: 20,
                  padding: 20,
                  marginBottom: 16,
                  shadowColor: '#000',
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.08,
                  shadowRadius: 8,
                  elevation: 3,
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'flex-start', marginBottom: 16 }}>
                  <View style={{
                    width: 56,
                    height: 56,
                    borderRadius: 28,
                    backgroundColor: '#dbeafe',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginRight: 16,
                  }}>
                    <MaterialIcons name="person" size={28} color="#3b82f6" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 18, fontWeight: '700', color: '#1e293b', marginBottom: 4 }}>
                      {appointment.patient?.first_name} {appointment.patient?.last_name}
                    </Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
                      <MaterialIcons name="event" size={16} color="#64748b" />
                      <Text style={{ fontSize: 14, color: '#64748b', marginLeft: 6 }}>
                        {formatDate(appointment.appointment_date)} at {formatTime(appointment.appointment_time)}
                      </Text>
                    </View>
                    {appointment.type && (
                      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                        <MaterialIcons name={appointment.type === 'video' ? 'videocam' : appointment.type === 'phone' ? 'phone' : 'location-on'} size={16} color="#64748b" />
                        <Text style={{ fontSize: 14, color: '#64748b', marginLeft: 6, textTransform: 'capitalize' }}>
                          {appointment.type.replace('_', ' ')}
                        </Text>
                      </View>
                    )}
                  </View>
                  <View style={{
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    borderRadius: 12,
                    backgroundColor: `${getStatusColor(appointment.status)}20`,
                  }}>
                    <Text style={{
                      fontSize: 12,
                      fontWeight: '700',
                      color: getStatusColor(appointment.status),
                      textTransform: 'capitalize',
                    }}>
                      {appointment.status.replace('_', ' ')}
                    </Text>
                  </View>
                </View>

                {appointment.reason && (
                  <View style={{ marginBottom: 16, padding: 12, backgroundColor: '#f1f5f9', borderRadius: 12 }}>
                    <Text style={{ fontSize: 12, fontWeight: '600', color: '#64748b', marginBottom: 4 }}>
                      Reason:
                    </Text>
                    <Text style={{ fontSize: 14, color: '#1e293b' }}>
                      {appointment.reason}
                    </Text>
                  </View>
                )}

                {appointment.status === 'pending' && (
                  <View style={{ flexDirection: 'row', gap: 12 }}>
                    <Pressable
                      onPress={() => handleConfirm(appointment.id)}
                      style={{
                        flex: 1,
                        backgroundColor: '#10b981',
                        borderRadius: 12,
                        padding: 12,
                        alignItems: 'center',
                      }}
                    >
                      <Text style={{ color: '#ffffff', fontWeight: '600', fontSize: 14 }}>
                        {t('doctor.confirm')}
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => handleCancel(appointment.id)}
                      style={{
                        flex: 1,
                        backgroundColor: '#ef4444',
                        borderRadius: 12,
                        padding: 12,
                        alignItems: 'center',
                      }}
                    >
                      <Text style={{ color: '#ffffff', fontWeight: '600', fontSize: 14 }}>
                        {t('doctor.cancel')}
                      </Text>
                    </Pressable>
                  </View>
                )}

                {appointment.status === 'confirmed' && (
                  <Pressable
                    onPress={() => router.push(`/(tabs)/doctor-appointment-detail?id=${appointment.id}`)}
                    style={{
                      backgroundColor: '#6366f1',
                      borderRadius: 12,
                      padding: 12,
                      alignItems: 'center',
                    }}
                  >
                    <Text style={{ color: '#ffffff', fontWeight: '600', fontSize: 14 }}>
                      {t('doctor.viewDetails')}
                    </Text>
                  </Pressable>
                )}
              </View>
            ))}
          </ScrollView>
        )}
      </View>

      <Sidebar
        visible={sidebarVisible}
        onClose={() => setSidebarVisible(false)}
        currentScreen="/(tabs)/doctor-appointments"
      />
    </SafeAreaView>
  );
}
