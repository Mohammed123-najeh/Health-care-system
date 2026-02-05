import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, Pressable, RefreshControl, Modal, TouchableOpacity, TouchableWithoutFeedback } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import Constants from 'expo-constants';
import notificationService from '../services/notificationService';
import authService from '../services/authService';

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

export default function NotificationsScreen() {
  const [history, setHistory] = useState([]);
  const [scheduled, setScheduled] = useState([]);
  const [loading, setLoading] = useState(false);
  const [userRole, setUserRole] = useState(null);
  const PAGE_SIZE = 15;
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [visibleScheduledCount, setVisibleScheduledCount] = useState(PAGE_SIZE);
  const [isClearModalVisible, setIsClearModalVisible] = useState(false);
  const [modalSelectedKeys, setModalSelectedKeys] = useState(new Set());
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedKeys, setSelectedKeys] = useState(new Set());

  useEffect(() => {
    loadUserRole();
  }, []);

  useEffect(() => {
    if (userRole !== null) {
      load();
    }
  }, [userRole]);

  const loadUserRole = async () => {
    try {
      const user = await authService.getCurrentUser();
      setUserRole(user?.role || 'user');
    } catch (error) {
      console.log('Could not load user role:', error);
      setUserRole('user');
    }
  };

  const load = async () => {
    try {
      setLoading(true);
      const [h, s] = await Promise.all([
        notificationService.getNotificationHistory(),
        notificationService.getScheduledNotifications(),
      ]);
      
      // Filter notifications based on user role
      const filteredHistory = filterNotificationsByRole(h, userRole);
      const filteredScheduled = filterNotificationsByRole(s, userRole);
      
      setHistory(filteredHistory);
      setScheduled(filteredScheduled);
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

  // Filter notifications based on role - doctors only see doctor-related notifications
  const filterNotificationsByRole = (notifications, role) => {
    if (!role || role === 'user') {
      // Patients see only patient-related notifications (exclude doctor-related)
      return notifications.filter((n) => {
        const data = n.data || {};
        const notificationType = data.type || data.notification_type || '';
        const notificationRole = data.role || '';
        
        // Exclude doctor-specific notifications
        const isDoctorNotification = 
          notificationType.includes('doctor') ||
          notificationType.includes('patient_connection') ||
          notificationType.includes('appointment') ||
          notificationType.includes('prescription') ||
          notificationType.includes('doctor_message') ||
          notificationRole === 'doctor';
        
        return !isDoctorNotification;
      });
    } else if (role === 'doctor') {
      // Doctors only see doctor-related notifications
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
          body.toLowerCase().includes('patient') ||
          body.toLowerCase().includes('appointment') ||
          body.toLowerCase().includes('prescription');
        
        // Exclude patient-specific notifications
        const isPatientNotification =
          notificationType.includes('medication') ||
          notificationType.includes('lab_report') ||
          notificationType.includes('health_tip') ||
          title.toLowerCase().includes('medication reminder') ||
          title.toLowerCase().includes('lab report');
        
        return isDoctorNotification && !isPatientNotification;
      });
    }
    
    // Admin or other roles see all
    return notifications;
  };

  const clearHistory = async () => {
    await notificationService.clearNotificationHistory();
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

  const openClearModal = () => {
    setModalSelectedKeys(new Set());
    setIsClearModalVisible(true);
  };

  const toggleModalSelect = (n) => {
    const k = keyFor(n);
    setModalSelectedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(k)) next.delete(k); else next.add(k);
      return next;
    });
  };

  const selectAllInModal = () => {
    const allKeys = history.map((n) => keyFor(n));
    setModalSelectedKeys(new Set(allKeys));
  };

  const selectAll = () => {
    const allKeys = new Set();
    displayedHistory.forEach((n) => allKeys.add(`delivered-${keyFor(n)}`));
    displayedScheduled.forEach((s, idx) => allKeys.add(`scheduled-${keyForScheduled(s, idx)}`));
    setSelectedKeys(allKeys);
  };

  const clearSelection = () => {
    setSelectedKeys(new Set());
  };

  const toggleSelect = (n) => {
    const k = `delivered-${keyFor(n)}`;
    setSelectedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(k)) {
        next.delete(k);
      } else {
        next.add(k);
      }
      return next;
    });
  };

  const toggleSelectScheduled = (s, idx) => {
    const k = `scheduled-${keyForScheduled(s, idx)}`;
    setSelectedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(k)) {
        next.delete(k);
      } else {
        next.add(k);
      }
      return next;
    });
  };

  const deleteSelected = async () => {
    if (selectedKeys.size === 0) return;
    
    const deliveredKeys = [];
    const scheduledIds = [];
    
    selectedKeys.forEach((key) => {
      if (key.startsWith('delivered-')) {
        deliveredKeys.push(key.replace('delivered-', ''));
      } else if (key.startsWith('scheduled-')) {
        // Find the scheduled notification by matching the full key
        const fullKey = key.replace('scheduled-', '');
        scheduled.forEach((s, idx) => {
          if (keyForScheduled(s, idx) === fullKey && s.identifier) {
            scheduledIds.push(s.identifier);
          }
        });
      }
    });
    
    // Delete delivered notifications
    if (deliveredKeys.length > 0) {
      await notificationService.deleteNotificationHistoryEntries(deliveredKeys);
    }
    
    // Cancel scheduled notifications
    if (scheduledIds.length > 0 && Notifications && !isExpoGo) {
      for (const id of scheduledIds) {
        try {
          await Notifications.cancelScheduledNotificationAsync(id);
        } catch (e) {
          console.error('Failed to cancel scheduled notification:', e);
        }
      }
    }
    
    await load();
  };

  const clearModalSelection = () => {
    setModalSelectedKeys(new Set());
  };

  const deleteSelectedInModal = async () => {
    if (modalSelectedKeys.size === 0) return;
    await notificationService.deleteNotificationHistoryEntries(Array.from(modalSelectedKeys));
    await load();
    setIsClearModalVisible(false);
  };

  const deleteAllInModal = async () => {
    await notificationService.clearNotificationHistory();
    await load();
    setIsClearModalVisible(false);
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
    <SafeAreaView className="flex-1 bg-white">
      <View className="absolute inset-0">
        <LinearGradient colors={['#EEF2FF', '#3bbaff']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1 }} />
      </View>

      <View className="px-6 pt-4 pb-6">
          <View className="flex-row items-center justify-between">
          <Pressable
            onPress={() => router.replace('/(tabs)/profile')}
            className="w-10 h-10 items-center justify-center rounded-full bg-white/80 mr-4"
            style={{ shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 3 }}
          >
            <MaterialIcons name="arrow-back" size={20} color="#374151" />
          </Pressable>
          <View className="flex-1">
            <Text className="text-2xl font-bold text-gray-800">Notifications</Text>
            <Text className="text-gray-600">History and scheduled reminders</Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {!selectionMode ? (
              <>
                {(history.length > 0 || scheduled.length > 0) && (
                  <Pressable 
                    onPress={() => {
                      console.log('Select button pressed, history:', history.length, 'scheduled:', scheduled.length);
                      setSelectionMode(true);
                    }}
                    style={{ 
                      paddingHorizontal: 14, 
                      paddingVertical: 8, 
                      borderRadius: 12, 
                      backgroundColor: '#6366f1',
                      shadowColor: '#6366f1',
                      shadowOffset: { width: 0, height: 2 },
                      shadowOpacity: 0.3,
                      shadowRadius: 4,
                      elevation: 3
                    }}
                  >
                    <Text style={{ color: '#ffffff', fontWeight: '700', fontSize: 13 }}>Select</Text>
                  </Pressable>
                )}
                <Pressable 
                  onPress={openClearModal} 
                  style={{ 
                    paddingHorizontal: 16, 
                    paddingVertical: 8, 
                    borderRadius: 12, 
                    backgroundColor: 'rgba(255,255,255,0.8)' 
                  }}
                >
                  <Text style={{ color: '#ef4444', fontWeight: '600', fontSize: 13 }}>Clear</Text>
                </Pressable>
              </>
            ) : (
              <>
                <Pressable 
                  onPress={deleteSelected} 
                  disabled={selectedKeys.size === 0}
                  style={{ 
                    paddingHorizontal: 12, 
                    paddingVertical: 8, 
                    borderRadius: 12, 
                    backgroundColor: selectedKeys.size === 0 ? '#fecaca' : '#ef4444',
                    opacity: selectedKeys.size === 0 ? 0.6 : 1
                  }}
                >
                  <Text style={{ color: '#ffffff', fontWeight: '600', fontSize: 12 }}>Delete ({selectedKeys.size})</Text>
                </Pressable>
                <Pressable 
                  onPress={() => { setSelectionMode(false); setSelectedKeys(new Set()); }}
                  style={{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.8)' }}
                >
                  <Text style={{ color: '#6b7280', fontWeight: '600', fontSize: 12 }}>Cancel</Text>
                </Pressable>
              </>
            )}
          </View>
        </View>
      </View>

      <ScrollView 
        className="flex-1 px-6" 
        showsVerticalScrollIndicator={false} 
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}
      >
        {/* Delivered History */}
        <View className="bg-white rounded-3xl p-6 mb-6" style={{ shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 12, elevation: 5 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <Text style={{ fontSize: 18, fontWeight: 'bold', color: '#1f2937' }}>Delivered {history.length > 0 ? `(${history.length})` : ''}</Text>
          </View>
          {history.length === 0 ? (
            <View style={{ alignItems: 'center', paddingVertical: 24 }}>
              <MaterialIcons name="notifications-off" size={48} color="#9ca3af" style={{ marginBottom: 12 }} />
              <Text style={{ color: '#9ca3af', fontSize: 16, marginBottom: 8 }}>No notifications yet</Text>
              <Text style={{ color: '#9ca3af', fontSize: 12, textAlign: 'center' }}>
                Notifications will appear here when medication reminders are sent or received.
              </Text>
            </View>
          ) : (
            displayedHistory.map((n) => {
              const k = `delivered-${keyFor(n)}`;
              const isSelected = selectedKeys.has(k);
              return (
                <View
                  key={k}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'flex-start',
                    padding: 16,
                    marginBottom: 8,
                    borderRadius: 12,
                    backgroundColor: isSelected ? '#fee2e2' : '#f9fafb',
                  }}
                >
                  {selectionMode && (
                    <Pressable
                      onPress={() => toggleSelect(n)}
                      style={{ marginRight: 12, alignItems: 'center', justifyContent: 'center', marginTop: 2 }}
                    >
                      {isSelected ? (
                        <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: '#ef4444', alignItems: 'center', justifyContent: 'center' }}>
                          <MaterialIcons name="check" size={20} color="#ffffff" />
                        </View>
                      ) : (
                        <View style={{ width: 28, height: 28, borderRadius: 14, borderWidth: 2, borderColor: '#9ca3af' }} />
                      )}
                    </Pressable>
                  )}
                  <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: '#dbeafe', alignItems: 'center', justifyContent: 'center', marginRight: 12 }}>
                    <MaterialIcons name="notifications" size={20} color="#3b82f6" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 16, fontWeight: '600', color: '#1f2937' }}>{n.title || 'Notification'}</Text>
                    {!!n.body && <Text style={{ fontSize: 14, color: '#6b7280', marginTop: 4 }}>{n.body}</Text>}
                    <Text style={{ fontSize: 12, color: '#9ca3af', marginTop: 6 }}>{formatDateTime(n.receivedAt || n.interactedAt)}</Text>
                  </View>
                </View>
              );
            })
          )}
          {selectionMode && (displayedHistory.length > 0 || displayedScheduled.length > 0) && (
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
              <Pressable 
                onPress={selectAll}
                style={{ flex: 1, paddingVertical: 12, borderRadius: 12, backgroundColor: '#eef2ff', alignItems: 'center' }}
              >
                <Text style={{ color: '#6366f1', fontWeight: '600' }}>Select All</Text>
              </Pressable>
              <Pressable 
                onPress={clearSelection}
                style={{ flex: 1, paddingVertical: 12, borderRadius: 12, backgroundColor: '#f3f4f6', alignItems: 'center' }}
              >
                <Text style={{ color: '#374151', fontWeight: '600' }}>Clear Selection</Text>
              </Pressable>
            </View>
          )}
          {canLoadMore && !selectionMode && (
            <Pressable onPress={onLoadMore} style={{ alignItems: 'center', justifyContent: 'center', marginTop: 8, padding: 12, borderRadius: 12, backgroundColor: '#eef2ff' }}>
              <Text style={{ color: '#6366f1', fontWeight: '600' }}>Load more</Text>
            </Pressable>
          )}
        </View>

        {/* Scheduled */}
        <View className="bg-white rounded-3xl p-6 mb-6" style={{ shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 12, elevation: 5 }}>
          <Text className="text-lg font-bold text-gray-800 mb-4">Scheduled</Text>
          {scheduled.length === 0 ? (
            <Text className="text-gray-500">No scheduled notifications</Text>
          ) : (
            displayedScheduled.map((s, idx) => {
              const k = `scheduled-${keyForScheduled(s, idx)}`;
              const isSelected = selectedKeys.has(k);
              return (
                <View 
                  key={k}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'flex-start',
                    padding: 16,
                    marginBottom: 8,
                    borderRadius: 12,
                    backgroundColor: isSelected ? '#fee2e2' : '#f9fafb',
                  }}
                >
                  {selectionMode && (
                    <Pressable
                      onPress={() => toggleSelectScheduled(s, idx)}
                      style={{ marginRight: 12, alignItems: 'center', justifyContent: 'center', marginTop: 2 }}
                    >
                      {isSelected ? (
                        <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: '#ef4444', alignItems: 'center', justifyContent: 'center' }}>
                          <MaterialIcons name="check" size={20} color="#ffffff" />
                        </View>
                      ) : (
                        <View style={{ width: 28, height: 28, borderRadius: 14, borderWidth: 2, borderColor: '#9ca3af' }} />
                      )}
                    </Pressable>
                  )}
                  <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: '#ecfccb', alignItems: 'center', justifyContent: 'center', marginRight: 12 }}>
                    <MaterialIcons name="schedule" size={20} color="#65a30d" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 16, fontWeight: '600', color: '#1f2937' }}>{s.content?.title || 'Scheduled Reminder'}</Text>
                    {!!s.content?.body && <Text style={{ fontSize: 14, color: '#6b7280', marginTop: 4 }}>{s.content.body}</Text>}
                    {s.trigger?.timestamp && (
                      <Text style={{ fontSize: 12, color: '#9ca3af', marginTop: 6 }}>{formatDateTime(new Date(s.trigger.timestamp).toISOString())}</Text>
                    )}
                  </View>
                </View>
              );
            })
          )}
          {selectionMode && displayedScheduled.length > 0 && (
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
              <Pressable 
                onPress={selectAll}
                style={{ flex: 1, paddingVertical: 12, borderRadius: 12, backgroundColor: '#eef2ff', alignItems: 'center' }}
              >
                <Text style={{ color: '#6366f1', fontWeight: '600' }}>Select All</Text>
              </Pressable>
              <Pressable 
                onPress={clearSelection}
                style={{ flex: 1, paddingVertical: 12, borderRadius: 12, backgroundColor: '#f3f4f6', alignItems: 'center' }}
              >
                <Text style={{ color: '#374151', fontWeight: '600' }}>Clear Selection</Text>
              </Pressable>
            </View>
          )}
          {canLoadMoreScheduled && !selectionMode && (
            <Pressable onPress={onLoadMoreScheduled} style={{ alignItems: 'center', justifyContent: 'center', marginTop: 8, padding: 12, borderRadius: 12, backgroundColor: '#eef2ff' }}>
              <Text style={{ color: '#6366f1', fontWeight: '600' }}>Load more</Text>
            </Pressable>
          )}
        </View>
      </ScrollView>

      {/* Clear Modal */}
      <Modal visible={isClearModalVisible} animationType="slide" transparent onRequestClose={() => setIsClearModalVisible(false)}>
        <TouchableOpacity 
          activeOpacity={1} 
          onPress={() => setIsClearModalVisible(false)}
          style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.3)', justifyContent: 'flex-end' }}
        >
          <TouchableOpacity 
            activeOpacity={1} 
            onPress={(e) => e.stopPropagation()}
            style={{ backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '75%', paddingHorizontal: 16, paddingTop: 12, paddingBottom: 24 }}
          >
            <View style={{ alignItems: 'center', marginBottom: 8 }}>
              <View style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: '#e5e7eb' }} />
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <Text style={{ fontSize: 18, fontWeight: 'bold', color: '#1f2937' }}>Clear notifications</Text>
              <TouchableOpacity onPress={() => setIsClearModalVisible(false)}>
                <MaterialIcons name="close" size={22} color="#6b7280" />
              </TouchableOpacity>
            </View>
            <Text style={{ fontSize: 14, color: '#6b7280', marginBottom: 16 }}>Select specific notifications to delete or delete all.</Text>

            <ScrollView style={{ maxHeight: 300 }} showsVerticalScrollIndicator={false}>
              {history.length === 0 ? (
                <Text style={{ color: '#9ca3af', textAlign: 'center', paddingVertical: 20 }}>No notifications</Text>
              ) : (
                history.map((n) => {
                  const k = keyFor(n);
                  const isSelected = modalSelectedKeys.has(k);
                  return (
                    <Pressable 
                      key={k} 
                      onPress={() => toggleModalSelect(n)} 
                      style={{ 
                        flexDirection: 'row', 
                        alignItems: 'flex-start', 
                        padding: 12, 
                        marginBottom: 8, 
                        borderRadius: 12, 
                        backgroundColor: isSelected ? '#fee2e2' : '#f9fafb' 
                      }}
                    >
                      <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: '#dbeafe', alignItems: 'center', justifyContent: 'center', marginRight: 12 }}>
                        <MaterialIcons name="notifications" size={20} color="#3b82f6" />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 16, fontWeight: '600', color: '#1f2937' }}>{n.title || 'Notification'}</Text>
                        {!!n.body && <Text style={{ fontSize: 14, color: '#6b7280', marginTop: 4 }}>{n.body}</Text>}
                        <Text style={{ fontSize: 12, color: '#9ca3af', marginTop: 6 }}>{formatDateTime(n.receivedAt || n.interactedAt)}</Text>
                      </View>
                      <View style={{ marginLeft: 12, alignItems: 'center', justifyContent: 'center' }}>
                        <MaterialIcons name={isSelected ? 'check-circle' : 'radio-button-unchecked'} size={24} color={isSelected ? '#ef4444' : '#9ca3af'} />
                      </View>
                    </Pressable>
                  );
                })
              )}
            </ScrollView>

            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 16, gap: 8 }}>
              <Pressable 
                onPress={() => {
                  const allKeys = history.map((n) => keyFor(n));
                  setModalSelectedKeys(new Set(allKeys));
                }} 
                style={{ flex: 1, paddingVertical: 12, paddingHorizontal: 12, borderRadius: 12, backgroundColor: '#eef2ff', alignItems: 'center' }}
              >
                <Text style={{ color: '#6366f1', fontWeight: '600' }}>Select All</Text>
              </Pressable>
              <Pressable 
                onPress={() => setModalSelectedKeys(new Set())} 
                style={{ flex: 1, paddingVertical: 12, paddingHorizontal: 12, borderRadius: 12, backgroundColor: '#f3f4f6', alignItems: 'center' }}
              >
                <Text style={{ color: '#374151', fontWeight: '600' }}>Clear Selection</Text>
              </Pressable>
            </View>

            <View style={{ flexDirection: 'row', marginTop: 12, gap: 8 }}>
              <Pressable 
                onPress={() => {
                  if (modalSelectedKeys.size > 0) {
                    deleteSelectedInModal();
                  }
                }} 
                disabled={modalSelectedKeys.size === 0} 
                style={{ 
                  flex: 1, 
                  paddingVertical: 14, 
                  paddingHorizontal: 16, 
                  borderRadius: 16, 
                  backgroundColor: modalSelectedKeys.size === 0 ? '#fecaca' : '#ef4444',
                  alignItems: 'center',
                  opacity: modalSelectedKeys.size === 0 ? 0.6 : 1
                }}
              >
                <Text style={{ color: '#ffffff', fontWeight: '600', fontSize: 16 }}>Delete Selected ({modalSelectedKeys.size})</Text>
              </Pressable>
              <Pressable 
                onPress={deleteAllInModal} 
                style={{ 
                  flex: 1, 
                  paddingVertical: 14, 
                  paddingHorizontal: 16, 
                  borderRadius: 16, 
                  backgroundColor: '#f59e0b',
                  alignItems: 'center'
                }}
              >
                <Text style={{ color: '#ffffff', fontWeight: '600', fontSize: 16 }}>Delete All</Text>
              </Pressable>
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}


