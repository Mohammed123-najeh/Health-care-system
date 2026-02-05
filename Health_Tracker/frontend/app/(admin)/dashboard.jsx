import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  SafeAreaView,
  ScrollView,
  Pressable,
  ActivityIndicator,
  Alert,
  Platform,
  Dimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import i18n from '../i18n/i18n.config';
import apiService from '../services/api';
import authService from '../services/authService';

const { width: screenWidth } = Dimensions.get('window');
const isWeb = Platform.OS === 'web';

export default function AdminDashboard() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [loading, setLoading] = useState(true);
  const [dashboardData, setDashboardData] = useState(null);
  const [userManagementVisible, setUserManagementVisible] = useState(false);
  const [analyticsVisible, setAnalyticsVisible] = useState(false);
  const currentLanguage = i18n.language || 'en';
  const isRTL = currentLanguage === 'ar';

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      const response = await apiService.get('/admin/analytics/dashboard');
      if (response.status === 'success') {
        setDashboardData(response.data);
      }
    } catch (error) {
      console.error('Failed to load dashboard:', error);
      Alert.alert(t('admin.dashboard.error'), t('admin.dashboard.failedToLoad'));
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await authService.logout();
      router.replace('/welcome_page');
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: '#ffffff', justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#6366f1" />
        <Text style={{ marginTop: 16, color: '#64748b' }}>{t('admin.dashboard.loadingDashboard')}</Text>
      </SafeAreaView>
    );
  }

  // Web Layout - Modern Admin Dashboard
  if (isWeb) {
    return (
      <View style={{ flex: 1, flexDirection: 'row', backgroundColor: '#f8fafc' }}>
        {/* Sidebar Navigation */}
        <View style={{
          width: 280,
          backgroundColor: '#ffffff',
          borderRightWidth: 1,
          borderRightColor: '#e2e8f0',
          paddingTop: 24,
          paddingBottom: 24,
          shadowColor: '#000',
          shadowOffset: { width: 2, height: 0 },
          shadowOpacity: 0.05,
          shadowRadius: 8,
          elevation: 3,
        }}>
          <View style={{ paddingHorizontal: 24, marginBottom: 32 }}>
            <Text style={{ fontSize: 24, fontWeight: '800', color: '#1e293b', marginBottom: 4 }}>
              {t('admin.dashboard.title')}
            </Text>
            <Text style={{ fontSize: 13, color: '#64748b' }}>
              {t('admin.dashboard.subtitle')}
            </Text>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            <Pressable
              onPress={() => router.push('/(admin)/dashboard')}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                paddingVertical: 14,
                paddingHorizontal: 24,
                backgroundColor: '#6366f1',
                marginHorizontal: 12,
                borderRadius: 12,
                marginBottom: 8,
                opacity: pressed ? 0.8 : 1,
              })}
            >
              <MaterialIcons name="dashboard" size={20} color="#ffffff" />
              <Text style={{ fontSize: 15, fontWeight: '600', color: '#ffffff', marginLeft: 12 }}>
                Dashboard
              </Text>
            </Pressable>

            <Pressable
              onPress={() => router.push('/(admin)/user-management')}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                paddingVertical: 14,
                paddingHorizontal: 24,
                marginHorizontal: 12,
                borderRadius: 12,
                marginBottom: 8,
                backgroundColor: pressed ? '#f1f5f9' : 'transparent',
                opacity: pressed ? 0.8 : 1,
              })}
            >
              <MaterialIcons name="people" size={20} color="#64748b" />
              <Text style={{ fontSize: 15, fontWeight: '600', color: '#1e293b', marginLeft: 12 }}>
                {t('admin.dashboard.userManagement')}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => router.push('/(admin)/analytics')}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                paddingVertical: 14,
                paddingHorizontal: 24,
                marginHorizontal: 12,
                borderRadius: 12,
                marginBottom: 8,
                backgroundColor: pressed ? '#f1f5f9' : 'transparent',
                opacity: pressed ? 0.8 : 1,
              })}
            >
              <MaterialIcons name="analytics" size={20} color="#64748b" />
              <Text style={{ fontSize: 15, fontWeight: '600', color: '#1e293b', marginLeft: 12 }}>
                {t('admin.dashboard.analyticsInsights')}
              </Text>
            </Pressable>
          </ScrollView>

          <View style={{ paddingHorizontal: 24, paddingTop: 24, borderTopWidth: 1, borderTopColor: '#e2e8f0', marginTop: 'auto' }}>
            <Pressable
              onPress={() => router.push('/(tabs)/home')}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                paddingVertical: 12,
                paddingHorizontal: 16,
                borderRadius: 10,
                backgroundColor: pressed ? '#f1f5f9' : 'transparent',
                marginBottom: 8,
              })}
            >
              <MaterialIcons name="home" size={18} color="#64748b" />
              <Text style={{ fontSize: 14, fontWeight: '600', color: '#64748b', marginLeft: 10 }}>
                Back to App
              </Text>
            </Pressable>
            <Pressable
              onPress={handleLogout}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                paddingVertical: 12,
                paddingHorizontal: 16,
                borderRadius: 10,
                backgroundColor: pressed ? '#fee2e2' : 'transparent',
              })}
            >
              <MaterialIcons name="logout" size={18} color="#ef4444" />
              <Text style={{ fontSize: 14, fontWeight: '600', color: '#ef4444', marginLeft: 10 }}>
                Logout
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Main Content Area */}
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 32 }}
          showsVerticalScrollIndicator={true}
        >
          {/* Header */}
          <View style={{ marginBottom: 32 }}>
            <Text style={{ fontSize: 32, fontWeight: '800', color: '#1e293b', marginBottom: 8 }}>
              Admin Dashboard
            </Text>
            <Text style={{ fontSize: 16, color: '#64748b' }}>
              Overview of your health care system
            </Text>
          </View>

          {/* Stats Grid - 4 columns on web */}
          {dashboardData?.user_metrics && (
            <View style={{ marginBottom: 32 }}>
              <Text style={{ fontSize: 20, fontWeight: '700', color: '#1e293b', marginBottom: 20 }}>
                {t('admin.dashboard.userMetrics')}
              </Text>
              <View style={{ 
                flexDirection: 'row', 
                flexWrap: 'wrap', 
                gap: 20,
              }}>
                <View style={{
                  flex: 1,
                  minWidth: 240,
                  maxWidth: 300,
                  backgroundColor: '#ffffff',
                  borderRadius: 16,
                  padding: 24,
                  borderWidth: 1,
                  borderColor: '#e2e8f0',
                  shadowColor: '#000',
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.05,
                  shadowRadius: 8,
                  elevation: 2,
                }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
                    <View style={{
                      width: 48,
                      height: 48,
                      borderRadius: 12,
                      backgroundColor: '#dbeafe',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginRight: 12,
                    }}>
                      <MaterialIcons name="people" size={24} color="#3b82f6" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 13, color: '#64748b', fontWeight: '600', marginBottom: 4 }}>
                        {t('admin.dashboard.totalUsers')}
                      </Text>
                      <Text style={{ fontSize: 32, fontWeight: '800', color: '#1e293b' }}>
                        {dashboardData.user_metrics.total_users}
                      </Text>
                    </View>
                  </View>
                </View>

                <View style={{
                  flex: 1,
                  minWidth: 240,
                  maxWidth: 300,
                  backgroundColor: '#ffffff',
                  borderRadius: 16,
                  padding: 24,
                  borderWidth: 1,
                  borderColor: '#e2e8f0',
                  shadowColor: '#000',
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.05,
                  shadowRadius: 8,
                  elevation: 2,
                }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
                    <View style={{
                      width: 48,
                      height: 48,
                      borderRadius: 12,
                      backgroundColor: '#d1fae5',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginRight: 12,
                    }}>
                      <MaterialIcons name="trending-up" size={24} color="#10b981" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 13, color: '#64748b', fontWeight: '600', marginBottom: 4 }}>
                        {t('admin.dashboard.active30d')}
                      </Text>
                      <Text style={{ fontSize: 32, fontWeight: '800', color: '#1e293b' }}>
                        {dashboardData.user_metrics.active_users_30d}
                      </Text>
                    </View>
                  </View>
                </View>

                <View style={{
                  flex: 1,
                  minWidth: 240,
                  maxWidth: 300,
                  backgroundColor: '#ffffff',
                  borderRadius: 16,
                  padding: 24,
                  borderWidth: 1,
                  borderColor: '#e2e8f0',
                  shadowColor: '#000',
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.05,
                  shadowRadius: 8,
                  elevation: 2,
                }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
                    <View style={{
                      width: 48,
                      height: 48,
                      borderRadius: 12,
                      backgroundColor: '#fef3c7',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginRight: 12,
                    }}>
                      <MaterialIcons name="person-add" size={24} color="#f59e0b" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 13, color: '#64748b', fontWeight: '600', marginBottom: 4 }}>
                        {t('admin.dashboard.newThisMonth')}
                      </Text>
                      <Text style={{ fontSize: 32, fontWeight: '800', color: '#1e293b' }}>
                        {dashboardData.user_metrics.new_users_this_month}
                      </Text>
                    </View>
                  </View>
                </View>

                <View style={{
                  flex: 1,
                  minWidth: 240,
                  maxWidth: 300,
                  backgroundColor: '#ffffff',
                  borderRadius: 16,
                  padding: 24,
                  borderWidth: 1,
                  borderColor: '#e2e8f0',
                  shadowColor: '#000',
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.05,
                  shadowRadius: 8,
                  elevation: 2,
                }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
                    <View style={{
                      width: 48,
                      height: 48,
                      borderRadius: 12,
                      backgroundColor: '#fee2e2',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginRight: 12,
                    }}>
                      <MaterialIcons name="block" size={24} color="#ef4444" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 13, color: '#64748b', fontWeight: '600', marginBottom: 4 }}>
                        {t('admin.dashboard.suspended')}
                      </Text>
                      <Text style={{ fontSize: 32, fontWeight: '800', color: '#ef4444' }}>
                        {dashboardData.user_metrics.suspended_users}
                      </Text>
                    </View>
                  </View>
                </View>
              </View>
            </View>
          )}

          {/* Feature Usage - Modern Card Layout */}
          {dashboardData?.feature_usage && (
            <View style={{ marginBottom: 32 }}>
              <Text style={{ fontSize: 20, fontWeight: '700', color: '#1e293b', marginBottom: 20 }}>
                {t('admin.dashboard.featureUsage')}
              </Text>
              <View style={{
                backgroundColor: '#ffffff',
                borderRadius: 16,
                padding: 24,
                borderWidth: 1,
                borderColor: '#e2e8f0',
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.05,
                shadowRadius: 8,
                elevation: 2,
              }}>
                <View style={{ 
                  flexDirection: 'row',
                  flexWrap: 'wrap',
                  gap: 20,
                }}>
                  <View style={{
                    flex: 1,
                    minWidth: 240,
                    padding: 20,
                    backgroundColor: '#f8fafc',
                    borderRadius: 12,
                    borderLeftWidth: 4,
                    borderLeftColor: '#3b82f6',
                  }}>
                    <Text style={{ fontSize: 13, color: '#64748b', fontWeight: '600', marginBottom: 8 }}>
                      {t('admin.dashboard.labReports')}
                    </Text>
                    <Text style={{ fontSize: 28, fontWeight: '800', color: '#1e293b' }}>
                      {dashboardData.feature_usage.total_lab_reports}
                    </Text>
                  </View>
                  <View style={{
                    flex: 1,
                    minWidth: 240,
                    padding: 20,
                    backgroundColor: '#f8fafc',
                    borderRadius: 12,
                    borderLeftWidth: 4,
                    borderLeftColor: '#10b981',
                  }}>
                    <Text style={{ fontSize: 13, color: '#64748b', fontWeight: '600', marginBottom: 8 }}>
                      {t('admin.dashboard.medications')}
                    </Text>
                    <Text style={{ fontSize: 28, fontWeight: '800', color: '#1e293b' }}>
                      {dashboardData.feature_usage.total_medications}
                    </Text>
                  </View>
                  <View style={{
                    flex: 1,
                    minWidth: 240,
                    padding: 20,
                    backgroundColor: '#f8fafc',
                    borderRadius: 12,
                    borderLeftWidth: 4,
                    borderLeftColor: '#f59e0b',
                  }}>
                    <Text style={{ fontSize: 13, color: '#64748b', fontWeight: '600', marginBottom: 8 }}>
                      {t('admin.dashboard.doctorVisits')}
                    </Text>
                    <Text style={{ fontSize: 28, fontWeight: '800', color: '#1e293b' }}>
                      {dashboardData.feature_usage.total_doctor_visits}
                    </Text>
                  </View>
                  <View style={{
                    flex: 1,
                    minWidth: 240,
                    padding: 20,
                    backgroundColor: '#f8fafc',
                    borderRadius: 12,
                    borderLeftWidth: 4,
                    borderLeftColor: '#8b5cf6',
                  }}>
                    <Text style={{ fontSize: 13, color: '#64748b', fontWeight: '600', marginBottom: 8 }}>
                      {t('admin.dashboard.conversations')}
                    </Text>
                    <Text style={{ fontSize: 28, fontWeight: '800', color: '#1e293b' }}>
                      {dashboardData.feature_usage.total_conversations}
                    </Text>
                  </View>
                </View>
              </View>
            </View>
          )}

          {/* Quick Actions */}
          <View>
            <Text style={{ fontSize: 20, fontWeight: '700', color: '#1e293b', marginBottom: 20 }}>
              Quick Actions
            </Text>
            <View style={{ flexDirection: 'row', gap: 16, flexWrap: 'wrap' }}>
              <Pressable
                onPress={() => router.push('/(admin)/user-management')}
                style={({ pressed }) => ({
                  flex: 1,
                  minWidth: 200,
                  flexDirection: 'row',
                  alignItems: 'center',
                  padding: 20,
                  borderRadius: 12,
                  backgroundColor: '#ffffff',
                  borderWidth: 1,
                  borderColor: '#e2e8f0',
                  shadowColor: '#000',
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.05,
                  shadowRadius: 8,
                  elevation: 2,
                  opacity: pressed ? 0.8 : 1,
                })}
              >
                <View style={{
                  width: 48,
                  height: 48,
                  borderRadius: 12,
                  backgroundColor: '#dbeafe',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: 16,
                }}>
                  <MaterialIcons name="people" size={24} color="#3b82f6" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 16, fontWeight: '700', color: '#1e293b', marginBottom: 4 }}>
                    {t('admin.dashboard.userManagement')}
                  </Text>
                  <Text style={{ fontSize: 13, color: '#64748b' }}>
                    Manage users and permissions
                  </Text>
                </View>
                <MaterialIcons name="chevron-right" size={20} color="#94a3b8" />
              </Pressable>

              <Pressable
                onPress={() => router.push('/(admin)/analytics')}
                style={({ pressed }) => ({
                  flex: 1,
                  minWidth: 200,
                  flexDirection: 'row',
                  alignItems: 'center',
                  padding: 20,
                  borderRadius: 12,
                  backgroundColor: '#ffffff',
                  borderWidth: 1,
                  borderColor: '#e2e8f0',
                  shadowColor: '#000',
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.05,
                  shadowRadius: 8,
                  elevation: 2,
                  opacity: pressed ? 0.8 : 1,
                })}
              >
                <View style={{
                  width: 48,
                  height: 48,
                  borderRadius: 12,
                  backgroundColor: '#fef3c7',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: 16,
                }}>
                  <MaterialIcons name="analytics" size={24} color="#f59e0b" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 16, fontWeight: '700', color: '#1e293b', marginBottom: 4 }}>
                    {t('admin.dashboard.analyticsInsights')}
                  </Text>
                  <Text style={{ fontSize: 13, color: '#64748b' }}>
                    View detailed analytics
                  </Text>
                </View>
                <MaterialIcons name="chevron-right" size={20} color="#94a3b8" />
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </View>
    );
  }

  // Mobile Layout - Keep Original
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#ffffff' }}>
      {/* Background */}
      <View style={{ position: 'absolute', inset: 0 }}>
        <LinearGradient
          colors={['#f0f9ff', '#e0e7ff', '#fdf4ff']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{ flex: 1 }}
        />
      </View>

      {/* Header - compact */}
      <View style={{
        paddingHorizontal: 20,
        paddingTop: Math.max(insets.top, 10),
        paddingBottom: 14,
        flexDirection: isRTL ? 'row-reverse' : 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 22, fontWeight: '800', color: '#1e293b', marginBottom: 2, textAlign: isRTL ? 'right' : 'left' }}>
            {t('admin.dashboard.title')}
          </Text>
          <Text style={{ fontSize: 12, color: '#64748b', fontWeight: '500', textAlign: isRTL ? 'right' : 'left' }}>
            {t('admin.dashboard.subtitle')}
          </Text>
        </View>
        <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', gap: 6, alignItems: 'center' }}>
          <Pressable
            onPress={() => router.push('/(tabs)/home')}
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              backgroundColor: '#ffffff',
              alignItems: 'center',
              justifyContent: 'center',
              borderWidth: 1,
              borderColor: '#e2e8f0',
            }}
          >
            <MaterialIcons name="home" size={18} color="#6366f1" />
          </Pressable>
          <Pressable
            onPress={handleLogout}
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              backgroundColor: '#ffffff',
              alignItems: 'center',
              justifyContent: 'center',
              borderWidth: 1,
              borderColor: '#e2e8f0',
            }}
          >
            <MaterialIcons name="logout" size={18} color="#ef4444" />
          </Pressable>
        </View>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 28 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Quick Stats - LARGER data area */}
        {dashboardData?.user_metrics && (
          <View style={{ marginBottom: 20 }}>
            <Text style={{ fontSize: 18, fontWeight: '700', color: '#1e293b', marginBottom: 14, textAlign: isRTL ? 'right' : 'left' }}>
              {t('admin.dashboard.userMetrics')}
            </Text>
            <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', flexWrap: 'wrap', gap: 14 }}>
              <View style={{
                flex: 1,
                minWidth: '46%',
                backgroundColor: '#ffffff',
                borderRadius: 18,
                padding: 20,
                borderWidth: 1,
                borderColor: '#e2e8f0',
              }}>
                <Text style={{ fontSize: 13, color: '#64748b', marginBottom: 10, fontWeight: '600', textAlign: isRTL ? 'right' : 'left' }}>
                  {t('admin.dashboard.totalUsers')}
                </Text>
                <Text style={{ fontSize: 38, fontWeight: '800', color: '#1e293b' }}>
                  {dashboardData.user_metrics.total_users}
                </Text>
              </View>
              <View style={{
                flex: 1,
                minWidth: '46%',
                backgroundColor: '#ffffff',
                borderRadius: 18,
                padding: 20,
                borderWidth: 1,
                borderColor: '#e2e8f0',
              }}>
                <Text style={{ fontSize: 13, color: '#64748b', marginBottom: 10, fontWeight: '600', textAlign: isRTL ? 'right' : 'left' }}>
                  {t('admin.dashboard.active30d')}
                </Text>
                <Text style={{ fontSize: 38, fontWeight: '800', color: '#1e293b' }}>
                  {dashboardData.user_metrics.active_users_30d}
                </Text>
              </View>
              <View style={{
                flex: 1,
                minWidth: '46%',
                backgroundColor: '#ffffff',
                borderRadius: 18,
                padding: 20,
                borderWidth: 1,
                borderColor: '#e2e8f0',
              }}>
                <Text style={{ fontSize: 13, color: '#64748b', marginBottom: 10, fontWeight: '600', textAlign: isRTL ? 'right' : 'left' }}>
                  {t('admin.dashboard.newThisMonth')}
                </Text>
                <Text style={{ fontSize: 38, fontWeight: '800', color: '#1e293b' }}>
                  {dashboardData.user_metrics.new_users_this_month}
                </Text>
              </View>
              <View style={{
                flex: 1,
                minWidth: '46%',
                backgroundColor: '#ffffff',
                borderRadius: 18,
                padding: 20,
                borderWidth: 1,
                borderColor: '#e2e8f0',
              }}>
                <Text style={{ fontSize: 13, color: '#64748b', marginBottom: 10, fontWeight: '600', textAlign: isRTL ? 'right' : 'left' }}>
                  {t('admin.dashboard.suspended')}
                </Text>
                <Text style={{ fontSize: 38, fontWeight: '800', color: '#ef4444' }}>
                  {dashboardData.user_metrics.suspended_users}
                </Text>
              </View>
            </View>
          </View>
        )}

        {/* Feature Usage - LARGER data area */}
        {dashboardData?.feature_usage && (
          <View style={{ marginBottom: 20 }}>
            <Text style={{ fontSize: 18, fontWeight: '700', color: '#1e293b', marginBottom: 14, textAlign: isRTL ? 'right' : 'left' }}>
              {t('admin.dashboard.featureUsage')}
            </Text>
            <View style={{
              backgroundColor: '#ffffff',
              borderRadius: 18,
              padding: 20,
              borderWidth: 1,
              borderColor: '#e2e8f0',
            }}>
              <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18, paddingVertical: 4 }}>
                <Text style={{ fontSize: 15, color: '#64748b', textAlign: isRTL ? 'right' : 'left' }}>{t('admin.dashboard.labReports')}</Text>
                <Text style={{ fontSize: 22, fontWeight: '800', color: '#1e293b' }}>
                  {dashboardData.feature_usage.total_lab_reports}
                </Text>
              </View>
              <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18, paddingVertical: 4 }}>
                <Text style={{ fontSize: 15, color: '#64748b', textAlign: isRTL ? 'right' : 'left' }}>{t('admin.dashboard.medications')}</Text>
                <Text style={{ fontSize: 22, fontWeight: '800', color: '#1e293b' }}>
                  {dashboardData.feature_usage.total_medications}
                </Text>
              </View>
              <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18, paddingVertical: 4 }}>
                <Text style={{ fontSize: 15, color: '#64748b', textAlign: isRTL ? 'right' : 'left' }}>{t('admin.dashboard.doctorVisits')}</Text>
                <Text style={{ fontSize: 22, fontWeight: '800', color: '#1e293b' }}>
                  {dashboardData.feature_usage.total_doctor_visits}
                </Text>
              </View>
              <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 4 }}>
                <Text style={{ fontSize: 15, color: '#64748b', textAlign: isRTL ? 'right' : 'left' }}>{t('admin.dashboard.conversations')}</Text>
                <Text style={{ fontSize: 22, fontWeight: '800', color: '#1e293b' }}>
                  {dashboardData.feature_usage.total_conversations}
                </Text>
              </View>
            </View>
          </View>
        )}

        {/* Admin Actions - SMALL compact buttons */}
        <View style={{ marginBottom: 20 }}>
          <Text style={{ fontSize: 13, fontWeight: '600', color: '#64748b', marginBottom: 10, textAlign: isRTL ? 'right' : 'left' }}>
            {t('admin.dashboard.adminActions')}
          </Text>
          <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', gap: 10, flexWrap: 'wrap' }}>
            <Pressable
              onPress={() => router.push('/(admin)/user-management')}
              style={({ pressed }) => ({
                flexDirection: isRTL ? 'row-reverse' : 'row',
                alignItems: 'center',
                gap: 8,
                paddingVertical: 10,
                paddingHorizontal: 14,
                borderRadius: 12,
                backgroundColor: '#ffffff',
                borderWidth: 1,
                borderColor: '#e2e8f0',
                opacity: pressed ? 0.85 : 1,
              })}
            >
              <View style={{
                width: 28,
                height: 28,
                borderRadius: 8,
                backgroundColor: '#dbeafe',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                <MaterialIcons name="people" size={16} color="#3b82f6" />
              </View>
              <Text style={{ fontSize: 13, fontWeight: '700', color: '#1e293b' }}>
                {t('admin.dashboard.userManagement')}
              </Text>
              <MaterialIcons name={isRTL ? "chevron-left" : "chevron-right"} size={16} color="#94a3b8" />
            </Pressable>

            <Pressable
              onPress={() => router.push('/(admin)/analytics')}
              style={({ pressed }) => ({
                flexDirection: isRTL ? 'row-reverse' : 'row',
                alignItems: 'center',
                gap: 8,
                paddingVertical: 10,
                paddingHorizontal: 14,
                borderRadius: 12,
                backgroundColor: '#ffffff',
                borderWidth: 1,
                borderColor: '#e2e8f0',
                opacity: pressed ? 0.85 : 1,
              })}
            >
              <View style={{
                width: 28,
                height: 28,
                borderRadius: 8,
                backgroundColor: '#fef3c7',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                <MaterialIcons name="analytics" size={16} color="#f59e0b" />
              </View>
              <Text style={{ fontSize: 13, fontWeight: '700', color: '#1e293b' }}>
                {t('admin.dashboard.analyticsInsights')}
              </Text>
              <MaterialIcons name={isRTL ? "chevron-left" : "chevron-right"} size={16} color="#94a3b8" />
            </Pressable>
          </View>
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}
