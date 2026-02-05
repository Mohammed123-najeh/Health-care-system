import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Platform } from 'react-native';
import '../global.css';
import 'react-native-reanimated';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { RegistrationProvider } from './contexts/RegistrationContext';
import { BottomBarPrefsProvider } from './contexts/BottomBarPrefsContext';
import './i18n/i18n.config';
import { useEffect, useRef } from 'react';
import Constants from 'expo-constants';
import authService from './services/authService';
import notificationService from './services/notificationService';

const isExpoGo = Constants.executionEnvironment === 'storeClient';
const isWeb = Platform.OS === 'web';
let Notifications = null;

if (!isExpoGo && !isWeb) {
  try {
    Notifications = require('expo-notifications');
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
      }),
    });
  } catch (error) {
    console.warn('⚠️ expo-notifications not available:', error.message);
  }
}

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const router = useRouter();
  const notificationListener = useRef();
  const responseListener = useRef();
  const pollerRef = useRef(null);

  useEffect(() => {
    if (isWeb) return;
    try {
      notificationService.startListeners?.();
    } catch {}

    if (!Notifications || isExpoGo) return;

    // Listen for notifications received while app is foregrounded
    notificationListener.current = Notifications.addNotificationReceivedListener(notification => {
      console.log('🔔 Notification received:', notification);
    });

    // Listen for user interactions with notifications
    responseListener.current = Notifications.addNotificationResponseReceivedListener(response => {
      try {
        console.log('👆 Notification tapped:', response);
        
        const data = response?.notification?.request?.content?.data || {};
        
        // Handle medication reminder notification
        if (data.type === 'medication_reminder' && data.medicationId) {
          // Navigate to medication detail
          router.push(`/(tabs)/medication-detail?id=${data.medicationId}`);
        }

        // Handle message notification (open chat)
        if (data.type === 'doctor_message' && data.sender_id) {
          router.push(`/(tabs)/doctor-chat?userId=${data.sender_id}`);
        }
      } catch (error) {
        console.warn('Notification handler error:', error);
      }
    });

    return () => {
      if (notificationListener.current && Notifications) {
        Notifications.removeNotificationSubscription(notificationListener.current);
      }
      if (responseListener.current && Notifications) {
        Notifications.removeNotificationSubscription(responseListener.current);
      }
    };
  }, []);

  useEffect(() => {
    if (isWeb) return;
    let mounted = true;

    const start = async () => {
      try {
        const user = await authService.getCurrentUser();
        if (!mounted) return;
        if (!user || user.role === 'doctor') return;

        // Prime permissions (best-effort) then poll periodically
        try {
          await notificationService.requestPermissions();
        } catch {}

        pollerRef.current = setInterval(() => {
          try {
            if (notificationService && typeof notificationService.pollUnreadDoctorMessagesAndNotify === 'function') {
              notificationService.pollUnreadDoctorMessagesAndNotify(user.id).catch(() => {});
            }
          } catch (error) {
            // Silent catch to prevent crashes
          }
        }, 12000);
      } catch {
        // Not logged in; do nothing
      }
    };

    start();
    return () => {
      mounted = false;
      if (pollerRef.current) clearInterval(pollerRef.current);
      pollerRef.current = null;
    };
  }, []);

  return (
    <SafeAreaProvider>
      <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
        <RegistrationProvider>
          <BottomBarPrefsProvider>
          <Stack>
            <Stack.Screen name="welcome_page" options={{ headerShown: false }} />
            <Stack.Screen name="(auth)" options={{ headerShown: false }} />
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="(admin)" options={{ headerShown: false }} />
          </Stack>
          <StatusBar style="dark" />
          </BottomBarPrefsProvider>
        </RegistrationProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
