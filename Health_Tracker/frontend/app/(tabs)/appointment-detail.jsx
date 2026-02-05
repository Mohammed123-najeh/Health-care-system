import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Alert,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import appointmentService from '../services/appointmentService';
import Sidebar from '../components/Sidebar';

export default function AppointmentDetail() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams();
  const insets = useSafeAreaInsets();
  const [appointment, setAppointment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [sidebarVisible, setSidebarVisible] = useState(false);

  useEffect(() => {
    if (id) {
      loadAppointment();
    }
  }, [id]);

  const loadAppointment = async () => {
    try {
      setLoading(true);
      const response = await appointmentService.getAppointment(id);
      if (response.status === 'success') {
        setAppointment(response.data);
      } else {
        Alert.alert(t('common.error'), t('appointment.notFound'));
        router.back();
      }
    } catch (error) {
      console.error('Failed to load appointment:', error);
      Alert.alert(t('common.error'), error.message || t('appointment.failedToLoad'));
      router.back();
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleCancel = () => {
    Alert.alert(
      t('appointment.cancelAppointment'),
      t('appointment.cancelConfirm'),
      [
        { text: t('common.no'), style: 'cancel' },
        {
          text: t('common.yes'),
          style: 'destructive',
          onPress: async () => {
            try {
              setCancelling(true);
              await appointmentService.cancelAppointment(id, 'Cancelled by patient');
              Alert.alert(t('common.success'), t('appointment.cancelledSuccessfully'), [
                { text: t('common.ok'), onPress: () => loadAppointment() },
              ]);
            } catch (error) {
              console.error('Failed to cancel appointment:', error);
              Alert.alert(t('common.error'), error.message || t('appointment.failedToCancel'));
            } finally {
              setCancelling(false);
            }
          },
        },
      ]
    );
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending':
        return '#f59e0b'; // Orange
      case 'confirmed':
        return '#10b981'; // Green
      case 'cancelled':
        return '#ef4444'; // Red
      case 'completed':
        return '#6366f1'; // Blue
      default:
        return '#64748b'; // Gray
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'pending':
        return 'schedule';
      case 'confirmed':
        return 'check-circle';
      case 'cancelled':
        return 'cancel';
      case 'completed':
        return 'done-all';
      default:
        return 'help';
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'pending':
        return t('appointment.status.pending');
      case 'confirmed':
        return t('appointment.status.confirmed');
      case 'cancelled':
        return t('appointment.status.cancelled');
      case 'completed':
        return t('appointment.status.completed');
      default:
        return status;
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const formatTime = (timeString) => {
    if (!timeString) return '';
    // Handle both "HH:mm" and "HH:mm:ss" formats
    const time = timeString.split(':');
    const hours = parseInt(time[0]);
    const minutes = time[1];
    const ampm = hours >= 12 ? 'PM' : 'AM';
    const displayHours = hours % 12 || 12;
    return `${displayHours}:${minutes} ${ampm}`;
  };

  const getTypeText = (type) => {
    switch (type) {
      case 'in_person':
        return t('appointment.type.inPerson');
      case 'video':
        return t('appointment.type.video');
      case 'phone':
        return t('appointment.type.phone');
      default:
        return type;
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: '#f8fafc' }}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator size="large" color="#6366f1" />
          <Text style={{ marginTop: 16, color: '#64748b' }}>{t('common.loading')}</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!appointment) {
    return null;
  }

  const status = appointment.status || 'pending';
  const statusColor = getStatusColor(status);
  const canCancel = status === 'pending' || status === 'confirmed';

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#f8fafc' }} edges={['left', 'right', 'bottom']}>
      <StatusBar style="light" />
      
      {/* Header */}
      <View style={{ position: 'absolute', inset: 0 }}>
        <LinearGradient colors={['#6366f1', '#8b5cf6']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1 }} />
      </View>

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
          {t('appointment.details')}
        </Text>
      </View>

      {/* Main Content */}
      <View style={{ flex: 1, backgroundColor: '#f8fafc', borderTopLeftRadius: 32, borderTopRightRadius: 32, paddingTop: 24 }}>
        <ScrollView
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: Math.max(insets.bottom, 20) + 100 }}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={loadAppointment} />
          }
        >
          {/* Status Card */}
          <View style={{
            backgroundColor: '#ffffff',
            borderRadius: 20,
            padding: 24,
            marginBottom: 16,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.08,
            shadowRadius: 8,
            elevation: 3,
            alignItems: 'center',
          }}>
            <View style={{
              width: 80,
              height: 80,
              borderRadius: 40,
              backgroundColor: `${statusColor}15`,
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 16,
            }}>
              <MaterialIcons name={getStatusIcon(status)} size={40} color={statusColor} />
            </View>
            <Text style={{ fontSize: 24, fontWeight: '800', color: '#1e293b', marginBottom: 8 }}>
              {getStatusText(status)}
            </Text>
            <Text style={{ fontSize: 14, color: '#64748b', textAlign: 'center' }}>
              {status === 'pending' && t('appointment.waitingForDoctor')}
              {status === 'confirmed' && t('appointment.confirmedByDoctor')}
              {status === 'cancelled' && t('appointment.appointmentCancelled')}
              {status === 'completed' && t('appointment.appointmentCompleted')}
            </Text>
          </View>

          {/* Doctor Information */}
          {appointment.doctor && (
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
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
                <MaterialIcons name="person" size={24} color="#6366f1" />
                <Text style={{ fontSize: 18, fontWeight: '700', color: '#1e293b', marginLeft: 12 }}>
                  {t('appointment.doctor')}
                </Text>
              </View>
              <Text style={{ fontSize: 16, fontWeight: '600', color: '#1e293b', marginBottom: 4 }}>
                Dr. {appointment.doctor.first_name} {appointment.doctor.last_name}
              </Text>
              {appointment.doctor.email && (
                <Text style={{ fontSize: 14, color: '#64748b', marginTop: 4 }}>
                  {appointment.doctor.email}
                </Text>
              )}
            </View>
          )}

          {/* Appointment Details */}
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
              {t('appointment.appointmentDetails')}
            </Text>

            {/* Date */}
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
              <MaterialIcons name="calendar-today" size={20} color="#6366f1" style={{ marginRight: 12 }} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 12, color: '#64748b', marginBottom: 4 }}>{t('appointment.date')}</Text>
                <Text style={{ fontSize: 16, fontWeight: '600', color: '#1e293b' }}>
                  {formatDate(appointment.appointment_date)}
                </Text>
              </View>
            </View>

            {/* Time */}
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
              <MaterialIcons name="access-time" size={20} color="#6366f1" style={{ marginRight: 12 }} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 12, color: '#64748b', marginBottom: 4 }}>{t('appointment.time')}</Text>
                <Text style={{ fontSize: 16, fontWeight: '600', color: '#1e293b' }}>
                  {formatTime(appointment.appointment_time)}
                </Text>
                {appointment.duration && (
                  <Text style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>
                    {t('appointment.duration')}: {appointment.duration} {t('appointment.minutes')}
                  </Text>
                )}
              </View>
            </View>

            {/* Type */}
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
              <MaterialIcons name="video-call" size={20} color="#6366f1" style={{ marginRight: 12 }} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 12, color: '#64748b', marginBottom: 4 }}>{t('appointment.type.label')}</Text>
                <Text style={{ fontSize: 16, fontWeight: '600', color: '#1e293b' }}>
                  {getTypeText(appointment.type)}
                </Text>
              </View>
            </View>
          </View>

          {/* Reason */}
          {appointment.reason && (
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
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
                <MaterialIcons name="info" size={20} color="#6366f1" />
                <Text style={{ fontSize: 18, fontWeight: '700', color: '#1e293b', marginLeft: 12 }}>
                  {t('appointment.reason')}
                </Text>
              </View>
              <Text style={{ fontSize: 15, color: '#475569', lineHeight: 22 }}>
                {appointment.reason}
              </Text>
            </View>
          )}

          {/* Notes */}
          {appointment.notes && (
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
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
                <MaterialIcons name="notes" size={20} color="#6366f1" />
                <Text style={{ fontSize: 18, fontWeight: '700', color: '#1e293b', marginLeft: 12 }}>
                  {t('appointment.notes')}
                </Text>
              </View>
              <Text style={{ fontSize: 15, color: '#475569', lineHeight: 22 }}>
                {appointment.notes}
              </Text>
            </View>
          )}

          {/* Cancellation Info */}
          {appointment.status === 'cancelled' && appointment.cancellation_reason && (
            <View style={{
              backgroundColor: '#fef2f2',
              borderRadius: 20,
              padding: 20,
              marginBottom: 16,
              borderWidth: 1,
              borderColor: '#fecaca',
            }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
                <MaterialIcons name="cancel" size={20} color="#ef4444" />
                <Text style={{ fontSize: 18, fontWeight: '700', color: '#991b1b', marginLeft: 12 }}>
                  {t('appointment.cancellationReason')}
                </Text>
              </View>
              <Text style={{ fontSize: 15, color: '#7f1d1d', lineHeight: 22 }}>
                {appointment.cancellation_reason}
              </Text>
              {appointment.cancelled_at && (
                <Text style={{ fontSize: 12, color: '#991b1b', marginTop: 8 }}>
                  {t('appointment.cancelledOn')}: {formatDate(appointment.cancelled_at)}
                </Text>
              )}
            </View>
          )}

          {/* Cancel Button */}
          {canCancel && (
            <Pressable
              onPress={handleCancel}
              disabled={cancelling}
              style={{
                backgroundColor: cancelling ? '#94a3b8' : '#ef4444',
                paddingVertical: 16,
                borderRadius: 16,
                alignItems: 'center',
                justifyContent: 'center',
                flexDirection: 'row',
                marginBottom: 24,
              }}
            >
              {cancelling ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <>
                  <MaterialIcons name="cancel" size={20} color="#ffffff" style={{ marginRight: 8 }} />
                  <Text style={{ fontSize: 16, fontWeight: '700', color: '#ffffff' }}>
                    {t('appointment.cancelAppointment')}
                  </Text>
                </>
              )}
            </Pressable>
          )}
        </ScrollView>
      </View>

      <Sidebar
        visible={sidebarVisible}
        onClose={() => setSidebarVisible(false)}
        currentScreen="/(tabs)/appointment-detail"
      />
    </SafeAreaView>
  );
}
