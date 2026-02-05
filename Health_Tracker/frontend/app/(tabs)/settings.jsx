import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  SafeAreaView,
  ScrollView,
  Pressable,
  Switch,
  Alert,
  Modal,
  TouchableOpacity,
  Platform,
  TextInput,
  KeyboardAvoidingView,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import * as ImagePicker from 'expo-image-picker';
import Sidebar from '../components/Sidebar';
import authService from '../services/authService';
import apiService from '../services/api';
import storage from '../utils/storage';
import { changeLanguage } from '../i18n/i18n.config';
import {
  useBottomBarPrefs,
  PATIENT_SHORTCUTS,
  DOCTOR_SHORTCUTS,
} from '../contexts/BottomBarPrefsContext';

export default function Settings() {
  const { t, i18n } = useTranslation();
  const {
    bottomBarEnabled,
    bottomBarShortcuts,
    setEnabledWithSuggested,
    toggleShortcut,
    MAX_SHORTCUTS,
  } = useBottomBarPrefs();
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [notifications, setNotifications] = useState(true);
  const [emailAlerts, setEmailAlerts] = useState(false);
  const [autoBackup, setAutoBackup] = useState(true);
  const [showLanguageModal, setShowLanguageModal] = useState(false);
  const [showApiUrlModal, setShowApiUrlModal] = useState(false);
  const [apiUrl, setApiUrl] = useState('');
  const [currentApiUrl, setCurrentApiUrl] = useState('');
  const [userData, setUserData] = useState(null);
  const [uploadingImage, setUploadingImage] = useState(false);

  const languages = [
    { code: 'en', name: 'English', flag: '🇺🇸', nativeName: 'English' },
    { code: 'es', name: 'Spanish', flag: '🇪🇸', nativeName: 'Español' },
    { code: 'fr', name: 'French', flag: '🇫🇷', nativeName: 'Français' },
    { code: 'de', name: 'German', flag: '🇩🇪', nativeName: 'Deutsch' },
    { code: 'ar', name: 'Arabic', flag: '🇸🇦', nativeName: 'العربية' },
    { code: 'zh', name: 'Chinese', flag: '🇨🇳', nativeName: '中文' },
    { code: 'hi', name: 'Hindi', flag: '🇮🇳', nativeName: 'हिन्दी' },
    { code: 'pt', name: 'Portuguese', flag: '🇵🇹', nativeName: 'Português' },
    { code: 'ru', name: 'Russian', flag: '🇷🇺', nativeName: 'Русский' },
    { code: 'ja', name: 'Japanese', flag: '🇯🇵', nativeName: '日本語' },
  ];

  const toggleSidebar = () => {
    setSidebarVisible(!sidebarVisible);
  };

  // Helper function for cross-platform alerts
  const showAlert = (title, message = '') => {
    if (Platform.OS === 'web') {
      window.alert(message ? `${title}\n\n${message}` : title);
    } else {
      Alert.alert(title, message);
    }
  };

  const handleLogout = () => {
    // Use platform-specific confirmation dialog
    if (Platform.OS === 'web') {
      // For web, use window.confirm
      const confirmed = window.confirm(
        `${t('settings.logout')}\n\n${t('settings.logoutConfirm')}`
      );
      
      if (confirmed) {
        performLogout();
      }
    } else {
      // For mobile, use Alert.alert
      Alert.alert(
        t('settings.logout'),
        t('settings.logoutConfirm'),
        [
          { text: t('common.cancel'), style: 'cancel' },
          {
            text: t('settings.logout'),
            style: 'destructive',
            onPress: performLogout,
          },
        ]
      );
    }
  };

  const performLogout = async () => {
    try {
      await authService.logout();
      router.replace('/welcome_page');
    } catch (error) {
      if (Platform.OS === 'web') {
        window.alert(`${t('common.error')}: Failed to logout`);
      } else {
        Alert.alert(t('common.error'), 'Failed to logout');
      }
    }
  };

  const handleLanguageChange = async (languageCode) => {
    setShowLanguageModal(false);
    const success = await changeLanguage(languageCode);
    
    if (success) {
      const language = languages.find(lang => lang.code === languageCode);
      const message = `${t('settings.languageChangedTo')} ${language.nativeName}`;
      
      if (Platform.OS === 'web') {
        window.alert(`${t('settings.languageUpdated')}\n\n${message}`);
      } else {
        Alert.alert(
          t('settings.languageUpdated'),
          message,
          [{ text: t('common.ok') }]
        );
      }
    }
  };

  const getCurrentLanguage = () => {
    const currentLang = i18n.language || 'en';
    return languages.find(lang => lang.code === currentLang) || languages[0];
  };

  // Load current API URL and user data on component mount
  useEffect(() => {
    const loadApiUrl = async () => {
      try {
        const url = apiService.getBaseURL();
        setCurrentApiUrl(url);
      } catch (error) {
        console.error('Error loading API URL:', error);
      }
    };
    loadApiUrl();
    loadUserData();
  }, []);

  const loadUserData = async () => {
    try {
      const user = await authService.getCurrentUser();
      setUserData(user);
    } catch (error) {
      console.error('Failed to load user data:', error);
    }
  };

  const handleProfileImageUpload = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        showAlert('Permission Required', 'Please grant permission to access your photos.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (result.canceled || !result.assets[0]) return;

      setUploadingImage(true);
      const imageUri = result.assets[0].uri;

      // Create form data
      const formData = new FormData();
      formData.append('profile_picture', {
        uri: imageUri,
        type: 'image/jpeg',
        name: `profile_${Date.now()}.jpg`,
      });

      // Upload to backend using direct fetch (FormData needs special handling)
      const token = await storage.getToken();
      const baseURL = apiService.getBaseURL();
      const url = `${baseURL}/user/update-profile-picture`;
      
      const uploadHeaders = {
        'Accept': 'application/json',
      };
      if (token) {
        uploadHeaders['Authorization'] = `Bearer ${token}`;
      }
      const fetchOptions = {
        method: 'POST',
        headers: uploadHeaders,
        body: formData,
      };

      const fetchResponse = await fetch(url, fetchOptions);
      const response = await fetchResponse.json();

      if (response.status === 'success' || response.data) {
        // Reload user data
        await loadUserData();
        showAlert('Success', 'Profile picture updated successfully!');
      }
    } catch (error) {
      console.error('Error uploading profile picture:', error);
      showAlert('Error', error.response?.data?.message || 'Failed to upload profile picture');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleOpenApiUrlModal = () => {
    setApiUrl(currentApiUrl.replace('/api', ''));
    setShowApiUrlModal(true);
  };

  const handleSaveApiUrl = async () => {
    try {
      if (!apiUrl.trim()) {
        showAlert('Error', 'Please enter a valid API URL');
        return;
      }

      // Validate URL format
      if (!apiUrl.startsWith('http://') && !apiUrl.startsWith('https://')) {
        showAlert('Error', 'URL must start with http:// or https://');
        return;
      }

      // Set the API URL
      await apiService.setBaseURL(apiUrl);
      const newUrl = apiService.getBaseURL();
      setCurrentApiUrl(newUrl);
      setShowApiUrlModal(false);
      showAlert('Success', `API URL updated to:\n${newUrl}`);
    } catch (error) {
      showAlert('Error', error.message || 'Failed to update API URL');
    }
  };

  const handleTestConnection = async () => {
    try {
      const testUrl = apiUrl.trim();
      if (!testUrl) {
        showAlert('Error', 'Please enter a URL to test');
        return;
      }

      const fullUrl = testUrl.endsWith('/api') ? testUrl : `${testUrl.replace(/\/$/, '')}/api`;
      
      // Test connection
      const response = await fetch(`${fullUrl}/login`, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
        },
      });

      if (response.ok || response.status === 405) { // 405 is expected for GET /login
        showAlert('Connection Success', `Server is reachable at:\n${fullUrl}`);
      } else {
        showAlert('Connection Failed', `Server responded with status: ${response.status}`);
      }
    } catch (error) {
      showAlert('Connection Failed', `Cannot reach server:\n${error.message}\n\nMake sure:\n1. Backend server is running\n2. You're on the same network\n3. IP address is correct`);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#f8fafc' }}>
      {/* Header with Gradient */}
      <LinearGradient
        colors={['#667eea', '#764ba2']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{
          paddingHorizontal: 20,
          paddingTop: 16,
          paddingBottom: 24,
          borderBottomLeftRadius: 30,
          borderBottomRightRadius: 30,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Pressable
            onPress={toggleSidebar}
            style={{
              width: 40,
              height: 40,
              borderRadius: 12,
              backgroundColor: 'rgba(255,255,255,0.2)',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <MaterialIcons name="menu" size={22} color="white" />
          </Pressable>

          <View style={{ flex: 1, marginLeft: 16 }}>
            <Text style={{ fontSize: 28, fontWeight: '800', color: 'white' }}>
              {t('settings.title')}
            </Text>
            <Text style={{ fontSize: 14, color: 'rgba(255,255,255,0.9)', marginTop: 2 }}>
              {t('settings.subtitle')}
            </Text>
          </View>

          <Pressable
            onPress={() => router.replace('/(tabs)/profile')}
            style={{
              width: 40,
              height: 40,
              borderRadius: 12,
              backgroundColor: 'rgba(255,255,255,0.2)',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <MaterialIcons name="close" size={22} color="white" />
          </Pressable>
        </View>
      </LinearGradient>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 20 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Quick Actions Grid */}
        <View style={{ marginBottom: 24 }}>
          <Text style={{ fontSize: 18, fontWeight: '700', color: '#1e293b', marginBottom: 16 }}>
            {t('settings.quickActions')}
          </Text>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <Pressable
              onPress={() => router.push('/(tabs)/profile')}
              style={{
                flex: 1,
                backgroundColor: 'white',
                borderRadius: 20,
                padding: 20,
                alignItems: 'center',
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.1,
                shadowRadius: 12,
                elevation: 4,
              }}
            >
              <View
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: 16,
                  backgroundColor: '#dbeafe',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 12,
                }}
              >
                <MaterialIcons name="person" size={28} color="#3b82f6" />
              </View>
              <Text style={{ fontSize: 14, fontWeight: '700', color: '#1e293b' }}>
                {t('settings.profile')}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => router.push('/(tabs)/reports')}
              style={{
                flex: 1,
                backgroundColor: 'white',
                borderRadius: 20,
                padding: 20,
                alignItems: 'center',
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.1,
                shadowRadius: 12,
                elevation: 4,
              }}
            >
              <View
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: 16,
                  backgroundColor: '#d1fae5',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 12,
                }}
              >
                <MaterialIcons name="assignment" size={28} color="#10b981" />
              </View>
              <Text style={{ fontSize: 14, fontWeight: '700', color: '#1e293b' }}>
                {t('navigation.reports')}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => showAlert(t('settings.help'), 'Help center coming soon')}
              style={{
                flex: 1,
                backgroundColor: 'white',
                borderRadius: 20,
                padding: 20,
                alignItems: 'center',
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.1,
                shadowRadius: 12,
                elevation: 4,
              }}
            >
              <View
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: 16,
                  backgroundColor: '#fef3c7',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 12,
                }}
              >
                <MaterialIcons name="help-outline" size={28} color="#f59e0b" />
              </View>
              <Text style={{ fontSize: 14, fontWeight: '700', color: '#1e293b' }}>
                {t('settings.help')}
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Notifications Card */}
        <View
          style={{
            backgroundColor: 'white',
            borderRadius: 24,
            padding: 20,
            marginBottom: 16,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.1,
            shadowRadius: 12,
            elevation: 4,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 20 }}>
            <View
              style={{
                width: 48,
                height: 48,
                borderRadius: 14,
                backgroundColor: '#dbeafe',
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: 14,
              }}
            >
              <MaterialIcons name="notifications" size={26} color="#3b82f6" />
            </View>
            <Text style={{ fontSize: 20, fontWeight: '800', color: '#0f172a' }}>
              {t('settings.notifications')}
            </Text>
          </View>

          <View style={{ gap: 16 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 16, fontWeight: '600', color: '#1e293b', marginBottom: 4 }}>
                  {t('settings.pushNotifications')}
                </Text>
                <Text style={{ fontSize: 13, color: '#64748b' }}>
                  {t('settings.pushDesc')}
                </Text>
              </View>
              <Switch
                value={notifications}
                onValueChange={setNotifications}
                trackColor={{ false: '#cbd5e1', true: '#3b82f6' }}
                thumbColor="white"
                ios_backgroundColor="#cbd5e1"
              />
            </View>

            <View style={{ height: 1, backgroundColor: '#f1f5f9' }} />

            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 16, fontWeight: '600', color: '#1e293b', marginBottom: 4 }}>
                  {t('settings.emailAlerts')}
                </Text>
                <Text style={{ fontSize: 13, color: '#64748b' }}>
                  {t('settings.emailDesc')}
                </Text>
              </View>
              <Switch
                value={emailAlerts}
                onValueChange={setEmailAlerts}
                trackColor={{ false: '#cbd5e1', true: '#3b82f6' }}
                thumbColor="white"
                ios_backgroundColor="#cbd5e1"
              />
            </View>
          </View>
        </View>

        {/* Bottom bar – optional bar with user‑chosen shortcuts */}
        <View
          style={{
            backgroundColor: 'white',
            borderRadius: 24,
            padding: 20,
            marginBottom: 16,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.1,
            shadowRadius: 12,
            elevation: 4,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 20 }}>
            <View
              style={{
                width: 48,
                height: 48,
                borderRadius: 14,
                backgroundColor: '#e0e7ff',
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: 14,
              }}
            >
              <MaterialIcons name="view-module" size={26} color="#6366f1" />
            </View>
            <Text style={{ fontSize: 20, fontWeight: '800', color: '#0f172a' }}>
              {t('settings.bottomBar')}
            </Text>
          </View>

          <View style={{ gap: 16 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 16, fontWeight: '600', color: '#1e293b', marginBottom: 4 }}>
                  {t('settings.showBottomBar')}
                </Text>
                <Text style={{ fontSize: 13, color: '#64748b' }}>
                  {t('settings.showBottomBarDesc')}
                </Text>
              </View>
              <Switch
                value={bottomBarEnabled}
                onValueChange={(v) => setEnabledWithSuggested(v)}
                trackColor={{ false: '#cbd5e1', true: '#6366f1' }}
                thumbColor="white"
                ios_backgroundColor="#cbd5e1"
              />
            </View>

            {bottomBarEnabled && (
              <>
                <View style={{ height: 1, backgroundColor: '#f1f5f9' }} />
                <View>
                  <Text style={{ fontSize: 15, fontWeight: '600', color: '#1e293b', marginBottom: 8 }}>
                    {t('settings.bottomBarShortcuts')}
                  </Text>
                  <Text style={{ fontSize: 13, color: '#64748b', marginBottom: 12 }}>
                    {t('settings.bottomBarShortcutsHint')}
                  </Text>
                  <View style={{ gap: 8 }}>
                    {(userData?.role === 'doctor' ? DOCTOR_SHORTCUTS : PATIENT_SHORTCUTS).map((s) => {
                      const on = bottomBarShortcuts.includes(s.id);
                      const canAdd = on || bottomBarShortcuts.length < MAX_SHORTCUTS;
                      return (
                        <Pressable
                          key={s.id}
                          onPress={() => canAdd && toggleShortcut(s.id)}
                          style={({ pressed }) => ({
                            flexDirection: 'row',
                            alignItems: 'center',
                            paddingVertical: 12,
                            paddingHorizontal: 14,
                            borderRadius: 12,
                            backgroundColor: on ? '#eef2ff' : pressed ? '#f8fafc' : '#f8fafc',
                            borderWidth: 1,
                            borderColor: on ? '#6366f1' : '#e2e8f0',
                            opacity: canAdd ? 1 : 0.6,
                          })}
                        >
                          <View
                            style={{
                              width: 36,
                              height: 36,
                              borderRadius: 10,
                              backgroundColor: on ? '#c7d2fe' : '#e2e8f0',
                              alignItems: 'center',
                              justifyContent: 'center',
                              marginRight: 12,
                            }}
                          >
                            <MaterialIcons
                              name={s.icon}
                              size={18}
                              color={on ? '#6366f1' : '#64748b'}
                            />
                          </View>
                          <Text
                            style={{
                              flex: 1,
                              fontSize: 15,
                              fontWeight: '600',
                              color: on ? '#4338ca' : '#475569',
                            }}
                          >
                            {t(s.labelKey)}
                          </Text>
                          <View
                            style={{
                              width: 22,
                              height: 22,
                              borderRadius: 11,
                              borderWidth: 2,
                              borderColor: on ? '#6366f1' : '#cbd5e1',
                              backgroundColor: on ? '#6366f1' : 'transparent',
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                          >
                            {on && <MaterialIcons name="check" size={14} color="#fff" />}
                          </View>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              </>
            )}
          </View>
        </View>

        {/* Data & Privacy Card */}
        <View
          style={{
            backgroundColor: 'white',
            borderRadius: 24,
            padding: 20,
            marginBottom: 16,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.1,
            shadowRadius: 12,
            elevation: 4,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 20 }}>
            <View
              style={{
                width: 48,
                height: 48,
                borderRadius: 14,
                backgroundColor: '#d1fae5',
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: 14,
              }}
            >
              <MaterialIcons name="shield" size={26} color="#10b981" />
            </View>
            <Text style={{ fontSize: 20, fontWeight: '800', color: '#0f172a' }}>
              {t('settings.dataPrivacy')}
            </Text>
          </View>

          <View style={{ gap: 12 }}>
            <Pressable
              onPress={() => showAlert('Auto Backup', 'Your data is backed up automatically')}
              style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}
            >
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 16, fontWeight: '600', color: '#1e293b', marginBottom: 4 }}>
                  {t('settings.autoBackup')}
                </Text>
                <Text style={{ fontSize: 13, color: '#64748b' }}>
                  {t('settings.backupDesc')}
                </Text>
              </View>
              <Switch
                value={autoBackup}
                onValueChange={setAutoBackup}
                trackColor={{ false: '#cbd5e1', true: '#10b981' }}
                thumbColor="white"
                ios_backgroundColor="#cbd5e1"
              />
            </Pressable>

            <View style={{ height: 1, backgroundColor: '#f1f5f9' }} />

            <Pressable
              onPress={() => showAlert('Privacy Policy', 'View privacy policy')}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingVertical: 8,
                opacity: pressed ? 0.6 : 1,
              })}
            >
              <Text style={{ fontSize: 16, fontWeight: '600', color: '#1e293b' }}>
                {t('settings.privacyPolicy')}
              </Text>
              <MaterialIcons name="chevron-right" size={24} color="#94a3b8" />
            </Pressable>

            <View style={{ height: 1, backgroundColor: '#f1f5f9' }} />

            <Pressable
              onPress={() => showAlert('Terms', 'View terms of service')}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingVertical: 8,
                opacity: pressed ? 0.6 : 1,
              })}
            >
              <Text style={{ fontSize: 16, fontWeight: '600', color: '#1e293b' }}>
                {t('settings.termsOfService')}
              </Text>
              <MaterialIcons name="chevron-right" size={24} color="#94a3b8" />
            </Pressable>
          </View>
        </View>

        {/* Account Settings Card */}
        <View
          style={{
            backgroundColor: 'white',
            borderRadius: 24,
            padding: 20,
            marginBottom: 16,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.1,
            shadowRadius: 12,
            elevation: 4,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 20 }}>
            <View
              style={{
                width: 48,
                height: 48,
                borderRadius: 14,
                backgroundColor: '#fae8ff',
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: 14,
              }}
            >
              <MaterialIcons name="account-circle" size={26} color="#a855f7" />
            </View>
            <Text style={{ fontSize: 20, fontWeight: '800', color: '#0f172a' }}>
              {t('settings.account')}
            </Text>
          </View>

          <View style={{ gap: 12 }}>
            <Pressable
              onPress={handleProfileImageUpload}
              disabled={uploadingImage}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                paddingVertical: 8,
                opacity: pressed || uploadingImage ? 0.6 : 1,
              })}
            >
              <View
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 10,
                  backgroundColor: '#e0f2fe',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: 12,
                }}
              >
                <MaterialIcons name="photo-camera" size={20} color="#0284c7" />
              </View>
              <Text style={{ fontSize: 16, fontWeight: '600', color: '#1e293b', flex: 1 }}>
                {uploadingImage ? 'Uploading...' : 'Update Profile Picture'}
              </Text>
            </Pressable>

            <View style={{ height: 1, backgroundColor: '#f1f5f9', marginVertical: 4 }} />

            <Pressable
              onPress={() => showAlert('Password', 'Change password coming soon')}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                paddingVertical: 8,
                opacity: pressed ? 0.6 : 1,
              })}
            >
              <View
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 10,
                  backgroundColor: '#fef3c7',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: 12,
                }}
              >
                <MaterialIcons name="lock" size={20} color="#f59e0b" />
              </View>
              <Text style={{ fontSize: 16, fontWeight: '600', color: '#1e293b', flex: 1 }}>
                {t('settings.changePassword')}
              </Text>
            </Pressable>

            <View style={{ height: 1, backgroundColor: '#f1f5f9', marginVertical: 4 }} />

            <Pressable
              onPress={() => setShowLanguageModal(true)}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                paddingVertical: 8,
                opacity: pressed ? 0.6 : 1,
              })}
            >
              <View
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 10,
                  backgroundColor: '#e0e7ff',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: 12,
                }}
              >
                <Text style={{ fontSize: 20 }}>{getCurrentLanguage().flag}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 16, fontWeight: '600', color: '#1e293b' }}>
                  {t('settings.language')}
                </Text>
                <Text style={{ fontSize: 13, color: '#64748b', marginTop: 2 }}>
                  {getCurrentLanguage().nativeName}
                </Text>
              </View>
            </Pressable>

            <View style={{ height: 1, backgroundColor: '#f1f5f9', marginVertical: 4 }} />

            <Pressable
              onPress={handleOpenApiUrlModal}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                paddingVertical: 8,
                opacity: pressed ? 0.6 : 1,
              })}
            >
              <View
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 10,
                  backgroundColor: '#e0f2fe',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: 12,
                }}
              >
                <MaterialIcons name="settings-ethernet" size={20} color="#0284c7" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 16, fontWeight: '600', color: '#1e293b' }}>
                  Server URL
                </Text>
                <Text style={{ fontSize: 12, color: '#64748b', marginTop: 2 }} numberOfLines={1}>
                  {currentApiUrl.replace('/api', '')}
                </Text>
              </View>
            </Pressable>

            <View style={{ height: 1, backgroundColor: '#f1f5f9', marginVertical: 4 }} />

            <Pressable
              onPress={() => showAlert('Biometric', 'Biometric settings coming soon')}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                paddingVertical: 8,
                opacity: pressed ? 0.6 : 1,
              })}
            >
              <View
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 10,
                  backgroundColor: '#fce7f3',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: 12,
                }}
              >
                <MaterialIcons name="fingerprint" size={20} color="#ec4899" />
              </View>
              <Text style={{ fontSize: 16, fontWeight: '600', color: '#1e293b', flex: 1 }}>
                {t('settings.biometric')}
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Logout Button */}
        <Pressable
          onPress={handleLogout}
          style={({ pressed }) => ({
            backgroundColor: 'white',
            borderRadius: 20,
            padding: 20,
            marginBottom: 16,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            shadowColor: '#ef4444',
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: pressed ? 0.2 : 0.12,
            shadowRadius: 12,
            elevation: pressed ? 6 : 4,
            borderWidth: 2,
            borderColor: '#fecaca',
            transform: [{ scale: pressed ? 0.98 : 1 }],
          })}
        >
          <View
            style={{
              width: 48,
              height: 48,
              borderRadius: 12,
              backgroundColor: '#fee2e2',
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: 12,
            }}
          >
            <MaterialIcons name="logout" size={24} color="#dc2626" />
          </View>
          <Text style={{ fontSize: 18, fontWeight: '800', color: '#dc2626' }}>
            {t('settings.logout')}
          </Text>
        </Pressable>

        {/* About Section */}
        <View
          style={{
            backgroundColor: 'white',
            borderRadius: 24,
            padding: 24,
            marginBottom: 20,
            alignItems: 'center',
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.1,
            shadowRadius: 12,
            elevation: 4,
          }}
        >
          <View
            style={{
              width: 64,
              height: 64,
              borderRadius: 20,
              backgroundColor: '#f0f9ff',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 16,
            }}
          >
            <MaterialIcons name="favorite" size={32} color="#0ea5e9" />
          </View>
          <Text style={{ fontSize: 18, fontWeight: '800', color: '#0f172a', marginBottom: 6 }}>
            Health Tracker
          </Text>
          <Text style={{ fontSize: 14, color: '#64748b', marginBottom: 4 }}>
            {t('settings.appVersion')}
          </Text>
          <Text style={{ fontSize: 13, color: '#94a3b8', textAlign: 'center', marginTop: 8 }}>
            {t('settings.madeWith')}
          </Text>
        </View>
      </ScrollView>

      {/* API URL Configuration Modal */}
      <Modal
        visible={showApiUrlModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowApiUrlModal(false)}
      >
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View
            style={{
              flex: 1,
              backgroundColor: 'rgba(0,0,0,0.5)',
              justifyContent: 'flex-end',
            }}
          >
            <TouchableOpacity
              style={{ flex: 1 }}
              activeOpacity={1}
              onPress={() => setShowApiUrlModal(false)}
            />
            
            <View
              style={{
                backgroundColor: 'white',
                borderTopLeftRadius: 30,
                borderTopRightRadius: 30,
                paddingTop: 20,
                paddingBottom: 40,
                maxHeight: '80%',
              }}
            >
              {/* Modal Header */}
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingHorizontal: 24,
                  marginBottom: 20,
                }}
              >
                <Text style={{ fontSize: 24, fontWeight: '800', color: '#0f172a' }}>
                  Server Configuration
                </Text>
                <Pressable
                  onPress={() => setShowApiUrlModal(false)}
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 18,
                    backgroundColor: '#f1f5f9',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <MaterialIcons name="close" size={20} color="#64748b" />
                </Pressable>
              </View>

              {/* API URL Input */}
              <View style={{ paddingHorizontal: 24, gap: 16 }}>
                <View>
                  <Text style={{ fontSize: 16, fontWeight: '600', color: '#1e293b', marginBottom: 8 }}>
                    Backend Server URL
                  </Text>
                  <Text style={{ fontSize: 13, color: '#64748b', marginBottom: 12 }}>
                    Enter your server URL (e.g., http://192.168.1.100:8000 or https://api.example.com)
                  </Text>
                  <TextInput
                    style={{
                      backgroundColor: '#f8fafc',
                      borderRadius: 12,
                      padding: 16,
                      fontSize: 16,
                      color: '#1e293b',
                      borderWidth: 1,
                      borderColor: '#e2e8f0',
                    }}
                    value={apiUrl}
                    onChangeText={setApiUrl}
                    placeholder="http://192.168.1.100:8000"
                    placeholderTextColor="#94a3b8"
                    autoCapitalize="none"
                    autoCorrect={false}
                    keyboardType="url"
                  />
                  <Text style={{ fontSize: 12, color: '#64748b', marginTop: 8 }}>
                    Current: {currentApiUrl.replace('/api', '')}
                  </Text>
                </View>

                {/* Buttons */}
                <View style={{ flexDirection: 'row', gap: 12, marginTop: 8 }}>
                  <Pressable
                    onPress={handleTestConnection}
                    style={{
                      flex: 1,
                      backgroundColor: '#f1f5f9',
                      borderRadius: 12,
                      padding: 16,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Text style={{ fontSize: 16, fontWeight: '600', color: '#475569' }}>
                      Test Connection
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={handleSaveApiUrl}
                    style={{
                      flex: 1,
                      backgroundColor: '#667eea',
                      borderRadius: 12,
                      padding: 16,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Text style={{ fontSize: 16, fontWeight: '600', color: 'white' }}>
                      Save
                    </Text>
                  </Pressable>
                </View>

                {/* Info Box */}
                <View
                  style={{
                    backgroundColor: '#f0f9ff',
                    borderRadius: 12,
                    padding: 16,
                    marginTop: 8,
                    borderWidth: 1,
                    borderColor: '#bae6fd',
                  }}
                >
                  <Text style={{ fontSize: 14, fontWeight: '600', color: '#0369a1', marginBottom: 4 }}>
                    💡 Tips for Different Networks:
                  </Text>
                  <Text style={{ fontSize: 12, color: '#075985', lineHeight: 18 }}>
                    • Home Network: Use your local IP (check with ipconfig){'\n'}
                    • Different Network: You need to deploy your backend to a cloud server{'\n'}
                    • Or use ngrok/tunneling service for development
                  </Text>
                </View>
              </View>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Language Selection Modal */}
      <Modal
        visible={showLanguageModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowLanguageModal(false)}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: 'rgba(0,0,0,0.5)',
            justifyContent: 'flex-end',
          }}
        >
          <TouchableOpacity
            style={{ flex: 1 }}
            activeOpacity={1}
            onPress={() => setShowLanguageModal(false)}
          />
          
          <View
            style={{
              backgroundColor: 'white',
              borderTopLeftRadius: 30,
              borderTopRightRadius: 30,
              paddingTop: 20,
              paddingBottom: 40,
              maxHeight: '80%',
            }}
          >
            {/* Modal Header */}
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingHorizontal: 24,
                marginBottom: 20,
              }}
            >
              <Text style={{ fontSize: 24, fontWeight: '800', color: '#0f172a' }}>
                {t('settings.selectLanguage')}
              </Text>
              <Pressable
                onPress={() => setShowLanguageModal(false)}
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 18,
                  backgroundColor: '#f1f5f9',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <MaterialIcons name="close" size={20} color="#64748b" />
              </Pressable>
            </View>

            {/* Language List */}
            <ScrollView
              style={{ paddingHorizontal: 24 }}
              showsVerticalScrollIndicator={false}
            >
              {languages.map((language) => (
                <Pressable
                  key={language.code}
                  onPress={() => handleLanguageChange(language.code)}
                  style={({ pressed }) => ({
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingVertical: 16,
                    paddingHorizontal: 16,
                    marginBottom: 8,
                    borderRadius: 16,
                    backgroundColor: i18n.language === language.code ? '#f0f9ff' : pressed ? '#f8fafc' : 'white',
                    borderWidth: 2,
                    borderColor: i18n.language === language.code ? '#0ea5e9' : '#f1f5f9',
                  })}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                    <Text style={{ fontSize: 32, marginRight: 16 }}>
                      {language.flag}
                    </Text>
                    <View>
                      <Text
                        style={{
                          fontSize: 17,
                          fontWeight: '700',
                          color: i18n.language === language.code ? '#0369a1' : '#0f172a',
                        }}
                      >
                        {language.nativeName}
                      </Text>
                      <Text style={{ fontSize: 14, color: '#64748b', marginTop: 2 }}>
                        {language.name}
                      </Text>
                    </View>
                  </View>

                  {i18n.language === language.code && (
                    <View
                      style={{
                        width: 28,
                        height: 28,
                        borderRadius: 14,
                        backgroundColor: '#0ea5e9',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <MaterialIcons name="check" size={18} color="white" />
                    </View>
                  )}
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Sidebar */}
      <Sidebar
        visible={sidebarVisible}
        onClose={() => setSidebarVisible(false)}
        currentScreen="/(tabs)/settings"
      />
    </SafeAreaView>
  );
}
