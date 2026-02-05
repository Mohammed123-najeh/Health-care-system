import React, { useEffect, useRef, useState } from 'react';
import { View, Text, Pressable, ScrollView, RefreshControl, ActivityIndicator } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import authService from '../services/authService';
import doctorService from '../services/doctorService';
import doctorConnectionService from '../services/doctorConnectionService';
import appointmentService from '../services/appointmentService';
import prescriptionService from '../services/prescriptionService';
import doctorMessageService from '../services/doctorMessageService';
import notificationService from '../services/notificationService';
import Sidebar from '../components/Sidebar';

export default function DoctorHome() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [userData, setUserData] = useState(null);
  const [doctorProfile, setDoctorProfile] = useState(null);
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [pendingRequestsCount, setPendingRequestsCount] = useState(0);
  const [stats, setStats] = useState({
    totalPatients: 0,
    upcomingAppointments: 0,
    pendingPrescriptions: 0,
    unreadMessages: 0,
  });
  const [upcomingAppointments, setUpcomingAppointments] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const pollingRef = useRef(null);

  useEffect(() => {
    loadDashboardData();

    // Lightweight polling so badges increase without app restart
    pollingRef.current = setInterval(() => {
      loadBadges({ silent: true });
    }, 12000);

    return () => {
      if (pollingRef.current) clearInterval(pollingRef.current);
    };
  }, []);

  const loadBadges = async ({ silent } = { silent: false }) => {
    try {
      const [conversationsRes, pendingRes, unreadNotifCount] = await Promise.all([
        doctorMessageService.getConversations(),
        doctorConnectionService.getPendingRequests(),
        notificationService.getUnreadCount(),
      ]);

      // Total unread messages across conversations
      if (conversationsRes?.status === 'success') {
        const conversations = Array.isArray(conversationsRes.data) ? conversationsRes.data : [];
        const unreadTotal = conversations.reduce((sum, c) => {
          const n = Number(c?.unread_count || 0);
          return sum + (Number.isFinite(n) ? n : 0);
        }, 0);
        setStats(prev => ({ ...prev, unreadMessages: unreadTotal }));
      }

      // Pending connection requests (doctor side)
      if (pendingRes?.status === 'success') {
        const total = Number(pendingRes?.data?.pagination?.total || 0);
        setPendingRequestsCount(Number.isFinite(total) ? total : 0);
      }

      setUnreadNotifications(Number(unreadNotifCount || 0) || 0);
    } catch (e) {
      // Best-effort; don't break dashboard
      if (!silent) {
        console.log('Could not load badges:', e?.message || e);
      }
    }
  };

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      const user = await authService.getCurrentUser();
      setUserData(user);

      // Load doctor profile
      try {
        const profileResponse = await doctorService.getProfile();
        if (profileResponse.status === 'success') {
          setDoctorProfile(profileResponse.data?.profile || profileResponse.data);
        }
      } catch (error) {
        console.log('Could not load doctor profile:', error);
      }

      // Load connected patients count
      try {
        const patientsResponse = await doctorConnectionService.getConnectedPatients({ per_page: 1 });
        if (patientsResponse.status === 'success') {
          setStats(prev => ({ ...prev, totalPatients: patientsResponse.data?.pagination?.total || 0 }));
        }
      } catch (error) {
        console.log('Could not load patients:', error);
      }

      // Load upcoming appointments
      try {
        const appointmentsResponse = await appointmentService.getUpcomingAppointments({ per_page: 5 });
        if (appointmentsResponse.status === 'success') {
          setUpcomingAppointments(appointmentsResponse.data?.appointments || []);
          setStats(prev => ({ ...prev, upcomingAppointments: appointmentsResponse.data?.pagination?.total || 0 }));
        }
      } catch (error) {
        console.log('Could not load appointments:', error);
      }

      // Load prescriptions count
      try {
        const prescriptionsResponse = await prescriptionService.getPrescriptions({ status: 'active', per_page: 1 });
        if (prescriptionsResponse.status === 'success') {
          setStats(prev => ({ ...prev, pendingPrescriptions: prescriptionsResponse.data?.pagination?.total || 0 }));
        }
      } catch (error) {
        console.log('Could not load prescriptions:', error);
      }

      // Load badges (messages + pending requests + notifications)
      await loadBadges({ silent: true });
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadDashboardData();
    setRefreshing(false);
  };

  const toggleSidebar = () => {
    setSidebarVisible(!sidebarVisible);
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return t('doctor.goodMorning');
    if (hour < 18) return t('doctor.goodAfternoon');
    return t('doctor.goodEvening');
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const formatTime = (timeString) => {
    if (!timeString) return '';
    const time = typeof timeString === 'string' ? timeString : timeString;
    return time.substring(0, 5); // HH:mm format
  };

  if (loading) {
    return (
      <SafeAreaView className="flex-1 bg-white" edges={['left', 'right', 'bottom']}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: insets.top }}>
          <ActivityIndicator size="large" color="#6366f1" />
          <Text style={{ color: '#64748b', marginTop: 16 }}>{t('doctor.loadingDashboard')}</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-white" edges={['left', 'right', 'bottom']}>
      <StatusBar style="light" />
      <View className="absolute inset-0">
        <LinearGradient colors={['#10b981', '#059669']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1 }} />
      </View>

      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#fff" />}
        contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 20) + 100 }}
      >
        {/* Header Section */}
        <View style={{ paddingHorizontal: 24, paddingTop: 20 + (insets.top || 0), paddingBottom: 32 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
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

            <Pressable
              onPress={() => router.push('/(tabs)/doctor-notifications')}
              style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                backgroundColor: 'rgba(255, 255, 255, 0.2)',
                alignItems: 'center',
                justifyContent: 'center',
                position: 'relative',
              }}
            >
              <MaterialIcons name="notifications" size={24} color="#ffffff" />
              {((unreadNotifications || 0) + (pendingRequestsCount || 0) + (stats.unreadMessages || 0)) > 0 && (
                <View
                  style={{
                    position: 'absolute',
                    top: 6,
                    right: 6,
                    minWidth: 18,
                    height: 18,
                    borderRadius: 9,
                    paddingHorizontal: 5,
                    backgroundColor: '#ef4444',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderWidth: 2,
                    borderColor: 'rgba(255, 255, 255, 0.85)',
                  }}
                >
                  <Text style={{ color: '#fff', fontSize: 10, fontWeight: '800' }}>
                    {Math.min((unreadNotifications || 0) + (pendingRequestsCount || 0) + (stats.unreadMessages || 0), 99)}
                    {(unreadNotifications || 0) + (pendingRequestsCount || 0) + (stats.unreadMessages || 0) > 99 ? '+' : ''}
                  </Text>
                </View>
              )}
            </Pressable>
          </View>

          <View style={{ marginBottom: 8 }}>
            <Text style={{ fontSize: 16, color: 'rgba(255, 255, 255, 0.8)', fontWeight: '600' }}>
              {getGreeting()} 👋
            </Text>
            <Text style={{ fontSize: 32, fontWeight: '800', color: '#ffffff', marginTop: 4 }}>
              Dr. {userData?.first_name || 'Doctor'}
            </Text>
            <Text style={{ fontSize: 14, color: 'rgba(255, 255, 255, 0.7)', marginTop: 4 }}>
              {doctorProfile?.verification_status === 'verified' 
                ? t('doctor.verifiedDoctor')
                : doctorProfile?.verification_status === 'pending'
                ? t('doctor.profileUnderVerification')
                : t('doctor.completeYourProfile')}
            </Text>
          </View>
        </View>

        {/* Main Content Cards */}
        <View style={{ flex: 1, backgroundColor: '#f8fafc', borderTopLeftRadius: 32, borderTopRightRadius: 32, paddingTop: 24 }}>
          {/* Stats Cards */}
          <View style={{ paddingHorizontal: 20, marginBottom: 24 }}>
            <Text style={{ fontSize: 20, fontWeight: '800', color: '#1e293b', marginBottom: 16 }}>
              {t('doctor.overview')}
            </Text>
            <View style={{ flexDirection: 'row', gap: 12, flexWrap: 'wrap' }}>
              <Pressable
                onPress={() => router.push('/(tabs)/doctor-patients')}
                style={{
                  flex: 1,
                  minWidth: '47%',
                  backgroundColor: '#ffffff',
                  borderRadius: 20,
                  padding: 20,
                  shadowColor: '#10b981',
                  shadowOffset: { width: 0, height: 4 },
                  shadowOpacity: 0.15,
                  shadowRadius: 12,
                  elevation: 5,
                }}
              >
                <View style={{
                  width: 48,
                  height: 48,
                  borderRadius: 24,
                  backgroundColor: '#d1fae5',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 12,
                }}>
                  <MaterialIcons name="people" size={24} color="#10b981" />
                </View>
                <Text style={{ fontSize: 28, fontWeight: '800', color: '#1e293b', marginBottom: 4 }}>
                  {stats.totalPatients}
                </Text>
                <Text style={{ fontSize: 12, color: '#64748b', fontWeight: '600' }}>
                  {t('doctor.patients')}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => router.push('/(tabs)/doctor-appointments')}
                style={{
                  flex: 1,
                  minWidth: '47%',
                  backgroundColor: '#ffffff',
                  borderRadius: 20,
                  padding: 20,
                  shadowColor: '#3b82f6',
                  shadowOffset: { width: 0, height: 4 },
                  shadowOpacity: 0.15,
                  shadowRadius: 12,
                  elevation: 5,
                }}
              >
                <View style={{
                  width: 48,
                  height: 48,
                  borderRadius: 24,
                  backgroundColor: '#dbeafe',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 12,
                }}>
                  <MaterialIcons name="event" size={24} color="#3b82f6" />
                </View>
                <Text style={{ fontSize: 28, fontWeight: '800', color: '#1e293b', marginBottom: 4 }}>
                  {stats.upcomingAppointments}
                </Text>
                <Text style={{ fontSize: 12, color: '#64748b', fontWeight: '600' }}>
                  {t('doctor.appointments')}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => router.push('/(tabs)/doctor-prescriptions')}
                style={{
                  flex: 1,
                  minWidth: '47%',
                  backgroundColor: '#ffffff',
                  borderRadius: 20,
                  padding: 20,
                  shadowColor: '#ec4899',
                  shadowOffset: { width: 0, height: 4 },
                  shadowOpacity: 0.15,
                  shadowRadius: 12,
                  elevation: 5,
                }}
              >
                <View style={{
                  width: 48,
                  height: 48,
                  borderRadius: 24,
                  backgroundColor: '#fce7f3',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 12,
                }}>
                  <MaterialIcons name="description" size={24} color="#ec4899" />
                </View>
                <Text style={{ fontSize: 28, fontWeight: '800', color: '#1e293b', marginBottom: 4 }}>
                  {stats.pendingPrescriptions}
                </Text>
                <Text style={{ fontSize: 12, color: '#64748b', fontWeight: '600' }}>
                  {t('doctor.prescriptions')}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => router.push('/(tabs)/doctor-messages')}
                style={{
                  flex: 1,
                  minWidth: '47%',
                  backgroundColor: '#ffffff',
                  borderRadius: 20,
                  padding: 20,
                  shadowColor: '#06b6d4',
                  shadowOffset: { width: 0, height: 4 },
                  shadowOpacity: 0.15,
                  shadowRadius: 12,
                  elevation: 5,
                }}
              >
                <View style={{
                  width: 48,
                  height: 48,
                  borderRadius: 24,
                  backgroundColor: '#cffafe',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 12,
                }}>
                  <MaterialIcons name="message" size={24} color="#06b6d4" />
                </View>
                <Text style={{ fontSize: 28, fontWeight: '800', color: '#1e293b', marginBottom: 4 }}>
                  {stats.unreadMessages}
                </Text>
                <Text style={{ fontSize: 12, color: '#64748b', fontWeight: '600' }}>
                  {t('doctor.messages')}
                </Text>
              </Pressable>
            </View>
          </View>

          {/* Quick Actions */}
          <View style={{ paddingHorizontal: 20, marginBottom: 24 }}>
            <Text style={{ fontSize: 20, fontWeight: '800', color: '#1e293b', marginBottom: 16 }}>
              {t('doctor.quickActions')}
            </Text>
            <View style={{ flexDirection: 'row', gap: 12, flexWrap: 'wrap' }}>
              <Pressable
                onPress={() => router.push('/(tabs)/doctor-medgemma')}
                style={{
                  flex: 1,
                  minWidth: '47%',
                  backgroundColor: '#0d9488',
                  borderRadius: 16,
                  padding: 18,
                  alignItems: 'center',
                  shadowColor: '#0d9488',
                  shadowOffset: { width: 0, height: 4 },
                  shadowOpacity: 0.3,
                  shadowRadius: 12,
                  elevation: 5,
                }}
              >
                <MaterialIcons name="psychology" size={28} color="#ffffff" />
                <Text style={{ fontSize: 13, fontWeight: '700', color: '#ffffff', marginTop: 8, textAlign: 'center' }}>
                  {t('doctor.medgemma')}
                </Text>
                <Text style={{ fontSize: 11, color: 'rgba(255,255,255,0.9)', marginTop: 2, textAlign: 'center' }}>
                  {t('doctor.diagnosisAssistant')}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => router.push('/(tabs)/doctor-patients')}
                style={{
                  flex: 1,
                  minWidth: '47%',
                  backgroundColor: '#10b981',
                  borderRadius: 16,
                  padding: 18,
                  alignItems: 'center',
                  shadowColor: '#10b981',
                  shadowOffset: { width: 0, height: 4 },
                  shadowOpacity: 0.3,
                  shadowRadius: 12,
                  elevation: 5,
                }}
              >
                <MaterialIcons name="person-add" size={28} color="#ffffff" />
                <Text style={{ fontSize: 13, fontWeight: '700', color: '#ffffff', marginTop: 8, textAlign: 'center' }}>
                  {t('doctor.addPatient')}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => router.push('/(tabs)/doctor-appointments')}
                style={{
                  flex: 1,
                  minWidth: '47%',
                  backgroundColor: '#ffffff',
                  borderRadius: 16,
                  padding: 18,
                  alignItems: 'center',
                  borderWidth: 2,
                  borderColor: '#e2e8f0',
                }}
              >
                <MaterialIcons name="calendar-today" size={28} color="#3b82f6" />
                <Text style={{ fontSize: 13, fontWeight: '700', color: '#3b82f6', marginTop: 8, textAlign: 'center' }}>
                  {t('doctor.viewSchedule')}
                </Text>
              </Pressable>
            </View>
          </View>

          {/* Upcoming Appointments */}
          {upcomingAppointments.length > 0 && (
            <View style={{ paddingHorizontal: 20, marginBottom: 24 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                <Text style={{ fontSize: 20, fontWeight: '800', color: '#1e293b' }}>
                  {t('doctor.upcomingAppointments')}
                </Text>
                <Pressable onPress={() => router.push('/(tabs)/doctor-appointments')}>
                  <Text style={{ fontSize: 14, fontWeight: '600', color: '#6366f1' }}>
                    {t('doctor.viewAll')}
                  </Text>
                </Pressable>
              </View>

              {upcomingAppointments.slice(0, 3).map((appointment) => (
                <Pressable
                  key={appointment.id}
                  onPress={() => router.push(`/(tabs)/doctor-appointment-detail?id=${appointment.id}`)}
                  style={{
                    backgroundColor: '#ffffff',
                    borderRadius: 16,
                    padding: 16,
                    marginBottom: 12,
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: 2 },
                    shadowOpacity: 0.08,
                    shadowRadius: 8,
                    elevation: 3,
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                      <View style={{
                        width: 48,
                        height: 48,
                        borderRadius: 24,
                        backgroundColor: '#dbeafe',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginRight: 12,
                      }}>
                        <MaterialIcons name="person" size={24} color="#3b82f6" />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 16, fontWeight: '700', color: '#1e293b', marginBottom: 2 }}>
                          {appointment.patient?.first_name} {appointment.patient?.last_name}
                        </Text>
                        <Text style={{ fontSize: 13, color: '#64748b' }}>
                          {formatDate(appointment.appointment_date)} at {formatTime(appointment.appointment_time)}
                        </Text>
                      </View>
                    </View>
                    <View style={{
                      paddingHorizontal: 12,
                      paddingVertical: 6,
                      borderRadius: 12,
                      backgroundColor: appointment.status === 'confirmed' ? '#d1fae5' : '#fef3c7',
                    }}>
                      <Text style={{
                        fontSize: 12,
                        fontWeight: '700',
                        color: appointment.status === 'confirmed' ? '#10b981' : '#f59e0b',
                        textTransform: 'capitalize',
                      }}>
                        {appointment.status}
                      </Text>
                    </View>
                  </View>
                </Pressable>
              ))}
            </View>
          )}

          {/* Profile Completion Reminder */}
          {doctorProfile?.verification_status !== 'verified' && (
            <View style={{ paddingHorizontal: 20, marginBottom: 24 }}>
              <LinearGradient
                colors={['#f59e0b', '#d97706']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={{
                  borderRadius: 20,
                  padding: 24,
                  shadowColor: '#f59e0b',
                  shadowOffset: { width: 0, height: 8 },
                  shadowOpacity: 0.3,
                  shadowRadius: 16,
                  elevation: 8,
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
                  <View style={{
                    width: 48,
                    height: 48,
                    borderRadius: 24,
                    backgroundColor: 'rgba(255, 255, 255, 0.2)',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginRight: 16,
                  }}>
                    <MaterialIcons name="info" size={24} color="#ffffff" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 18, fontWeight: '800', color: '#ffffff', marginBottom: 8 }}>
                      {t('doctor.profileVerification')}
                    </Text>
                    <Text style={{ fontSize: 14, color: 'rgba(255, 255, 255, 0.9)', lineHeight: 20, marginBottom: 12 }}>
                      {doctorProfile?.verification_status === 'pending'
                        ? t('doctor.profileUnderReview')
                        : t('doctor.completeProfileToStart')}
                    </Text>
                    <Pressable
                      onPress={() => router.push('/(tabs)/doctor-profile')}
                      style={{ backgroundColor: '#ffffff', borderRadius: 12, padding: 12, alignItems: 'center', marginTop: 8 }}
                    >
                      <Text style={{ color: '#f59e0b', fontWeight: '600', fontSize: 14 }}>
                        {doctorProfile ? t('doctor.viewProfile') : t('doctor.completeProfile')}
                      </Text>
                    </Pressable>
                  </View>
                </View>
              </LinearGradient>
            </View>
          )}
        </View>
      </ScrollView>

      <Sidebar
        visible={sidebarVisible}
        onClose={() => setSidebarVisible(false)}
        currentScreen="/(tabs)/doctor-home"
      />
    </SafeAreaView>
  );
}
