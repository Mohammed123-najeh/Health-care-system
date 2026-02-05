import { Tabs } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import { Platform } from 'react-native';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import authService from '../services/authService';
import { useBottomBarPrefs } from '../contexts/BottomBarPrefsContext';

export default function TabLayout() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { bottomBarEnabled, bottomBarShortcuts } = useBottomBarPrefs();
  const [userRole, setUserRole] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadUserRole();
  }, []);

  const loadUserRole = async () => {
    try {
      setIsLoading(true);
      const user = await authService.getCurrentUser();
      setUserRole(user?.role || 'user');
    } catch (error) {
      console.log('Could not load user role:', error);
      setUserRole('user');
    } finally {
      setIsLoading(false);
    }
  };

  const isDoctor = userRole === 'doctor';
  const baseHeight = Platform.select({ ios: 88, web: 64, default: 72 });
  const tabBarHeight = baseHeight + (Platform.OS === 'web' ? 12 : Math.max(insets.bottom, Platform.OS === 'ios' ? 0 : 8));

  const href = (id, path, doctorOnly, patientOnly) => {
    if (!bottomBarEnabled || !bottomBarShortcuts.includes(id)) return null;
    if (doctorOnly && !isDoctor) return null;
    if (patientOnly && isDoctor) return null;
    return path;
  };

  const tabBarBaseStyle = {
    backgroundColor: '#ffffff',
    borderTopColor: '#e2e8f0',
    borderTopWidth: 1.5,
    paddingBottom: Platform.OS === 'web' ? 12 : Math.max(insets.bottom, Platform.OS === 'ios' ? 20 : 8),
    paddingTop: 8,
    height: tabBarHeight,
    minHeight: tabBarHeight,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 12,
  };

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: '#6366f1',
        tabBarInactiveTintColor: '#94a3b8',
        tabBarStyle: {
          ...tabBarBaseStyle,
          display: bottomBarEnabled ? 'flex' : 'none',
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '700',
          letterSpacing: -0.2,
          marginTop: -4,
        },
        tabBarIconStyle: {
          marginTop: 4,
        },
        tabBarItemStyle: undefined, // Let tabs distribute evenly
        headerShown: false,
      }}
    >
      {/* Shortcut-eligible: shown in bottom bar only when enabled and selected in Settings */}
      <Tabs.Screen
        name="doctor-home"
        options={{
          title: t('doctor.homepage'),
          tabBarIcon: ({ color, size }) => (
            <MaterialIcons name="home" size={size} color={color} />
          ),
          href: href('doctor-home', '/(tabs)/doctor-home', true, false),
        }}
      />
      <Tabs.Screen
        name="home"
        options={{
          title: t('navigation.home'),
          tabBarIcon: ({ color, size }) => (
            <MaterialIcons name="home" size={size} color={color} />
          ),
          href: href('home', '/(tabs)/home', false, true),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: t('sidebar.settings'),
          tabBarIcon: ({ color, size }) => (
            <MaterialIcons name="settings" size={size} color={color} />
          ),
          href: href('settings', '/(tabs)/settings', true, true),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: t('sidebar.profile'),
          tabBarIcon: ({ color, size }) => (
            <MaterialIcons name="person" size={size} color={color} />
          ),
          href: href('profile', '/(tabs)/profile', false, true),
        }}
      />
      <Tabs.Screen
        name="doctor-profile"
        options={{
          title: t('doctor.myProfile'),
          tabBarIcon: ({ color, size }) => (
            <MaterialIcons name="person" size={size} color={color} />
          ),
          href: href('doctor-profile', '/(tabs)/doctor-profile', true, false),
        }}
      />
      <Tabs.Screen
        name="reports"
        options={{
          title: t('navigation.reports'),
          tabBarIcon: ({ color, size }) => (
            <MaterialIcons name="assignment" size={size} color={color} />
          ),
          href: href('reports', '/(tabs)/reports', false, true),
        }}
      />
      <Tabs.Screen
        name="medications"
        options={{
          title: t('sidebar.medications'),
          tabBarIcon: ({ color, size }) => (
            <MaterialIcons name="medication" size={size} color={color} />
          ),
          href: href('medications', '/(tabs)/medications', false, true),
        }}
      />
      <Tabs.Screen
        name="notifications"
        options={{
          title: t('navigation.notifications'),
          tabBarIcon: ({ color, size }) => (
            <MaterialIcons name="notifications" size={size} color={color} />
          ),
          href: href('notifications', '/(tabs)/notifications', false, true),
        }}
      />
      <Tabs.Screen
        name="doctor-patients"
        options={{
          title: t('sidebar.myPatients'),
          tabBarIcon: ({ color, size }) => (
            <MaterialIcons name="people" size={size} color={color} />
          ),
          href: href('doctor-patients', '/(tabs)/doctor-patients', true, false),
        }}
      />
      <Tabs.Screen
        name="doctor-appointments"
        options={{
          title: t('sidebar.appointments'),
          tabBarIcon: ({ color, size }) => (
            <MaterialIcons name="event" size={size} color={color} />
          ),
          href: href('doctor-appointments', '/(tabs)/doctor-appointments', true, false),
        }}
      />
      <Tabs.Screen
        name="doctor-prescriptions"
        options={{
          title: t('sidebar.prescriptions'),
          tabBarIcon: ({ color, size }) => (
            <MaterialIcons name="description" size={size} color={color} />
          ),
          href: href('doctor-prescriptions', '/(tabs)/doctor-prescriptions', true, false),
        }}
      />
      <Tabs.Screen
        name="doctor-messages"
        options={{
          title: t('sidebar.messages'),
          tabBarIcon: ({ color, size }) => (
            <MaterialIcons name="message" size={size} color={color} />
          ),
          href: href('doctor-messages', '/(tabs)/doctor-messages', true, false),
        }}
      />
      <Tabs.Screen
        name="doctor-notifications"
        options={{
          title: t('sidebar.notifications'),
          tabBarIcon: ({ color, size }) => (
            <MaterialIcons name="notifications" size={size} color={color} />
          ),
          href: href('doctor-notifications', '/(tabs)/doctor-notifications', true, false),
        }}
      />
      <Tabs.Screen
        name="patient-messages"
        options={{ href: null }}
      />
      
      {/* Hidden tabs (accessed through navigation but not shown in tab bar) */}
      <Tabs.Screen
        name="book-appointment"
        options={{ href: null }}
      />
      <Tabs.Screen
        name="appointment-detail"
        options={{ href: null }}
      />
      <Tabs.Screen
        name="patient-appointments"
        options={{ href: null }}
      />
      <Tabs.Screen
        name="doctor-availability"
        options={{ href: null }}
      />
      <Tabs.Screen
        name="doctor-create-prescription"
        options={{ href: null }}
      />
      <Tabs.Screen
        name="report-detail"
        options={{
          href: null,
        }}
      />
      
      <Tabs.Screen
        name="upload-report"
        options={{
          href: null,
        }}
      />

      <Tabs.Screen
        name="add-medication"
        options={{
          href: null,
        }}
      />

      <Tabs.Screen
        name="medication-detail"
        options={{
          href: null,
        }}
      />

      <Tabs.Screen
        name="edit-medication"
        options={{
          href: null,
        }}
      />

      <Tabs.Screen
        name="upload-prescription"
        options={{
          href: null,
        }}
      />

      <Tabs.Screen
        name="patient-prescriptions"
        options={{
          href: null,
        }}
      />

      <Tabs.Screen
        name="health-profile"
        options={{
          href: null,
        }}
      />

      <Tabs.Screen
        name="health-profile-edit"
        options={{
          href: null,
        }}
      />

      <Tabs.Screen
        name="medication-history"
        options={{
          href: null,
        }}
      />

      <Tabs.Screen
        name="chat-medication"
        options={{
          href: null,
        }}
      />

      <Tabs.Screen
        name="emergency"
        options={{
          href: null,
        }}
      />

      <Tabs.Screen
        name="quick-risk"
        options={{
          href: null,
        }}
      />

      <Tabs.Screen
        name="conversation-reports"
        options={{
          href: null,
        }}
      />

      <Tabs.Screen
        name="dr-gemini"
        options={{
          href: null,
        }}
      />

      <Tabs.Screen
        name="pharmacies"
        options={{
          href: null,
        }}
      />

      <Tabs.Screen
        name="overall-health-report"
        options={{
          href: null,
        }}
      />

      {/* Hidden doctor screens */}
      <Tabs.Screen
        name="doctor-profile-edit"
        options={{
          href: null,
        }}
      />
      
      <Tabs.Screen
        name="doctor-search-patients"
        options={{
          href: null,
        }}
      />
      
      <Tabs.Screen
        name="doctor-patient-detail"
        options={{
          href: null,
        }}
      />
      
      <Tabs.Screen
        name="doctor-appointment-detail"
        options={{
          href: null,
        }}
      />
      
      <Tabs.Screen
        name="doctor-prescription-detail"
        options={{
          href: null,
        }}
      />
      
      <Tabs.Screen
        name="doctor-chat"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="doctor-medgemma"
        options={{
          href: null,
        }}
      />
      
      <Tabs.Screen
        name="doctor-visit"
        options={{
          href: null, // Hidden from tab bar
        }}
      />
      
      <Tabs.Screen
        name="doctor-visit-history"
        options={{
          href: null, // Hidden from tab bar
        }}
      />
      
      <Tabs.Screen
        name="privacy-security"
        options={{
          href: null, // Hidden from tab bar
        }}
      />
      
      <Tabs.Screen
        name="connect-to-doctor"
        options={{
          href: null, // Hidden from tab bar, accessible via sidebar
        }}
      />
    </Tabs>
  );
}
