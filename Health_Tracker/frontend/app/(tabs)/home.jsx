import React, { useEffect, useState } from 'react';
import { View, Text, Pressable, ScrollView, RefreshControl } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import i18n from '../i18n/i18n.config';
import { router } from 'expo-router';
import authService from '../services/authService';
import labReportService from '../services/labReportService';
import userProfileService from '../services/user_profile';
import Sidebar from '../components/Sidebar';
import notificationService from '../services/notificationService';
import { isWeb, HOME_PAGE_MAX_WIDTH } from '../constants/authLayout';

export default function Home() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const currentLanguage = i18n.language || 'en';
  const [userData, setUserData] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [stats, setStats] = useState(null);
  const [recentReports, setRecentReports] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isWeb) {
      try {
        notificationService.startListeners?.();
      } catch {}
    }
    checkUserRoleAndRedirect();
  }, []);

  const checkUserRoleAndRedirect = async () => {
    try {
      const user = await authService.getCurrentUser();
      if (user?.role === 'doctor') {
        // Redirect doctors to their dashboard
        router.replace('/(tabs)/doctor-home');
        return;
      }
      // Load patient dashboard data
      loadDashboardData();
    } catch (error) {
      console.error('Failed to check user role:', error);
      loadDashboardData();
    }
  };

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      // Load user data
      const user = await authService.getCurrentUser();
      setUserData(user);

      // If user is a doctor, skip patient-specific data loading
      if (user?.role === 'doctor') {
        console.log('👨‍⚕️ Doctor user detected - skipping patient-specific data');
        setLoading(false);
        return;
      }

      // Load user profile (for BMI calculation) - only for patients
      try {
        const userResponse = await userProfileService.getMyProfile();
        const userProfileData = userResponse?.profile || userResponse?.data?.profile || userResponse?.data;
        setUserProfile(userProfileData);
      } catch (profileError) {
        console.log('Could not load user profile:', profileError);
      }

      // Load stats - only for patients
      const statsResponse = await labReportService.getStats();
      if (statsResponse.status === 'success') {
        setStats(statsResponse.data);
      }

      // Load recent reports - only for patients
      const reportsResponse = await labReportService.getUserReports({ page: 1, per_page: 3 });
      if (reportsResponse.status === 'success') {
        setRecentReports(reportsResponse.data.reports || []);
      }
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
    if (currentLanguage === 'ar') {
      if (hour < 12) return t('home.goodMorning');
      if (hour < 18) return t('home.goodAfternoon');
      return t('home.goodEvening');
    } else {
      if (hour < 12) return t('home.goodMorning');
      if (hour < 18) return t('home.goodAfternoon');
      return t('home.goodEvening');
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      pending: '#f59e0b',
      analyzing: '#3b82f6',
      completed: '#10b981',
      failed: '#ef4444',
    };
    return colors[status] || '#6b7280';
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now - date);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (currentLanguage === 'ar') {
      if (diffDays === 0) return t('home.today');
      if (diffDays === 1) return t('home.yesterday');
      if (diffDays < 7) {
        // Handle Arabic pluralization
        if (diffDays === 2) return 'منذ يومين';
        if (diffDays >= 3 && diffDays <= 10) return `منذ ${diffDays} أيام`;
        return `منذ ${diffDays} يوماً`;
      }
      return date.toLocaleDateString('ar-SA', { month: 'short', day: 'numeric' });
    } else {
      if (diffDays === 0) return t('home.today');
      if (diffDays === 1) return t('home.yesterday');
      if (diffDays < 7) {
        return diffDays === 1 ? t('home.daysAgo_one') : t('home.daysAgo_other', { count: diffDays });
      }
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    }
  };

  // Calculate BMI
  const calculateBMI = () => {
    if (!userProfile?.height || !userProfile?.weight) {
      return null;
    }
    
    // Height is stored in cm, weight in kg
    const heightInMeters = userProfile.height / 100;
    const weightInKg = parseFloat(userProfile.weight);
    
    if (heightInMeters <= 0 || weightInKg <= 0) {
      return null;
    }
    
    const bmi = weightInKg / (heightInMeters * heightInMeters);
    return Math.round(bmi * 10) / 10; // Round to 1 decimal place
  };

  // Get BMI status and color
  const getBMIStatus = (bmi) => {
    if (bmi < 18.5) {
      return {
        status: currentLanguage === 'ar' ? 'نقص وزن' : 'Underweight',
        color: '#3b82f6',
        bgColor: '#dbeafe',
        borderColor: '#93c5fd',
        icon: 'trending-down'
      };
    } else if (bmi < 25) {
      return {
        status: currentLanguage === 'ar' ? 'وزن طبيعي' : 'Normal',
        color: '#10b981',
        bgColor: '#d1fae5',
        borderColor: '#6ee7b7',
        icon: 'check-circle'
      };
    } else if (bmi < 30) {
      return {
        status: currentLanguage === 'ar' ? 'زيادة وزن' : 'Overweight',
        color: '#f59e0b',
        bgColor: '#fef3c7',
        borderColor: '#fcd34d',
        icon: 'trending-up'
      };
    } else {
      return {
        status: currentLanguage === 'ar' ? 'سمنة' : 'Obese',
        color: '#ef4444',
        bgColor: '#fee2e2',
        borderColor: '#fca5a5',
        icon: 'warning'
      };
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-white" edges={['left', 'right', 'bottom']}>
      <StatusBar style="light" />
      {/* Background Gradient - extends under status bar */}
      <View className="absolute inset-0">
        <LinearGradient 
          colors={['#667eea', '#764ba2']} 
          start={{ x: 0, y: 0 }} 
          end={{ x: 1, y: 1 }} 
          style={{ flex: 1 }} 
        />
      </View>

      {/* Main Content */}
      <ScrollView 
        className="flex-1"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#fff" />
        }
        contentContainerStyle={[isWeb && { alignItems: 'center', paddingBottom: 48 }]}
      >
        <View style={[isWeb && { width: '100%', maxWidth: HOME_PAGE_MAX_WIDTH, alignSelf: 'center' }]}>
        {/* Header Section with Greeting */}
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
              onPress={() => router.push('/(tabs)/settings')}
              style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                backgroundColor: 'rgba(255, 255, 255, 0.2)',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <MaterialIcons name="notifications" size={24} color="#ffffff" />
            </Pressable>
          </View>

          <View style={{ marginBottom: 8 }}>
            <Text style={{ fontSize: 16, color: 'rgba(255, 255, 255, 0.8)', fontWeight: '600' }}>
              {getGreeting()} 👋
            </Text>
            <Text style={{ fontSize: 32, fontWeight: '800', color: '#ffffff', marginTop: 4 }}>
              {userData?.role === 'doctor' ? `Dr. ${userData?.first_name || ''}` : (userData?.first_name || t('common.welcome'))}
            </Text>
            <Text style={{ fontSize: 14, color: 'rgba(255, 255, 255, 0.7)', marginTop: 4 }}>
              {userData?.role === 'doctor' ? 'Doctor Dashboard' : t('home.healthQuestion')}
            </Text>
          </View>
        </View>

        {/* Main Content Cards */}
        <View style={{ flex: 1, backgroundColor: '#f8fafc', borderTopLeftRadius: 32, borderTopRightRadius: 32, paddingTop: 24 }}>
          {/* Doctor-specific content */}
          {userData?.role === 'doctor' && (
            <View style={{ paddingHorizontal: 20, marginBottom: 24 }}>
              <View style={{ backgroundColor: '#ffffff', borderRadius: 20, padding: 24, marginBottom: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 8, elevation: 3 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
                  <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: '#10b981', alignItems: 'center', justifyContent: 'center', marginRight: 16 }}>
                    <MaterialIcons name="medical-services" size={30} color="#ffffff" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 20, fontWeight: '800', color: '#1f2937', marginBottom: 4 }}>
                      Welcome, Doctor!
                    </Text>
                    <Text style={{ fontSize: 14, color: '#6b7280' }}>
                      Your profile is being verified. You'll be able to manage patients soon.
                    </Text>
                  </View>
                </View>
                <Pressable
                  onPress={() => router.push('/(tabs)/profile')}
                  style={{ backgroundColor: '#6366f1', borderRadius: 12, padding: 12, alignItems: 'center', marginTop: 8 }}
                >
                  <Text style={{ color: '#ffffff', fontWeight: '600', fontSize: 14 }}>
                    View My Profile
                  </Text>
                </Pressable>
              </View>
            </View>
          )}

          {/* Patient-specific content */}
          {userData?.role !== 'doctor' && (
            <>
          {/* Emergency Quick Access */}
          <View style={{ paddingHorizontal: 20, marginBottom: 24 }}>
            <Pressable
              onPress={() => router.push('/(tabs)/emergency')}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                backgroundColor: '#fee2e2',
                borderRadius: 20,
                padding: 20,
                borderWidth: 2,
                borderColor: '#f87171',
                shadowColor: '#f87171',
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.15,
                shadowRadius: 12,
                elevation: 5,
              }}
            >
              <View
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: 28,
                  backgroundColor: '#ef4444',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: 16,
                }}
              >
                <MaterialIcons name="emergency" size={30} color="#ffffff" />
              </View>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
                  <Text style={{ fontSize: 16, fontWeight: '800', color: '#b91c1c', textTransform: 'uppercase', letterSpacing: 1 }}>
                    {t('home.emergencyAccess')}
                  </Text>
                  <MaterialIcons name="keyboard-arrow-right" size={24} color="#b91c1c" />
                </View>
                <Text style={{ fontSize: 14, color: '#7f1d1d', fontWeight: '600' }}>
                  {t('home.emergencyAccessDesc')}
                </Text>
              </View>
            </Pressable>

            {/* Find Nearest Hospital Button */}
            <Pressable
              onPress={() => router.push('/(tabs)/quick-risk')}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                backgroundColor: '#dbeafe',
                borderRadius: 20,
                padding: 20,
                marginTop: 12,
                borderWidth: 2,
                borderColor: '#93c5fd',
                shadowColor: '#3b82f6',
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.15,
                shadowRadius: 12,
                elevation: 5,
              }}
            >
              <View
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: 28,
                  backgroundColor: '#3b82f6',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: 16,
                }}
              >
                <MaterialIcons name="local-hospital" size={30} color="#ffffff" />
              </View>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
                  <Text style={{ fontSize: 16, fontWeight: '800', color: '#1e40af', textTransform: 'uppercase', letterSpacing: 1 }}>
                    {t('home.findNearestHospital')}
                  </Text>
                  <MaterialIcons name="keyboard-arrow-right" size={24} color="#1e40af" />
                </View>
                <Text style={{ fontSize: 14, color: '#1e3a8a', fontWeight: '600' }}>
                  {t('home.findNearestHospitalDesc')}
                </Text>
              </View>
            </Pressable>
          </View>
          
          {/* BMI Card */}
          {(() => {
            const bmi = calculateBMI();
            const bmiStatus = bmi ? getBMIStatus(bmi) : null;
            
            // Show prompt to add height/weight if not available
            if (!bmi) {
              return (
                <View style={{ paddingHorizontal: 20, marginBottom: 24 }}>
                  <Pressable
                    onPress={() => router.push('/(tabs)/health-profile-edit')}
                    style={{
                      backgroundColor: '#ffffff',
                      borderRadius: 24,
                      padding: 24,
                      shadowColor: '#667eea',
                      shadowOffset: { width: 0, height: 4 },
                      shadowOpacity: 0.1,
                      shadowRadius: 12,
                      elevation: 5,
                      borderWidth: 2,
                      borderColor: '#e2e8f0',
                      borderStyle: 'dashed',
                    }}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                        <View style={{
                          width: 56,
                          height: 56,
                          borderRadius: 28,
                          backgroundColor: '#ede9fe',
                          alignItems: 'center',
                          justifyContent: 'center',
                          marginRight: 16,
                        }}>
                          <MaterialIcons name="monitor-weight" size={28} color="#7c3aed" />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={{ fontSize: 16, fontWeight: '700', color: '#1e293b', marginBottom: 4 }}>
                            {t('home.yourBMI')}
                          </Text>
                          <Text style={{ fontSize: 14, color: '#64748b' }}>
                            {t('home.addHeightWeight')}
                          </Text>
                        </View>
                      </View>
                      <MaterialIcons name="chevron-right" size={24} color="#cbd5e1" />
                    </View>
                  </Pressable>
                </View>
              );
            }
            
            if (!bmiStatus) return null;
            
            return (
              <View style={{ paddingHorizontal: 20, marginBottom: 24 }}>
                <Pressable
                  onPress={() => router.push('/(tabs)/health-profile-edit')}
                  style={{
                    backgroundColor: '#ffffff',
                    borderRadius: 24,
                    padding: 24,
                    shadowColor: bmiStatus.color,
                    shadowOffset: { width: 0, height: 8 },
                    shadowOpacity: 0.2,
                    shadowRadius: 16,
                    elevation: 8,
                    borderWidth: 2,
                    borderColor: bmiStatus.borderColor,
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                      <View style={{
                        width: 56,
                        height: 56,
                        borderRadius: 28,
                        backgroundColor: bmiStatus.bgColor,
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginRight: 16,
                      }}>
                        <MaterialIcons name={bmiStatus.icon} size={28} color={bmiStatus.color} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 14, color: '#64748b', fontWeight: '600', marginBottom: 4 }}>
                          {t('home.yourBMI')}
                        </Text>
                        <Text style={{ fontSize: 32, fontWeight: '900', color: '#1e293b' }}>
                          {bmi}
                        </Text>
                      </View>
                    </View>
                    <View style={{
                      paddingHorizontal: 16,
                      paddingVertical: 8,
                      borderRadius: 20,
                      backgroundColor: bmiStatus.bgColor,
                      borderWidth: 2,
                      borderColor: bmiStatus.borderColor,
                    }}>
                      <Text style={{ fontSize: 14, fontWeight: '700', color: bmiStatus.color, textAlign: 'center' }}>
                        {bmiStatus.status}
                      </Text>
                    </View>
                  </View>
                  
                  {/* BMI Progress Bar */}
                  <View style={{ marginTop: 16 }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
                      <Text style={{ fontSize: 11, color: '#64748b', fontWeight: '600' }}>
                        {currentLanguage === 'ar' ? 'نقص وزن' : 'Underweight'}
                      </Text>
                      <Text style={{ fontSize: 11, color: '#64748b', fontWeight: '600' }}>
                        {currentLanguage === 'ar' ? 'طبيعي' : 'Normal'}
                      </Text>
                      <Text style={{ fontSize: 11, color: '#64748b', fontWeight: '600' }}>
                        {currentLanguage === 'ar' ? 'زيادة وزن' : 'Overweight'}
                      </Text>
                      <Text style={{ fontSize: 11, color: '#64748b', fontWeight: '600' }}>
                        {currentLanguage === 'ar' ? 'سمنة' : 'Obese'}
                      </Text>
                    </View>
                    <View style={{
                      height: 12,
                      backgroundColor: '#f1f5f9',
                      borderRadius: 6,
                      overflow: 'hidden',
                      position: 'relative',
                    }}>
                      {/* Color segments */}
                      <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: '20%', backgroundColor: '#3b82f6' }} />
                      <View style={{ position: 'absolute', left: '20%', top: 0, bottom: 0, width: '25%', backgroundColor: '#10b981' }} />
                      <View style={{ position: 'absolute', left: '45%', top: 0, bottom: 0, width: '20%', backgroundColor: '#f59e0b' }} />
                      <View style={{ position: 'absolute', left: '65%', top: 0, bottom: 0, right: 0, backgroundColor: '#ef4444' }} />
                      
                      {/* BMI Indicator - Map BMI 15-35 to 0-100% */}
                      <View style={{
                        position: 'absolute',
                        left: `${Math.min(95, Math.max(2.5, ((bmi - 15) / 20) * 100))}%`,
                        top: -4,
                        width: 20,
                        height: 20,
                        borderRadius: 10,
                        backgroundColor: bmiStatus.color,
                        borderWidth: 3,
                        borderColor: '#ffffff',
                        shadowColor: '#000',
                        shadowOffset: { width: 0, height: 2 },
                        shadowOpacity: 0.2,
                        shadowRadius: 4,
                        elevation: 4,
                        transform: [{ translateX: -10 }], // Center the indicator on its position
                      }} />
                    </View>
                    
                    {/* Height and Weight Info */}
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 16, paddingTop: 16, borderTopWidth: 1, borderTopColor: '#f1f5f9' }}>
                      <View style={{ alignItems: 'center', flex: 1 }}>
                        <MaterialIcons name="height" size={20} color="#64748b" />
                        <Text style={{ fontSize: 12, color: '#64748b', marginTop: 4 }}>
                          {t('home.height')}
                        </Text>
                        <Text style={{ fontSize: 16, fontWeight: '700', color: '#1e293b', marginTop: 2 }}>
                          {userProfile.height} {currentLanguage === 'ar' ? 'سم' : 'cm'}
                        </Text>
                      </View>
                      <View style={{ width: 1, backgroundColor: '#e2e8f0', marginHorizontal: 16 }} />
                      <View style={{ alignItems: 'center', flex: 1 }}>
                        <MaterialIcons name="monitor-weight" size={20} color="#64748b" />
                        <Text style={{ fontSize: 12, color: '#64748b', marginTop: 4 }}>
                          {t('home.weight')}
                        </Text>
                        <Text style={{ fontSize: 16, fontWeight: '700', color: '#1e293b', marginTop: 2 }}>
                          {parseFloat(userProfile.weight).toFixed(1)} {currentLanguage === 'ar' ? 'كجم' : 'kg'}
                        </Text>
                      </View>
                    </View>
                  </View>
                </Pressable>
              </View>
            );
          })()}

          {/* Health Stats Overview */}
          {stats && (
            <View style={{ paddingHorizontal: 20, marginBottom: 24 }}>
              <Text style={{ fontSize: 20, fontWeight: '800', color: '#1e293b', marginBottom: 16 }}>
                {t('home.healthOverview')}
              </Text>
              <View style={{ flexDirection: 'row', gap: 12 }}>
                <Pressable 
                  onPress={() => router.push('/(tabs)/reports')}
                  style={{
                    flex: 1,
                    backgroundColor: '#ffffff',
                    borderRadius: 20,
                    padding: 20,
                    shadowColor: '#667eea',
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
                    backgroundColor: '#ede9fe',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: 12,
                  }}>
                    <MaterialIcons name="assignment" size={24} color="#7c3aed" />
                  </View>
                  <Text style={{ fontSize: 28, fontWeight: '800', color: '#1e293b', marginBottom: 4 }}>
                    {stats.total_reports || 0}
                  </Text>
                  <Text style={{ fontSize: 12, color: '#64748b', fontWeight: '600' }}>
                    {t('home.totalReports')}
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => router.push('/(tabs)/reports')}
                  style={{
                    flex: 1,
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
                    <MaterialIcons name="check-circle" size={24} color="#10b981" />
                  </View>
                  <Text style={{ fontSize: 28, fontWeight: '800', color: '#1e293b', marginBottom: 4 }}>
                    {stats.completed_reports || 0}
                  </Text>
                  <Text style={{ fontSize: 12, color: '#64748b', fontWeight: '600' }}>
                    {t('reports.completed')}
                  </Text>
                </Pressable>
              </View>
            </View>
          )}

          {/* Quick Actions */}
          <View style={{ paddingHorizontal: 20, marginBottom: 24 }}>
            <Text style={{ fontSize: 20, fontWeight: '800', color: '#1e293b', marginBottom: 16 }}>
              {t('home.quickActions')}
            </Text>
            <View style={{ flexDirection: 'row', gap: 12, flexWrap: 'wrap' }}>
              <Pressable
                onPress={() => router.push('/(tabs)/upload-report')}
                style={{
                  flex: 1,
                  minWidth: '30%',
                  backgroundColor: '#667eea',
                  borderRadius: 16,
                  padding: 20,
                  alignItems: 'center',
                  shadowColor: '#667eea',
                  shadowOffset: { width: 0, height: 4 },
                  shadowOpacity: 0.3,
                  shadowRadius: 12,
                  elevation: 5,
                }}
              >
                <MaterialIcons name="add-circle" size={32} color="#ffffff" />
                <Text style={{ fontSize: 14, fontWeight: '700', color: '#ffffff', marginTop: 8, textAlign: 'center' }}>
                  {t('home.uploadReport')}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => router.push('/(tabs)/reports')}
                style={{
                  flex: 1,
                  minWidth: '30%',
                  backgroundColor: '#ffffff',
                  borderRadius: 16,
                  padding: 20,
                  alignItems: 'center',
                  borderWidth: 2,
                  borderColor: '#e2e8f0',
                }}
              >
                <MaterialIcons name="folder" size={32} color="#667eea" />
                <Text style={{ fontSize: 14, fontWeight: '700', color: '#667eea', marginTop: 8, textAlign: 'center' }}>
                  {t('home.viewAll')}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => router.push('/(tabs)/patient-appointments')}
                style={{
                  flex: 1,
                  minWidth: '30%',
                  backgroundColor: '#ffffff',
                  borderRadius: 16,
                  padding: 20,
                  alignItems: 'center',
                  borderWidth: 2,
                  borderColor: '#e2e8f0',
                }}
              >
                <MaterialIcons name="event" size={32} color="#3b82f6" />
                <Text style={{ fontSize: 14, fontWeight: '700', color: '#3b82f6', marginTop: 8, textAlign: 'center' }}>
                  {t('home.myAppointments')}
                </Text>
              </Pressable>
            </View>
          </View>

          {/* Recent Reports */}
          {recentReports.length > 0 && (
            <View style={{ paddingHorizontal: 20, marginBottom: 24 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                <Text style={{ fontSize: 20, fontWeight: '800', color: '#1e293b' }}>
                  {t('home.recentReports')}
                </Text>
                <Pressable onPress={() => router.push('/(tabs)/reports')}>
                  <Text style={{ fontSize: 14, fontWeight: '600', color: '#667eea' }}>
                    {t('home.viewAll')}
                  </Text>
                </Pressable>
              </View>

              {recentReports.map((report) => (
                <Pressable
                  key={report.id}
                  onPress={() => router.push(`/(tabs)/report-detail?id=${report.id}`)}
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
                        backgroundColor: `${getStatusColor(report.status)}15`,
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginRight: 12,
                      }}>
                        <MaterialIcons name="description" size={24} color={getStatusColor(report.status)} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 16, fontWeight: '700', color: '#1e293b', marginBottom: 2 }}>
                          {t('home.labReport')}
                        </Text>
                        <Text style={{ fontSize: 13, color: '#64748b' }}>
                          {formatDate(report.created_at)}
                        </Text>
                      </View>
                    </View>
                    <MaterialIcons name="chevron-right" size={24} color="#cbd5e1" />
                  </View>
                </Pressable>
              ))}
            </View>
          )}

          {/* Health Tip Card */}
          <View style={{ paddingHorizontal: 20, marginBottom: 24 }}>
            <LinearGradient
              colors={['#10b981', '#059669']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{
                borderRadius: 20,
                padding: 24,
                shadowColor: '#10b981',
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
                  <MaterialIcons name="lightbulb" size={24} color="#ffffff" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 18, fontWeight: '800', color: '#ffffff', marginBottom: 8 }}>
                    {t('home.healthTipOfTheDay')}
                  </Text>
                  <Text style={{ fontSize: 14, color: 'rgba(255, 255, 255, 0.9)', lineHeight: 20 }}>
                    {t('home.healthTipText')}
                  </Text>
                </View>
              </View>
            </LinearGradient>
          </View>

          {/* Empty State for New Users */}
          {!loading && recentReports.length === 0 && (
            <View style={{ paddingHorizontal: 20, alignItems: 'center', paddingVertical: 40 }}>
              <View style={{
                width: 120,
                height: 120,
                borderRadius: 60,
                backgroundColor: '#ede9fe',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 24,
              }}>
                <MaterialIcons name="health-and-safety" size={64} color="#7c3aed" />
              </View>
              <Text style={{ fontSize: 24, fontWeight: '800', color: '#1e293b', marginBottom: 8, textAlign: 'center' }}>
                {t('home.startHealthJourney')}
              </Text>
              <Text style={{ fontSize: 16, color: '#64748b', marginBottom: 24, textAlign: 'center', paddingHorizontal: 20 }}>
                {t('home.startHealthJourneyDesc')}
              </Text>
              <Pressable
                onPress={() => router.push('/(tabs)/upload-report')}
                style={{
                  backgroundColor: '#667eea',
                  paddingHorizontal: 32,
                  paddingVertical: 16,
                  borderRadius: 16,
                  shadowColor: '#667eea',
                  shadowOffset: { width: 0, height: 4 },
                  shadowOpacity: 0.3,
                  shadowRadius: 12,
                  elevation: 5,
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <MaterialIcons name="cloud-upload" size={24} color="#ffffff" />
                  <Text style={{ fontSize: 16, fontWeight: '700', color: '#ffffff', marginLeft: 8 }}>
                    {t('home.uploadFirstReport')}
                  </Text>
                </View>
              </Pressable>
            </View>
          )}
            </>
          )}

        </View>
        </View>
      </ScrollView>

      {/* Sidebar */}
      <Sidebar
        visible={sidebarVisible}
        onClose={() => setSidebarVisible(false)}
        currentScreen="/(tabs)/home"
      />
    </SafeAreaView>
  );
}