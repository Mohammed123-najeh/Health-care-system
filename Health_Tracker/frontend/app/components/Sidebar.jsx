import React, { useEffect, useMemo, useRef, useState, memo } from 'react';
import {
  View,
  Text,
  Pressable,
  Animated,
  Dimensions,
  Alert,
  TouchableWithoutFeedback,
  ScrollView,
  BackHandler,
  Platform,
  Image,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import authService from '../services/authService';
import labReportService from '../services/labReportService';
import doctorMessageService from '../services/doctorMessageService';
import doctorConnectionService from '../services/doctorConnectionService';
import notificationService from '../services/notificationService';

const { width, height } = Dimensions.get('window');
const SIDEBAR_WIDTH = Math.min(width * 0.86, 380);

// utils
const hexToRgba = (hex, alpha = 1) => {
  const clean = hex.replace('#', '');
  const bigint = parseInt(clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean, 16);
  const r = (bigint >> 16) & 255;
  const g = (bigint >> 8) & 255;
  const b = bigint & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};
const shadowStyle = (color = '#000', elevation = 8, opacity = 0.12, radius = 16, offsetY = 8) => ({
  shadowColor: color,
  shadowOffset: { width: 0, height: offsetY },
  shadowOpacity: opacity,
  shadowRadius: radius,
  elevation,
});

// Modern NavItem with animations
const NavItem = memo(function NavItem({ item, active, onPress, index }) {
  const scaleAnim = useRef(new Animated.Value(0)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 1,
        delay: index * 30,
        useNativeDriver: true,
        tension: 80,
        friction: 8,
      }),
      Animated.timing(opacityAnim, {
        toValue: 1,
        delay: index * 30,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const baseBg = active ? hexToRgba(item.color, 0.12) : '#ffffff';
  const baseBorder = active ? hexToRgba(item.color, 0.4) : '#e5e7eb';
  const iconColor = active ? item.color : '#64748b';
  const titleColor = active ? item.color : '#1e293b';

  return (
    <Animated.View
      style={{
        opacity: opacityAnim,
        transform: [{ scale: scaleAnim }],
      }}
    >
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityState={{ selected: !!active }}
        style={({ pressed }) => [
          {
            flexDirection: 'row',
            alignItems: 'center',
            paddingVertical: 14,
            paddingHorizontal: 16,
            borderRadius: 16,
            backgroundColor: pressed 
              ? (active ? hexToRgba(item.color, 0.16) : hexToRgba('#000', 0.04))
              : baseBg,
            borderWidth: active ? 1.5 : 1,
            borderColor: baseBorder,
            marginBottom: 8,
          },
          active ? shadowStyle(item.color, 4, 0.15, 10, 3) : null,
          { transform: [{ scale: pressed ? 0.97 : 1 }] },
        ]}
      >
        <View
          style={[
            {
              width: 42,
              height: 42,
              borderRadius: 12,
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: 14,
              backgroundColor: active ? hexToRgba(item.color, 0.15) : '#f1f5f9',
            },
            active ? shadowStyle(item.color, 2, 0.2, 6, 2) : null,
          ]}
        >
          <MaterialIcons name={item.icon} size={22} color={iconColor} />
        </View>

        <View style={{ flex: 1 }}>
          <Text 
            numberOfLines={1} 
            style={{ 
              fontSize: 16, 
              fontWeight: active ? '700' : '600', 
              color: titleColor,
              letterSpacing: -0.2,
            }}
          >
            {item.title}
          </Text>
        </View>

        {!!item.badge && item.badge > 0 && (
          <View
            style={{
              minWidth: 20,
              height: 20,
              borderRadius: 10,
              paddingHorizontal: 6,
              backgroundColor: '#ef4444',
              alignItems: 'center',
              justifyContent: 'center',
              marginLeft: 8,
            }}
          >
            <Text style={{ color: '#fff', fontSize: 11, fontWeight: '800' }}>
              {item.badge > 99 ? '99+' : item.badge}
            </Text>
          </View>
        )}

        {active && (
          <View style={{ 
            width: 8, 
            height: 8, 
            borderRadius: 4, 
            backgroundColor: item.color,
            marginLeft: 8,
            ...shadowStyle(item.color, 2, 0.5, 4, 1),
          }} />
        )}
      </Pressable>
    </Animated.View>
  );
});

// main
export default function Sidebar({ visible, onClose, currentScreen }) {
  const { t } = useTranslation();
  const [userData, setUserData] = useState(null);
  const [reportStats, setReportStats] = useState(null);
  const [doctorBadges, setDoctorBadges] = useState({ messages: 0, pendingRequests: 0, notifications: 0 });

  const slideAnim = useRef(new Animated.Value(-SIDEBAR_WIDTH)).current;
  const backdropOpacity = useRef(new Animated.Value(0)).current;
  const headerScale = useRef(new Animated.Value(0.95)).current;
  const insets = useSafeAreaInsets();

  useEffect(() => {
    (async () => {
      try {
        const user = await authService.getCurrentUser();
        setUserData(user);
      } catch {}
      try {
        const res = await labReportService.getStats();
        if (res?.status === 'success') setReportStats(res.data);
      } catch {}
    })();
  }, []);

  // Load doctor badge counts when opening sidebar (best-effort)
  useEffect(() => {
    const loadDoctorBadges = async () => {
      if (!visible) return;
      if (userData?.role !== 'doctor') return;
      try {
        const [conversationsRes, pendingRes, unreadNotifCount] = await Promise.all([
          doctorMessageService.getConversations(),
          doctorConnectionService.getPendingRequests(),
          notificationService.getUnreadCount(),
        ]);

        const conversations =
          conversationsRes?.status === 'success' && Array.isArray(conversationsRes.data) ? conversationsRes.data : [];
        const unreadMessages = conversations.reduce((sum, c) => {
          const n = Number(c?.unread_count || 0);
          return sum + (Number.isFinite(n) ? n : 0);
        }, 0);

        const pendingTotal = Number(pendingRes?.data?.pagination?.total || 0);
        const pendingRequests = Number.isFinite(pendingTotal) ? pendingTotal : 0;

        setDoctorBadges({
          messages: unreadMessages,
          pendingRequests,
          notifications: Number(unreadNotifCount || 0) || 0,
        });
      } catch {}
    };

    loadDoctorBadges();
  }, [visible, userData?.role]);

  useEffect(() => {
    const handler = () => {
      if (visible) {
        onClose?.();
        return true;
      }
      return false;
    };
    if (Platform.OS === 'android') {
      const sub = BackHandler.addEventListener('hardwareBackPress', handler);
      return () => sub.remove();
    }
  }, [visible, onClose]);

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(slideAnim, {
          toValue: 0,
          tension: 80,
          friction: 10,
          useNativeDriver: true,
        }),
        Animated.timing(backdropOpacity, {
          toValue: 1,
          duration: 280,
          useNativeDriver: true,
        }),
        Animated.spring(headerScale, {
          toValue: 1,
          delay: 100,
          tension: 100,
          friction: 8,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: -SIDEBAR_WIDTH,
          duration: 240,
          useNativeDriver: true,
        }),
        Animated.timing(backdropOpacity, {
          toValue: 0,
          duration: 240,
          useNativeDriver: true,
        }),
        Animated.timing(headerScale, {
          toValue: 0.95,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible, slideAnim, backdropOpacity, headerScale]);

  const handleLogout = () => {
    Alert.alert(t('sidebar.logout'), t('sidebar.logoutConfirm'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('sidebar.logout'),
        style: 'destructive',
        onPress: async () => {
          try {
            await authService.logout();
          } catch {}
          router.replace('/welcome_page');
        },
      },
    ]);
  };

  // Navigation items grouped by sections - role-aware
  const navigationSections = useMemo(
    () => {
      const isDoctor = userData?.role === 'doctor';
      
      if (isDoctor) {
        // Doctor-specific menu
        return [
          {
            id: 'main',
            title: null,
            items: [
              { id: 'dashboard', title: t('sidebar.dashboard'), icon: 'dashboard', screen: '/(tabs)/doctor-home', color: '#6366f1' },
              { id: 'medgemma', title: t('doctor.medgemma'), icon: 'psychology', screen: '/(tabs)/doctor-medgemma', color: '#0d9488' },
              { id: 'patients', title: t('sidebar.myPatients'), icon: 'people', screen: '/(tabs)/doctor-patients', color: '#10b981', badge: doctorBadges.pendingRequests },
              { id: 'appointments', title: t('sidebar.appointments'), icon: 'event', screen: '/(tabs)/doctor-appointments', color: '#3b82f6' },
              { id: 'prescriptions', title: t('sidebar.prescriptions'), icon: 'description', screen: '/(tabs)/doctor-prescriptions', color: '#ec4899' },
              { id: 'messages', title: t('sidebar.messages'), icon: 'message', screen: '/(tabs)/doctor-messages', color: '#06b6d4', badge: doctorBadges.messages },
            ],
          },
          {
            id: 'account',
            title: t('sidebar.account'),
            items: [
              userData?.role === 'admin' ? { id: 'admin', title: t('sidebar.admin'), icon: 'admin-panel-settings', screen: '/(admin)/dashboard', color: '#6366f1' } : null,
              { id: 'profile', title: t('sidebar.myProfile'), icon: 'person', screen: '/(tabs)/doctor-profile', color: '#8b5cf6' },
              { id: 'notifications', title: t('sidebar.notifications'), icon: 'notifications', screen: '/(tabs)/doctor-notifications', color: '#06b6d4', badge: doctorBadges.notifications },
              { id: 'settings', title: t('sidebar.settings'), icon: 'settings', screen: '/(tabs)/settings', color: '#f59e0b' },
            ].filter(Boolean),
          },
        ];
      } else {
        // Patient/user menu (existing)
        return [
          {
            id: 'main',
            title: null,
            items: [
              { id: 'dashboard', title: t('sidebar.dashboard'), icon: 'dashboard', screen: '/(tabs)/home', color: '#6366f1' },
              { id: 'reports', title: t('sidebar.reports'), icon: 'assignment', screen: '/(tabs)/reports', color: '#10b981' },
              { id: 'medications', title: t('sidebar.medications'), icon: 'medication', screen: '/(tabs)/medications', color: '#ec4899' },
            ],
          },
          {
            id: 'health',
            title: t('sidebar.healthServices'),
            items: [
              { id: 'ai-doctor', title: t('sidebar.aiDoctor'), icon: 'medical-services', screen: '/(tabs)/dr-gemini', color: '#009688' },
              { id: 'connect-doctor', title: t('sidebar.connectDoctor'), icon: 'person-add', screen: '/(tabs)/connect-to-doctor', color: '#6366f1' },
              { id: 'appointments', title: t('sidebar.appointments'), icon: 'event', screen: '/(tabs)/patient-appointments', color: '#3b82f6' },
              { id: 'doctor-visit', title: t('sidebar.doctorVisit'), icon: 'record-voice-over', screen: '/(tabs)/doctor-visit', color: '#8b5cf6' },
              { id: 'emergency', title: t('sidebar.emergency'), icon: 'emergency', screen: '/(tabs)/emergency', color: '#ef4444' },
              { id: 'quick-risk', title: t('sidebar.quickRisk'), icon: 'local-hospital', screen: '/(tabs)/quick-risk', color: '#dc2626' },
            ],
          },
          {
            id: 'account',
            title: t('sidebar.account'),
            items: [
              userData?.role === 'admin' ? { id: 'admin', title: t('sidebar.admin'), icon: 'admin-panel-settings', screen: '/(admin)/dashboard', color: '#6366f1' } : null,
              { id: 'profile', title: t('sidebar.profile'), icon: 'person', screen: '/(tabs)/profile', color: '#8b5cf6' },
              { id: 'notifications', title: t('sidebar.notifications'), icon: 'notifications', screen: '/(tabs)/notifications', color: '#06b6d4' },
              { id: 'settings', title: t('sidebar.settings'), icon: 'settings', screen: '/(tabs)/settings', color: '#f59e0b' },
            ].filter(Boolean),
          },
        ];
      }
    },
    [t, userData?.role, doctorBadges.messages, doctorBadges.pendingRequests, doctorBadges.notifications]
  );

  const handleNavigation = (screen) => {
    onClose?.();
    if (screen !== currentScreen) router.push(screen);
  };

  if (!visible) return null;

  let itemIndex = 0;

  return (
    <>
      {/* Backdrop */}
      <Animated.View
        pointerEvents={visible ? 'auto' : 'none'}
        style={{
          position: 'absolute',
          inset: 0,
          backgroundColor: 'rgba(0,0,0,0.6)',
          opacity: backdropOpacity,
        }}
      >
        <TouchableWithoutFeedback onPress={onClose}>
          <View style={{ flex: 1 }} />
        </TouchableWithoutFeedback>
      </Animated.View>

      {/* Drawer */}
      <Animated.View
        style={[
          {
            position: 'absolute',
            top: 0,
            left: 0,
            width: SIDEBAR_WIDTH,
            height: height,
            backgroundColor: '#ffffff',
            transform: [{ translateX: slideAnim }],
          },
          shadowStyle('#000', 24, 0.25, 32, 16),
        ]}
      >
        <SafeAreaView style={{ flex: 1 }} edges={['top', 'left']}>
          {/* Header */}
          <Animated.View
            style={{
              transform: [{ scale: headerScale }],
            }}
          >
            <LinearGradient
              colors={['#4f46e5', '#7c3aed', '#a855f7']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{
                paddingTop: 12,
                paddingBottom: 24,
                paddingHorizontal: 20,
                borderBottomLeftRadius: 24,
                borderBottomRightRadius: 24,
                overflow: 'hidden',
              }}
            >
              <View style={{ alignItems: 'flex-end', marginBottom: 8 }}>
                <Pressable
                  accessibilityLabel="Close menu"
                  onPress={onClose}
                  style={({ pressed }) => [
                    {
                      width: 40,
                      height: 40,
                      borderRadius: 20,
                      backgroundColor: hexToRgba('#ffffff', 0.2),
                      alignItems: 'center',
                      justifyContent: 'center',
                    },
                    { transform: [{ scale: pressed ? 0.9 : 1 }] },
                  ]}
                >
                  <MaterialIcons name="close" size={22} color="#fff" />
                </Pressable>
              </View>

              <View style={{ alignItems: 'center' }}>
                {userData?.profile_picture ? (
                  <View
                    style={{
                      ...shadowStyle('#000', 8, 0.3, 16, 4),
                    }}
                  >
                    <Image
                      source={{ uri: userData.profile_picture }}
                      style={{
                        width: 96,
                        height: 96,
                        borderRadius: 48,
                        borderWidth: 4,
                        borderColor: hexToRgba('#ffffff', 0.4),
                      }}
                    />
                  </View>
                ) : (
                  <View
                    style={{
                      width: 96,
                      height: 96,
                      borderRadius: 48,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: hexToRgba('#ffffff', 0.2),
                      borderWidth: 4,
                      borderColor: hexToRgba('#ffffff', 0.4),
                      ...shadowStyle('#000', 8, 0.3, 16, 4),
                    }}
                  >
                    <MaterialIcons name="person" size={44} color="#fff" />
                  </View>
                )}

                <Text
                  style={{
                    color: '#fff',
                    fontSize: 22,
                    fontWeight: '800',
                    marginTop: 14,
                    letterSpacing: -0.3,
                  }}
                >
                  {userData?.role === 'doctor' ? 'Dr. ' : ''}{userData?.first_name || t('sidebar.user')} {userData?.last_name || ''}
                </Text>
                {userData?.role === 'doctor' && (
                  <View style={{ marginTop: 8, paddingHorizontal: 12, paddingVertical: 4, backgroundColor: 'rgba(255, 255, 255, 0.2)', borderRadius: 12 }}>
                    <Text style={{ color: '#fff', fontSize: 12, fontWeight: '600' }}>{t('sidebar.doctor')}</Text>
                  </View>
                )}

                {userData?.email && (
                  <Text
                    style={{
                      color: hexToRgba('#ffffff', 0.85),
                      fontSize: 13,
                      marginTop: 4,
                      fontWeight: '500',
                    }}
                  >
                    {userData.email}
                  </Text>
                )}

                {!!reportStats && userData?.role !== 'doctor' && (
                  <View
                    style={{
                      marginTop: 18,
                      width: '100%',
                      backgroundColor: hexToRgba('#ffffff', 0.18),
                      borderRadius: 18,
                      padding: 14,
                      borderWidth: 1,
                      borderColor: hexToRgba('#ffffff', 0.25),
                    }}
                  >
                    <View style={{ flexDirection: 'row', justifyContent: 'space-around' }}>
                      {[
                        { label: t('sidebar.total'), value: reportStats.total_reports, color: '#fff' },
                        { label: t('sidebar.done'), value: reportStats.completed_reports, color: '#d1fae5' },
                        {
                          label: t('sidebar.pending'),
                          value: (reportStats.pending_reports || 0) + (reportStats.analyzing_reports || 0),
                          color: '#fee2e2',
                        },
                      ].map((s) => (
                        <View key={s.label} style={{ alignItems: 'center' }}>
                          <Text
                            style={{
                              color: s.color,
                              fontSize: 20,
                              fontWeight: '800',
                              letterSpacing: -0.5,
                            }}
                          >
                            {s.value}
                          </Text>
                          <Text
                            style={{
                              color: hexToRgba('#ffffff', 0.9),
                              fontSize: 11,
                              fontWeight: '600',
                              marginTop: 2,
                            }}
                          >
                            {s.label}
                          </Text>
                        </View>
                      ))}
                    </View>
                  </View>
                )}
              </View>
            </LinearGradient>
          </Animated.View>

          {/* Navigation - ScrollView with proper flex */}
          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={{
              paddingHorizontal: 16,
              paddingTop: 20,
              paddingBottom: Math.max(24 + insets.bottom, 32),
            }}
            showsVerticalScrollIndicator={false}
            bounces={true}
          >
            {navigationSections.map((section) => (
              <View key={section.id} style={{ marginBottom: section.title ? 24 : 16 }}>
                {section.title && (
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: '700',
                      color: '#94a3b8',
                      textTransform: 'uppercase',
                      letterSpacing: 1.2,
                      marginBottom: 12,
                      marginLeft: 4,
                    }}
                  >
                    {section.title}
                  </Text>
                )}
                {section.items.map((item) => {
                  const currentIndex = itemIndex++;
                  return (
                    <NavItem
                      key={item.id}
                      item={item}
                      active={currentScreen === item.screen}
                      onPress={() => handleNavigation(item.screen)}
                      index={currentIndex}
                    />
                  );
                })}
              </View>
            ))}

            {/* Divider */}
            <View
              style={{
                height: 1,
                backgroundColor: '#e2e8f0',
                marginVertical: 20,
                marginHorizontal: 8,
              }}
            />

            {/* Logout Button */}
            <Pressable
              onPress={handleLogout}
              style={({ pressed }) => [
                {
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingVertical: 14,
                  paddingHorizontal: 16,
                  borderRadius: 16,
                  backgroundColor: pressed ? hexToRgba('#ef4444', 0.08) : '#ffffff',
                  borderWidth: 1.5,
                  borderColor: hexToRgba('#ef4444', 0.4),
                  marginBottom: 8,
                },
                shadowStyle('#ef4444', 3, 0.12, 8, 2),
                { transform: [{ scale: pressed ? 0.97 : 1 }] },
              ]}
            >
              <View
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 12,
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: 14,
                  backgroundColor: hexToRgba('#ef4444', 0.15),
                }}
              >
                <MaterialIcons name="logout" size={22} color="#ef4444" />
              </View>
              <View style={{ flex: 1 }}>
                <Text
                  numberOfLines={1}
                  style={{
                    fontSize: 16,
                    fontWeight: '700',
                    color: '#dc2626',
                    letterSpacing: -0.2,
                  }}
                >
                  {t('sidebar.logout')}
                </Text>
              </View>
              <MaterialIcons name="chevron-right" size={20} color="#ef4444" />
            </Pressable>
          </ScrollView>
        </SafeAreaView>
      </Animated.View>
    </>
  );
}
