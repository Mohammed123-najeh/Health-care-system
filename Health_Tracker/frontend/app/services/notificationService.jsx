import { Platform, Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import apiService from './api';

// Do NOT require expo-notifications in Expo Go: it registers push token listeners
// that trigger "Android Push notifications removed from Expo Go" (SDK 53+).
const isExpoGo = Constants.executionEnvironment === 'storeClient';
let Notifications = null;
let notificationsAvailable = false;

if (!isExpoGo) {
  try {
    Notifications = require('expo-notifications');
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
      }),
    });
    notificationsAvailable = true;
    console.log('✅ expo-notifications loaded successfully');
  } catch (error) {
    console.warn('⚠️ expo-notifications not available:', error.message);
  }
} else {
  console.warn('⚠️ Expo Go: expo-notifications not loaded (push removed in SDK 53). Use a development build for notifications.');
}

class NotificationService {
  constructor() {
    this._listening = false;
    this._available = notificationsAvailable;
  }

  /**
   * Check if notifications are available
   */
  isAvailable() {
    return this._available && Notifications !== null;
  }

  /**
   * Start listeners to capture delivered notifications into local history
   */
  startListeners() {
    if (this._listening || !this.isAvailable()) return;
    try {
      Notifications.addNotificationReceivedListener(async (notification) => {
        try {
          const entry = {
            id: notification?.request?.identifier || String(Date.now()),
            title: notification?.request?.content?.title || 'Notification',
            body: notification?.request?.content?.body || '',
            data: notification?.request?.content?.data || {},
            receivedAt: new Date().toISOString(),
          };
          await this._appendHistory(entry);
        } catch (e) {
          console.error('❌ Failed to append notification history:', e);
        }
      });

      Notifications.addNotificationResponseReceivedListener(async (response) => {
        try {
          // Optionally mark as interacted
          const entry = {
            id: response?.notification?.request?.identifier || String(Date.now()),
            title: response?.notification?.request?.content?.title || 'Notification',
            body: response?.notification?.request?.content?.body || '',
            data: response?.notification?.request?.content?.data || {},
            interactedAt: new Date().toISOString(),
          };
          await this._appendHistory(entry);
        } catch (e) {
          console.error('❌ Failed to append notification response history:', e);
        }
      });

      this._listening = true;
    } catch (error) {
      console.error('❌ Failed to start notification listeners:', error);
    }
  }

  /**
   * Request notification permissions
   */
  async requestPermissions() {
    if (!Notifications) {
      // Silently return in Expo Go (expected behavior)
      return false;
    }
    try {
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;

      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }

      if (finalStatus !== 'granted') {
        console.log('❌ Notification permissions denied');
        return false;
      }

      // Configure notification channel for Android
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('medication-reminders', {
          name: 'Medication Reminders',
          importance: Notifications.AndroidImportance.HIGH,
          vibrationPattern: [0, 250, 250, 250],
          sound: 'default',
          enableVibrate: true,
          showBadge: true,
        });

        // Chat/message notifications
        await Notifications.setNotificationChannelAsync('messages', {
          name: 'Messages',
          importance: Notifications.AndroidImportance.HIGH,
          vibrationPattern: [0, 150, 150],
          sound: 'default',
          enableVibrate: true,
          showBadge: true,
        });
      }

      console.log('✅ Notification permissions granted');
      return true;
    } catch (error) {
      console.error('❌ Failed to request notification permissions:', error);
      return false;
    }
  }

  /**
   * Schedule notifications for a medication
   */
  async scheduleMedicationNotifications(medication) {
    if (!Notifications) {
      console.warn('⚠️ Notifications not available');
      return [];
    }
    
    try {
      console.log('📅 Starting to schedule notifications for:', medication.name);

      // Step 1: Request permissions
      const hasPermission = await this.requestPermissions();
      if (!hasPermission) {
        console.error('❌ Notification permissions not granted');
        Alert.alert(
          'Permission Required',
          'Please enable notification permissions in your device settings to receive medication reminders.'
        );
        return [];
      }
      console.log('✅ Permissions granted');

      // Step 2: Create Android channel
      if (Platform.OS === 'android') {
        try {
          await Notifications.setNotificationChannelAsync('medication-reminders', {
            name: 'Medication Reminders',
            importance: Notifications.AndroidImportance.HIGH,
            vibrationPattern: [0, 250, 250, 250],
            sound: 'default',
            enableVibrate: true,
            showBadge: true,
          });
          console.log('✅ Android notification channel ready');
        } catch (channelError) {
          console.error('❌ Failed to create notification channel:', channelError);
        }
      }

      const notificationIds = [];
      const now = new Date();

      // Step 3: Schedule a test notification in 5 seconds to verify it works
      try {
        const testId = await Notifications.scheduleNotificationAsync({
          content: {
            title: `✅ ${medication.name} reminder is active!`,
            body: `You'll receive daily reminders at your scheduled time${medication.times_per_day.length > 1 ? 's' : ''}.`,
            data: {
              type: 'medication_reminder_test',
              medicationId: medication.id,
            },
            sound: true,
            priority: 'high',
            channelId: Platform.OS === 'android' ? 'medication-reminders' : undefined,
          },
          trigger: {
            seconds: 5, // 5 seconds from now
          },
        });
        console.log(`🧪 Test notification scheduled (ID: ${testId}) - will appear in 5 seconds`);
      } catch (testError) {
        console.error('❌ Failed to schedule test notification:', testError);
      }

      // Step 4: Schedule daily repeating notifications for each time
      for (const time of medication.times_per_day) {
        const [hours, minutes] = time.split(':').map(Number);
        
        if (isNaN(hours) || isNaN(minutes)) {
          console.warn(`⚠️ Invalid time format: ${time}`);
          continue;
        }

        console.log(`📅 Scheduling daily reminder for ${medication.name} at ${hours}:${minutes.toString().padStart(2, '0')}`);

        try {
          const notificationId = await Notifications.scheduleNotificationAsync({
            content: {
              title: `💊 Time for ${medication.name}`,
              body: `Take ${medication.dose} ${medication.unit}${medication.purpose ? ` - ${medication.purpose}` : ''}`,
              data: {
                type: 'medication_reminder',
                medicationId: medication.id,
                scheduledTime: time,
              },
              sound: true,
              priority: 'high',
              badge: 1,
              channelId: Platform.OS === 'android' ? 'medication-reminders' : undefined,
            },
            trigger: {
              hour: hours,
              minute: minutes,
              repeats: true, // Daily repeating
            },
          });

          console.log(`✅ Daily reminder scheduled (ID: ${notificationId}) for ${time}`);
          
          notificationIds.push({
            id: notificationId,
            time: time,
            date: 'repeating',
          });
        } catch (error) {
          console.error(`❌ Failed to schedule notification for ${time}:`, error);
        }
      }

      // Step 5: Store notification IDs
      if (notificationIds.length > 0) {
        await this.saveNotificationIds(medication.id, notificationIds);
        console.log(`✅ Saved ${notificationIds.length} notification ID(s) to storage`);
      }

      console.log(`✅ Successfully scheduled ${notificationIds.length} notification(s) for ${medication.name}`);
      
      // Verify scheduled notifications
      try {
        const allScheduled = await Notifications.getAllScheduledNotificationsAsync();
        const medicationNotifications = allScheduled.filter(n => 
          n.content?.data?.medicationId === medication.id
        );
        console.log(`📋 Verification: Found ${medicationNotifications.length} scheduled notification(s) in system`);
      } catch (verifyError) {
        console.warn('⚠️ Could not verify scheduled notifications:', verifyError);
      }

      return notificationIds;
    } catch (error) {
      console.error('❌ Failed to schedule notifications:', error);
      Alert.alert('Error', `Failed to schedule notifications: ${error.message}`);
      return [];
    }
  }
  
  /**
   * Get all scheduled notifications (for debugging)
   */
  async getAllScheduledNotifications() {
    if (!this.isAvailable()) {
      return [];
    }
    try {
      const allNotifications = await Notifications.getAllScheduledNotificationsAsync();
      console.log(`📋 Found ${allNotifications.length} scheduled notifications`);
      return allNotifications;
    } catch (error) {
      console.error('❌ Failed to get scheduled notifications:', error);
      return [];
    }
  }

  /**
   * Cancel all notifications for a medication
   */
  async cancelMedicationNotifications(medicationId) {
    if (!this.isAvailable()) {
      // Silently return in Expo Go (expected behavior)
      return false;
    }
    try {
      console.log('🗑️ Canceling notifications for medication:', medicationId);

      // Get stored notification IDs
      const notificationIds = await this.getNotificationIds(medicationId);

      if (notificationIds && notificationIds.length > 0) {
        for (const item of notificationIds) {
          await Notifications.cancelScheduledNotificationAsync(item.id);
        }
        console.log(`✅ Canceled ${notificationIds.length} notifications`);
      }

      // Remove from storage
      await this.removeNotificationIds(medicationId);

      return true;
    } catch (error) {
      console.error('❌ Failed to cancel notifications:', error);
      return false;
    }
  }

  /**
   * Cancel all medication notifications
   */
  async cancelAllNotifications() {
    if (!this.isAvailable()) {
      // Silently return in Expo Go (expected behavior)
      return false;
    }
    try {
      await Notifications.cancelAllScheduledNotificationsAsync();
      await AsyncStorage.removeItem('medication_notifications');
      console.log('✅ All notifications canceled');
      return true;
    } catch (error) {
      console.error('❌ Failed to cancel all notifications:', error);
      return false;
    }
  }

  /**
   * Get all scheduled notifications
   */
  async getScheduledNotifications() {
    if (!this.isAvailable()) {
      return [];
    }
    try {
      const notifications = await Notifications.getAllScheduledNotificationsAsync();
      return notifications;
    } catch (error) {
      console.error('❌ Failed to get scheduled notifications:', error);
      return [];
    }
  }

  /**
   * Clean up notifications older than 90 days
   */
  async _cleanupOldNotifications() {
    try {
      const raw = await AsyncStorage.getItem('notification_history');
      if (!raw) return [];
      
      const list = JSON.parse(raw);
      const now = new Date();
      const ninetyDaysAgo = new Date(now.getTime() - (90 * 24 * 60 * 60 * 1000));
      
      const filtered = list.filter((n) => {
        const timestamp = n.receivedAt || n.interactedAt;
        if (!timestamp) return false;
        
        const notificationDate = new Date(timestamp);
        return notificationDate >= ninetyDaysAgo;
      });
      
      // Only update if something was removed
      if (filtered.length !== list.length) {
        await AsyncStorage.setItem('notification_history', JSON.stringify(filtered));
        console.log(`🧹 Cleaned up ${list.length - filtered.length} old notifications (older than 90 days)`);
      }
      
      return filtered;
    } catch (error) {
      console.error('❌ Failed to cleanup old notifications:', error);
      return [];
    }
  }

  /**
   * Get locally stored delivered notification history (with auto-cleanup)
   */
  async getNotificationHistory() {
    try {
      // Cleanup returns the filtered list, so we can use it directly
      const cleaned = await this._cleanupOldNotifications();
      return cleaned;
    } catch (error) {
      console.error('❌ Failed to get notification history:', error);
      // Fallback to raw fetch if cleanup fails
      try {
        const raw = await AsyncStorage.getItem('notification_history');
        return raw ? JSON.parse(raw) : [];
      } catch (fallbackError) {
        return [];
      }
    }
  }

  async clearNotificationHistory() {
    try {
      await AsyncStorage.removeItem('notification_history');
      return true;
    } catch (error) {
      console.error('❌ Failed to clear notification history:', error);
      return false;
    }
  }

  async deleteNotificationHistoryEntries(keys) {
    try {
      const raw = await AsyncStorage.getItem('notification_history');
      const list = raw ? JSON.parse(raw) : [];
      const keySet = new Set((keys || []).filter(Boolean));
      const filtered = list.filter((n) => {
        const k = `${n.id || ''}|${n.receivedAt || n.interactedAt || ''}`;
        return !keySet.has(k);
      });
      await AsyncStorage.setItem('notification_history', JSON.stringify(filtered));
      return true;
    } catch (error) {
      console.error('❌ Failed to delete selected history entries:', error);
      return false;
    }
  }

  async _appendHistory(entry) {
    // Clean up old notifications first, then add new one
    const list = await this._cleanupOldNotifications();
    list.unshift(entry);
    // Keep only the most recent 500 notifications
    await AsyncStorage.setItem('notification_history', JSON.stringify(list.slice(0, 500)));
  }

  /**
   * Send simple immediate test notification
   */
  async sendTestNotification() {
    try {
      if (!Notifications) {
        Alert.alert(
          'Notifications Not Available',
          'expo-notifications is not available. This may be because:\n\n' +
          '• You are using Expo Go (limited support)\n' +
          '• Package not installed\n\n' +
          'For full support, build a development build:\n' +
          'eas build --profile development --platform android'
        );
        return false;
      }

      const hasPermission = await this.requestPermissions();
      if (!hasPermission) {
        Alert.alert('Permission Denied', 'Please enable notifications in your device settings.');
        return false;
      }

      // Try immediate notification first (works better in some cases)
      try {
        await Notifications.scheduleNotificationAsync({
          content: {
            title: '💊 Test Notification',
            body: 'This is how your medication reminders will look!',
            sound: true,
            priority: 'high',
            badge: 1,
          },
          trigger: {
            seconds: 2, // 2 seconds from now
          },
        });
        
        Alert.alert('✅ Test Sent!', 'A test notification will appear in 2 seconds!');
        console.log('✅ Test notification scheduled');
        return true;
      } catch (triggerError) {
        // Fallback to date trigger
        const testDate = new Date();
        testDate.setSeconds(testDate.getSeconds() + 2);
        
        await Notifications.scheduleNotificationAsync({
          content: {
            title: '💊 Test Notification',
            body: 'This is how your medication reminders will look!',
            sound: true,
            priority: 'high',
            badge: 1,
          },
          trigger: {
            date: testDate,
          },
        });
        
        Alert.alert('✅ Test Sent!', 'A test notification will appear in 2 seconds!');
        console.log('✅ Test notification scheduled (date trigger)');
        return true;
      }
    } catch (error) {
      console.error('❌ Failed to send test notification:', error);
      Alert.alert(
        'Error',
        `Failed to send test notification:\n\n${error.message}\n\n` +
        `This usually means:\n` +
        `• Notifications not supported in Expo Go\n` +
        `• Need to build development build\n` +
        `• Permission denied`
      );
      return false;
    }
  }
  
  /**
   * Send simple local notification immediately
   */
  async sendSimpleNotification(title, body, seconds = 2) {
    try {
      if (!Notifications) {
        // Silently return in Expo Go (expected behavior)
        return false;
      }

      const hasPermission = await this.requestPermissions();
      if (!hasPermission) {
        console.warn('⚠️ Permission denied');
        return false;
      }

      await Notifications.scheduleNotificationAsync({
        content: {
          title: title || '💊 Medication Reminder',
          body: body || 'Time to take your medication!',
          sound: true,
          priority: 'high',
        },
        trigger: {
          seconds: seconds,
        },
      });

      console.log(`✅ Notification scheduled for ${seconds} seconds`);
      return true;
    } catch (error) {
      console.error('❌ Failed to send notification:', error);
      return false;
    }
  }

  /**
   * Send an immediate chat/message notification (local notification)
   */
  async sendMessageNotification(title, body, data = {}) {
    try {
      if (!Notifications) return false;
      const hasPermission = await this.requestPermissions();
      if (!hasPermission) return false;

      const notificationData = { type: 'doctor_message' };
      if (data && typeof data === 'object') {
        Object.assign(notificationData, data);
      }
      await Notifications.scheduleNotificationAsync({
        content: {
          title: title || 'New Message',
          body: body || 'You received a new message',
          data: notificationData,
          sound: true,
          priority: 'high',
          channelId: Platform.OS === 'android' ? 'messages' : undefined,
        },
        trigger: { seconds: 1 },
      });
      return true;
    } catch (error) {
      console.error('❌ Failed to send message notification:', error);
      return false;
    }
  }
  
  /**
   * Get all scheduled notifications (for debugging)
   */
  async getAllScheduledNotifications() {
    if (!this.isAvailable()) {
      // Silently return in Expo Go (expected behavior)
      return [];
    }
    try {
      const allNotifications = await Notifications.getAllScheduledNotificationsAsync();
      console.log(`📋 Found ${allNotifications.length} scheduled notifications`);
      allNotifications.forEach((notif, index) => {
        const trigger = notif.trigger;
        let triggerInfo = 'Unknown';
        if (trigger?.date) {
          triggerInfo = new Date(trigger.date).toLocaleString();
        } else if (trigger?.seconds) {
          triggerInfo = `${trigger.seconds} seconds from now`;
        }
        console.log(`  ${index + 1}. ID: ${notif.identifier}, Title: ${notif.content.title}, Trigger: ${triggerInfo}`);
      });
      return allNotifications;
    } catch (error) {
      console.error('❌ Failed to get scheduled notifications:', error);
      return [];
    }
  }

  /**
   * Store notification IDs in AsyncStorage
   */
  async saveNotificationIds(medicationId, notificationIds) {
    try {
      const key = `med_notifications_${medicationId}`;
      await AsyncStorage.setItem(key, JSON.stringify(notificationIds));
    } catch (error) {
      console.error('❌ Failed to save notification IDs:', error);
    }
  }

  /**
   * Get notification IDs from AsyncStorage
   */
  async getNotificationIds(medicationId) {
    try {
      const key = `med_notifications_${medicationId}`;
      const data = await AsyncStorage.getItem(key);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('❌ Failed to get notification IDs:', error);
      return [];
    }
  }

  /**
   * Remove notification IDs from AsyncStorage
   */
  async removeNotificationIds(medicationId) {
    try {
      const key = `med_notifications_${medicationId}`;
      await AsyncStorage.removeItem(key);
    } catch (error) {
      console.error('❌ Failed to remove notification IDs:', error);
    }
  }

  /**
   * Check if notifications are enabled in device settings
   */
  async areNotificationsEnabled() {
    if (!this.isAvailable()) {
      return false;
    }
    try {
      const { status } = await Notifications.getPermissionsAsync();
      return status === 'granted';
    } catch (error) {
      console.error('❌ Failed to check notification status:', error);
      return false;
    }
  }

  /**
   * Get notifications from backend API
   */
  async getBackendNotifications(params = {}) {
    try {
      const response = await apiService.get('/notifications', { params });
      if (response.status === 'success') {
        return response.data;
      }
      return { notifications: [], unread_count: 0 };
    } catch (error) {
      console.error('❌ Failed to get backend notifications:', error);
      return { notifications: [], unread_count: 0 };
    }
  }

  /**
   * Mark notification as read
   */
  async markNotificationAsRead(notificationId) {
    try {
      const response = await apiService.post(`/notifications/${notificationId}/read`);
      return response.status === 'success';
    } catch (error) {
      console.error('❌ Failed to mark notification as read:', error);
      return false;
    }
  }

  /**
   * Mark all notifications as read
   */
  async markAllNotificationsAsRead() {
    try {
      const response = await apiService.post('/notifications/read-all');
      return response.status === 'success';
    } catch (error) {
      console.error('❌ Failed to mark all notifications as read:', error);
      return false;
    }
  }

  /**
   * Delete notification
   */
  async deleteNotification(notificationId) {
    try {
      const response = await apiService.delete(`/notifications/${notificationId}`);
      return response.status === 'success';
    } catch (error) {
      console.error('❌ Failed to delete notification:', error);
      return false;
    }
  }

  /**
   * Get unread notification count
   */
  async getUnreadCount() {
    try {
      const response = await apiService.get('/notifications/unread-count');
      if (response.status === 'success') {
        return response.data.unread_count || 0;
      }
      return 0;
    } catch (error) {
      console.error('❌ Failed to get unread count:', error);
      return 0;
    }
  }

  /**
   * Poll backend unread "doctor_message" notifications and show a local OS notification.
   * Uses AsyncStorage to avoid duplicate alerts.
   */
  async pollUnreadDoctorMessagesAndNotify(userId) {
    try {
      if (!userId) return;

      const storageKey = `last_notified_doctor_message_id_${userId}`;
      const rawLast = await AsyncStorage.getItem(storageKey);
      const lastNotifiedId = rawLast ? Number(rawLast) : null;

      const res = await this.getBackendNotifications({ read: false, type: 'doctor_message', per_page: 10 });
      const list = Array.isArray(res?.notifications) ? res.notifications : [];

      const ids = list.map((n) => Number(n?.id)).filter((n) => Number.isFinite(n));
      const maxId = ids.length ? Math.max(...ids) : null;

      // First run: set baseline to avoid spamming old unread notifications
      if (lastNotifiedId == null) {
        if (maxId != null) await AsyncStorage.setItem(storageKey, String(maxId));
        return;
      }

      const newOnes = list
        .filter((n) => Number.isFinite(Number(n?.id)) && Number(n.id) > lastNotifiedId)
        .sort((a, b) => Number(a?.id || 0) - Number(b?.id || 0));

      if (newOnes.length === 0) return;

      const latest = newOnes[newOnes.length - 1];
      const title = latest?.title || 'New Message';
      const body = latest?.message || 'You received a new message';
      const data = latest?.data || {};

      // Try to send push notification if available
      const canNotify = this.isAvailable();
      if (canNotify) {
        await this.sendMessageNotification(title, body, data);
      } else {
        // Fallback: append to local history so in-app notifications still show
        const notificationData = { type: 'doctor_message' };
        if (data && typeof data === 'object') {
          Object.assign(notificationData, data);
        }
        await this._appendHistory({
          id: `backend-${latest?.id || Date.now()}`,
          title,
          body,
          data: notificationData,
          receivedAt: latest?.created_at || new Date().toISOString(),
          source: 'backend',
        });
      }

      const newestId = Number(latest?.id);
      if (Number.isFinite(newestId)) {
        await AsyncStorage.setItem(storageKey, String(newestId));
      }
    } catch (error) {
      // Best-effort, don't crash app
      console.warn('⚠️ pollUnreadDoctorMessagesAndNotify failed:', error?.message || error);
    }
  }
}

export default new NotificationService();

