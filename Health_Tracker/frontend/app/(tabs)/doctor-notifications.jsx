import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, Pressable, RefreshControl, Modal, TouchableOpacity, TouchableWithoutFeedback, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import Constants from 'expo-constants';
import notificationService from '../services/notificationService';
import authService from '../services/authService';
import Sidebar from '../components/Sidebar';

// Conditionally import notifications - only if not in Expo Go
const isExpoGo = Constants.executionEnvironment === 'storeClient';
let Notifications = null;

if (!isExpoGo) {
  try {
    Notifications = require('expo-notifications');
  } catch (error) {
    console.warn('⚠️ expo-notifications not available:', error.message);
  }
}

export default function DoctorNotificationsScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [history, setHistory] = useState([]);
  const [scheduled, setScheduled] = useState([]);
  const [backendNotifications, setBackendNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const PAGE_SIZE = 15;
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [visibleScheduledCount, setVisibleScheduledCount] = useState(PAGE_SIZE);
  const [isClearModalVisible, setIsClearModalVisible] = useState(false);
  const [modalSelectedKeys, setModalSelectedKeys] = useState(new Set());
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedKeys, setSelectedKeys] = useState(new Set());

  useEffect(() => {
    load();
  }, []);

  const load = async () => {
    try {
      setLoading(true);
      const [h, s, backendData] = await Promise.all([
        notificationService.getNotificationHistory(),
        notificationService.getScheduledNotifications(),
        notificationService.getBackendNotifications(), // Fetch all notifications
      ]);
      
      // Filter to show only doctor-related notifications
      const filteredHistory = filterDoctorNotifications(h);
      const filteredScheduled = filterDoctorNotifications(s);
      
      // Combine backend notifications with local history
      // Filter backend notifications to show only doctor-relevant ones (connection requests, appointments, etc.)
      const backendNotifs = (backendData.notifications || [])
        .filter(n => {
          // Show connection requests, appointments, prescriptions, messages for doctors
          return n.type === 'connection_request' || 
                 n.type === 'appointment' || 
                 n.type === 'prescription' || 
                 n.type === 'doctor_message' ||
                 n.type?.includes('doctor') ||
                 n.type?.includes('patient');
        })
        .map(n => {
          const notifData = { type: n.type };
          if (n.data && typeof n.data === 'object') {
            Object.assign(notifData, n.data);
          }
          return {
            id: `backend_${n.id}`,
            title: n.title,
            body: n.message,
            data: notifData,
            receivedAt: n.created_at,
            read: n.read,
            backendId: n.id,
            isBackend: true,
          };
        });
      
      // Merge backend notifications with local history
      const allHistory = [...backendNotifs, ...filteredHistory].sort((a, b) => {
        const dateA = new Date(a.receivedAt || a.interactedAt || 0);
        const dateB = new Date(b.receivedAt || b.interactedAt || 0);
        return dateB - dateA;
      });
      
      setHistory(allHistory);
      setScheduled(filteredScheduled);
      setBackendNotifications(backendData.notifications || []);
      setUnreadCount(backendData.unread_count || 0);
      setVisibleCount(PAGE_SIZE);
      setVisibleScheduledCount(PAGE_SIZE);
      setIsClearModalVisible(false);
      setModalSelectedKeys(new Set());
      setSelectionMode(false);
      setSelectedKeys(new Set());
    } catch (e) {
      console.error('Failed to load notifications:', e);
    } finally {
      setLoading(false);
    }
  };

  // Filter to show only doctor-related notifications
  const filterDoctorNotifications = (notifications) => {
    return notifications.filter((n) => {
      const data = n.data || {};
      const notificationType = data.type || data.notification_type || '';
      const notificationRole = data.role || '';
      const title = n.title || '';
      const body = n.body || '';
      
      // Include doctor-specific notifications
      const isDoctorNotification = 
        notificationType.includes('doctor') ||
        notificationType.includes('patient_connection') ||
        notificationType.includes('appointment') ||
        notificationType.includes('prescription') ||
        notificationType.includes('doctor_message') ||
        notificationRole === 'doctor' ||
        title.toLowerCase().includes('patient') ||
        title.toLowerCase().includes('appointment') ||
        title.toLowerCase().includes('prescription') ||
        title.toLowerCase().includes('connection') ||
        body.toLowerCase().includes('patient') ||
        body.toLowerCase().includes('appointment') ||
        body.toLowerCase().includes('prescription') ||
        body.toLowerCase().includes('connection');
      
      // Exclude patient-specific notifications
      const isPatientNotification =
        notificationType.includes('medication') ||
        notificationType.includes('lab_report') ||
        notificationType.includes('health_tip') ||
        title.toLowerCase().includes('medication reminder') ||
        title.toLowerCase().includes('lab report') ||
        title.toLowerCase().includes('health tip');
      
      return isDoctorNotification && !isPatientNotification;
    });
  };

  const clearHistory = async () => {
    // Only clear doctor notifications
    const doctorNotifications = filterDoctorNotifications(await notificationService.getNotificationHistory());
    const keys = doctorNotifications.map((n) => `${n.id || ''}|${n.receivedAt || n.interactedAt || ''}`);
    if (keys.length > 0) {
      await notificationService.deleteNotificationHistoryEntries(keys);
    }
    await load();
  };

  const formatDateTime = (iso) => {
    try {
      return new Date(iso).toLocaleString();
    } catch {
      return iso || '';
    }
  };

  const keyFor = (n) => `${n.id || ''}|${n.receivedAt || n.interactedAt || ''}`;
  
  const keyForScheduled = (s, idx) => {
    return `${s.identifier || idx}-${s.trigger?.timestamp || ''}`;
  };

  const toggleSidebar = () => {
    setSidebarVisible(!sidebarVisible);
  };

  const deleteOneNotification = async (n) => {
    try {
      // Backend notifications: delete via API
      if (n?.isBackend && n?.backendId) {
        const ok = await notificationService.deleteNotification(n.backendId);
        if (ok) {
          await load();
          return;
        }
        throw new Error('Failed to delete notification');
      }

      // Local history entry: delete from AsyncStorage history
      const k = keyFor(n);
      if (k) {
        await notificationService.deleteNotificationHistoryEntries([k]);
        await load();
      }
    } catch (e) {
      Alert.alert(t('doctor.error') || 'Error', e?.message || 'Failed to delete notification');
    }
  };

  const displayedHistory = history.slice(0, visibleCount);
  const canLoadMore = visibleCount < history.length;
  const onLoadMore = () => {
    setVisibleCount((c) => Math.min(c + PAGE_SIZE, history.length));
  };

  const displayedScheduled = scheduled.slice(0, visibleScheduledCount);
  const canLoadMoreScheduled = visibleScheduledCount < scheduled.length;
  const onLoadMoreScheduled = () => {
    setVisibleScheduledCount((c) => Math.min(c + PAGE_SIZE, scheduled.length));
  };

  return (
    <SafeAreaView className="flex-1 bg-white" edges={['left', 'right', 'bottom']}>
      <StatusBar style="light" />
      <View className="absolute inset-0">
        <LinearGradient colors={['#06b6d4', '#0891b2']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1 }} />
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

        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
          <Text style={{ fontSize: 32, fontWeight: '800', color: '#ffffff', marginRight: 12 }}>
            {t('sidebar.notifications')}
          </Text>
          {unreadCount > 0 && (
            <View style={{
              backgroundColor: '#ef4444',
              borderRadius: 12,
              paddingHorizontal: 8,
              paddingVertical: 4,
              minWidth: 24,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
              <Text style={{ fontSize: 12, fontWeight: '700', color: '#ffffff' }}>
                {unreadCount > 99 ? '99+' : unreadCount}
              </Text>
            </View>
          )}
        </View>
        <Text style={{ fontSize: 14, color: 'rgba(255, 255, 255, 0.7)' }}>
          {t('doctor.messages')} - {t('doctor.appointments')} - {t('doctor.prescriptions')}
        </Text>
      </View>

      {/* Main Content */}
      <View style={{ flex: 1, backgroundColor: '#f8fafc', borderTopLeftRadius: 32, borderTopRightRadius: 32, paddingTop: 24 }}>
        {loading ? (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 60 }}>
            <ActivityIndicator size="large" color="#6366f1" />
            <Text style={{ color: '#64748b', marginTop: 16 }}>{t('doctor.loadingConversations')}</Text>
          </View>
        ) : (
          <ScrollView
            contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: Math.max(insets.bottom, 20) + 100 }}
            showsVerticalScrollIndicator={false}
            refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}
          >
            {/* Notification History */}
            {displayedHistory.length > 0 && (
              <View style={{ marginBottom: 32 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Text style={{ fontSize: 20, fontWeight: '800', color: '#1e293b', marginRight: 8 }}>
                      {t('sidebar.notifications')}
                    </Text>
                    {unreadCount > 0 && (
                      <View style={{
                        backgroundColor: '#ef4444',
                        borderRadius: 10,
                        paddingHorizontal: 6,
                        paddingVertical: 2,
                        minWidth: 20,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}>
                        <Text style={{ fontSize: 11, fontWeight: '700', color: '#ffffff' }}>
                          {unreadCount > 99 ? '99+' : unreadCount}
                        </Text>
                      </View>
                    )}
                  </View>
                  {history.length > 0 && (
                    <Pressable onPress={clearHistory}>
                      <Text style={{ fontSize: 14, fontWeight: '600', color: '#ef4444' }}>
                        {t('common.delete')} {t('common.all')}
                      </Text>
                    </Pressable>
                  )}
                </View>

                {displayedHistory.map((n, idx) => {
                  const isUnread = n.isBackend && !n.read;
                  const isConnectionRequest = n.data?.type === 'connection_request';
                  
                  return (
                    <Pressable
                      key={keyFor(n)}
                      onPress={async () => {
                        // Mark as read if backend notification
                        if (n.isBackend && n.backendId && !n.read) {
                          await notificationService.markNotificationAsRead(n.backendId);
                          await load(); // Reload to update read status
                        }
                        
                        // Navigate to patients page if connection request
                        if (isConnectionRequest && n.data?.relationship_id) {
                          router.push('/(tabs)/doctor-patients');
                        }
                      }}
                      style={{
                        backgroundColor: isUnread ? '#f0f9ff' : '#ffffff',
                        borderRadius: 16,
                        padding: 16,
                        marginBottom: 12,
                        shadowColor: '#000',
                        shadowOffset: { width: 0, height: 2 },
                        shadowOpacity: 0.08,
                        shadowRadius: 8,
                        elevation: 3,
                        borderLeftWidth: isUnread ? 4 : 0,
                        borderLeftColor: isUnread ? '#06b6d4' : 'transparent',
                      }}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
                        <View style={{
                          width: 40,
                          height: 40,
                          borderRadius: 20,
                          backgroundColor: isConnectionRequest ? '#dbeafe' : '#cffafe',
                          alignItems: 'center',
                          justifyContent: 'center',
                          marginRight: 12,
                        }}>
                          <MaterialIcons 
                            name={isConnectionRequest ? 'person-add' : 'notifications'} 
                            size={20} 
                            color={isConnectionRequest ? '#3b82f6' : '#06b6d4'} 
                          />
                        </View>
                        <View style={{ flex: 1 }}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
                            <Text style={{ fontSize: 16, fontWeight: '700', color: '#1e293b', flex: 1 }}>
                              {n.title || 'Notification'}
                            </Text>

                            {/* Delete single notification */}
                            <Pressable
                              onPress={() => {
                                Alert.alert(
                                  t('common.delete') || 'Delete',
                                  'Are you sure you want to delete this notification?',
                                  [
                                    { text: t('common.cancel') || 'Cancel', style: 'cancel' },
                                    {
                                      text: t('common.delete') || 'Delete',
                                      style: 'destructive',
                                      onPress: () => deleteOneNotification(n),
                                    },
                                  ]
                                );
                              }}
                              hitSlop={10}
                              style={({ pressed }) => ({
                                width: 32,
                                height: 32,
                                borderRadius: 16,
                                alignItems: 'center',
                                justifyContent: 'center',
                                backgroundColor: pressed ? '#fee2e2' : 'rgba(239,68,68,0.08)',
                                marginLeft: 8,
                              })}
                            >
                              <MaterialIcons name="delete-outline" size={18} color="#ef4444" />
                            </Pressable>

                            {isUnread && (
                              <View style={{
                                width: 8,
                                height: 8,
                                borderRadius: 4,
                                backgroundColor: '#06b6d4',
                                marginLeft: 8,
                              }} />
                            )}
                          </View>
                          {n.body && (
                            <Text style={{ fontSize: 14, color: '#64748b', marginBottom: 8 }}>
                              {n.body}
                            </Text>
                          )}
                          {(n.receivedAt || n.interactedAt) && (
                            <Text style={{ fontSize: 12, color: '#94a3b8' }}>
                              {formatDateTime(n.receivedAt || n.interactedAt)}
                            </Text>
                          )}
                          {isConnectionRequest && n.data?.patient_name && (
                            <Pressable
                              onPress={() => router.push(`/(tabs)/doctor-patients`)}
                              style={{
                                marginTop: 8,
                                paddingVertical: 8,
                                paddingHorizontal: 12,
                                backgroundColor: '#3b82f6',
                                borderRadius: 8,
                                alignSelf: 'flex-start',
                              }}
                            >
                              <Text style={{ fontSize: 13, fontWeight: '600', color: '#ffffff' }}>
                                {t('doctor.viewRequest') || 'View Request'}
                              </Text>
                            </Pressable>
                          )}
                        </View>
                      </View>
                    </Pressable>
                  );
                })}

                {canLoadMore && (
                  <Pressable
                    onPress={onLoadMore}
                    style={{
                      backgroundColor: '#ffffff',
                      borderRadius: 12,
                      padding: 12,
                      alignItems: 'center',
                      marginTop: 8,
                    }}
                  >
                    <Text style={{ fontSize: 14, fontWeight: '600', color: '#06b6d4' }}>
                      {t('common.loadMore')} ({history.length - visibleCount} {t('common.remaining')})
                    </Text>
                  </Pressable>
                )}
              </View>
            )}

            {/* Scheduled Notifications */}
            {displayedScheduled.length > 0 && (
              <View style={{ marginBottom: 32 }}>
                <Text style={{ fontSize: 20, fontWeight: '800', color: '#1e293b', marginBottom: 16 }}>
                  {t('sidebar.scheduled') || 'Scheduled'}
                </Text>

                {displayedScheduled.map((s, idx) => (
                  <View
                    key={keyForScheduled(s, idx)}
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
                    <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
                      <View style={{
                        width: 40,
                        height: 40,
                        borderRadius: 20,
                        backgroundColor: '#fef3c7',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginRight: 12,
                      }}>
                        <MaterialIcons name="schedule" size={20} color="#f59e0b" />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 16, fontWeight: '700', color: '#1e293b', marginBottom: 4 }}>
                          {s.content?.title || 'Scheduled Notification'}
                        </Text>
                        {s.content?.body && (
                          <Text style={{ fontSize: 14, color: '#64748b', marginBottom: 8 }}>
                            {s.content.body}
                          </Text>
                        )}
                        {s.trigger?.timestamp && (
                          <Text style={{ fontSize: 12, color: '#94a3b8' }}>
                            {formatDateTime(new Date(s.trigger.timestamp).toISOString())}
                          </Text>
                        )}
                      </View>
                    </View>
                  </View>
                ))}

                {canLoadMoreScheduled && (
                  <Pressable
                    onPress={onLoadMoreScheduled}
                    style={{
                      backgroundColor: '#ffffff',
                      borderRadius: 12,
                      padding: 12,
                      alignItems: 'center',
                      marginTop: 8,
                    }}
                  >
                    <Text style={{ fontSize: 14, fontWeight: '600', color: '#06b6d4' }}>
                      {t('common.loadMore')} ({scheduled.length - visibleScheduledCount} {t('common.remaining')})
                    </Text>
                  </Pressable>
                )}
              </View>
            )}

            {/* Empty State */}
            {displayedHistory.length === 0 && displayedScheduled.length === 0 && (
              <View style={{ alignItems: 'center', justifyContent: 'center', paddingVertical: 60 }}>
                <View style={{
                  width: 120,
                  height: 120,
                  borderRadius: 60,
                  backgroundColor: '#e2e8f0',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 24,
                }}>
                  <MaterialIcons name="notifications-none" size={64} color="#94a3b8" />
                </View>
                <Text style={{ fontSize: 24, fontWeight: '800', color: '#1e293b', marginBottom: 8, textAlign: 'center' }}>
                  {t('doctor.noMessages')}
                </Text>
                <Text style={{ fontSize: 16, color: '#64748b', textAlign: 'center' }}>
                  {t('doctor.startConversation')}
                </Text>
              </View>
            )}
          </ScrollView>
        )}
      </View>

      <Sidebar
        visible={sidebarVisible}
        onClose={() => setSidebarVisible(false)}
        currentScreen="/(tabs)/doctor-notifications"
      />
    </SafeAreaView>
  );
}
