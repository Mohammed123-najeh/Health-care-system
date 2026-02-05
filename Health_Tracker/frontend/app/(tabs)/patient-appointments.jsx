import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  RefreshControl,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import appointmentService from '../services/appointmentService';
import Sidebar from '../components/Sidebar';

export default function PatientAppointments() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [filter, setFilter] = useState('all'); // all, pending, confirmed, cancelled, completed
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  useEffect(() => {
    loadAppointments();
  }, [filter]);

  const loadAppointments = async (pageNum = 1) => {
    try {
      if (pageNum === 1) {
        setLoading(true);
      }
      
      const params = {
        page: pageNum,
        per_page: 15,
      };
      
      if (filter !== 'all') {
        params.status = filter;
      }

      const response = await appointmentService.getAppointments(params);
      
      if (response.status === 'success') {
        const newAppointments = response.data?.appointments || [];
        const pagination = response.data?.pagination || {};
        
        if (pageNum === 1) {
          setAppointments(newAppointments);
        } else {
          setAppointments(prev => [...prev, ...newAppointments]);
        }
        
        setHasMore(pagination.current_page < pagination.last_page);
        setPage(pageNum);
      }
    } catch (error) {
      console.error('Failed to load appointments:', error);
      Alert.alert(t('common.error'), error.message || t('appointment.failedToLoad'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    setPage(1);
    await loadAppointments(1);
  };

  const loadMore = () => {
    if (!loading && hasMore) {
      loadAppointments(page + 1);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending':
        return '#f59e0b';
      case 'confirmed':
        return '#10b981';
      case 'cancelled':
        return '#ef4444';
      case 'completed':
        return '#6366f1';
      default:
        return '#64748b';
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
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const formatTime = (timeString) => {
    if (!timeString) return '';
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

  const filters = [
    { key: 'all', label: t('common.all') },
    { key: 'pending', label: t('appointment.status.pending') },
    { key: 'confirmed', label: t('appointment.status.confirmed') },
    { key: 'cancelled', label: t('appointment.status.cancelled') },
    { key: 'completed', label: t('appointment.status.completed') },
  ];

  if (loading && appointments.length === 0) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: '#f8fafc' }}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator size="large" color="#6366f1" />
          <Text style={{ marginTop: 16, color: '#64748b' }}>{t('common.loading')}</Text>
        </View>
      </SafeAreaView>
    );
  }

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
          {t('appointment.myAppointments')}
        </Text>
        <Text style={{ fontSize: 16, color: 'rgba(255, 255, 255, 0.9)' }}>
          {t('appointment.viewAllAppointments')}
        </Text>
      </View>

      {/* Main Content */}
      <View style={{ flex: 1, backgroundColor: '#f8fafc', borderTopLeftRadius: 32, borderTopRightRadius: 32, paddingTop: 24 }}>
        {/* Filter Tabs */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ marginBottom: 16, paddingHorizontal: 20 }}
          contentContainerStyle={{ paddingRight: 20 }}
        >
          {filters.map((filterItem) => (
            <Pressable
              key={filterItem.key}
              onPress={() => {
                setFilter(filterItem.key);
                setPage(1);
              }}
              style={{
                paddingHorizontal: 20,
                paddingVertical: 10,
                borderRadius: 20,
                backgroundColor: filter === filterItem.key ? '#6366f1' : '#ffffff',
                marginRight: 10,
                borderWidth: 1,
                borderColor: filter === filterItem.key ? '#6366f1' : '#e2e8f0',
              }}
            >
              <Text
                style={{
                  fontSize: 14,
                  fontWeight: '700',
                  color: filter === filterItem.key ? '#ffffff' : '#64748b',
                }}
              >
                {filterItem.label}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        {/* Appointments List */}
        <ScrollView
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: Math.max(insets.bottom, 20) + 100 }}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          onScroll={({ nativeEvent }) => {
            const { layoutMeasurement, contentOffset, contentSize } = nativeEvent;
            const paddingToBottom = 20;
            if (layoutMeasurement.height + contentOffset.y >= contentSize.height - paddingToBottom) {
              loadMore();
            }
          }}
          scrollEventThrottle={400}
        >
          {appointments.length === 0 ? (
            <View style={{
              backgroundColor: '#ffffff',
              borderRadius: 20,
              padding: 40,
              alignItems: 'center',
              marginTop: 40,
            }}>
              <MaterialIcons name="event-busy" size={64} color="#cbd5e1" />
              <Text style={{ fontSize: 18, fontWeight: '700', color: '#64748b', marginTop: 16, textAlign: 'center' }}>
                {t('appointment.noAppointments')}
              </Text>
              <Text style={{ fontSize: 14, color: '#94a3b8', marginTop: 8, textAlign: 'center' }}>
                {filter === 'all' 
                  ? t('appointment.noAppointmentsDesc')
                  : t('appointment.noAppointmentsForFilter')}
              </Text>
              {filter === 'all' && (
                <Pressable
                  onPress={() => router.push('/(tabs)/connect-to-doctor')}
                  style={{
                    marginTop: 24,
                    backgroundColor: '#6366f1',
                    paddingHorizontal: 24,
                    paddingVertical: 12,
                    borderRadius: 12,
                  }}
                >
                  <Text style={{ color: '#ffffff', fontWeight: '700', fontSize: 14 }}>
                    {t('appointment.bookAppointment')}
                  </Text>
                </Pressable>
              )}
            </View>
          ) : (
            <>
              {appointments.map((appointment) => {
                const status = appointment.status || 'pending';
                const statusColor = getStatusColor(status);
                
                return (
                  <Pressable
                    key={appointment.id}
                    onPress={() => router.push(`/(tabs)/appointment-detail?id=${appointment.id}`)}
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
                    {/* Status Badge */}
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                      <View style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        backgroundColor: `${statusColor}15`,
                        paddingHorizontal: 12,
                        paddingVertical: 6,
                        borderRadius: 12,
                      }}>
                        <MaterialIcons name={getStatusIcon(status)} size={16} color={statusColor} />
                        <Text style={{
                          fontSize: 12,
                          fontWeight: '700',
                          color: statusColor,
                          marginLeft: 6,
                        }}>
                          {getStatusText(status)}
                        </Text>
                      </View>
                      <MaterialIcons name="chevron-right" size={24} color="#cbd5e1" />
                    </View>

                    {/* Doctor Info */}
                    {appointment.doctor && (
                      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
                        <View style={{
                          width: 48,
                          height: 48,
                          borderRadius: 24,
                          backgroundColor: '#f1f5f9',
                          alignItems: 'center',
                          justifyContent: 'center',
                          marginRight: 12,
                        }}>
                          <MaterialIcons name="person" size={24} color="#6366f1" />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={{ fontSize: 16, fontWeight: '700', color: '#1e293b', marginBottom: 2 }}>
                            Dr. {appointment.doctor.first_name} {appointment.doctor.last_name}
                          </Text>
                          <Text style={{ fontSize: 12, color: '#64748b' }}>
                            {getTypeText(appointment.type)}
                          </Text>
                        </View>
                      </View>
                    )}

                    {/* Date and Time */}
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                      <MaterialIcons name="calendar-today" size={18} color="#64748b" style={{ marginRight: 8 }} />
                      <Text style={{ fontSize: 14, color: '#475569', marginRight: 16 }}>
                        {formatDate(appointment.appointment_date)}
                      </Text>
                      <MaterialIcons name="access-time" size={18} color="#64748b" style={{ marginRight: 8 }} />
                      <Text style={{ fontSize: 14, color: '#475569' }}>
                        {formatTime(appointment.appointment_time)}
                      </Text>
                    </View>

                    {/* Reason (if available) */}
                    {appointment.reason && (
                      <View style={{
                        backgroundColor: '#f8fafc',
                        borderRadius: 12,
                        padding: 12,
                        marginTop: 8,
                      }}>
                        <Text style={{ fontSize: 12, color: '#64748b', marginBottom: 4 }}>
                          {t('appointment.reason')}:
                        </Text>
                        <Text style={{ fontSize: 14, color: '#1e293b' }} numberOfLines={2}>
                          {appointment.reason}
                        </Text>
                      </View>
                    )}
                  </Pressable>
                );
              })}

              {/* Load More Indicator */}
              {hasMore && (
                <View style={{ alignItems: 'center', paddingVertical: 20 }}>
                  <ActivityIndicator size="small" color="#6366f1" />
                </View>
              )}
            </>
          )}
        </ScrollView>
      </View>

      <Sidebar
        visible={sidebarVisible}
        onClose={() => setSidebarVisible(false)}
        currentScreen="/(tabs)/patient-appointments"
      />
    </SafeAreaView>
  );
}
