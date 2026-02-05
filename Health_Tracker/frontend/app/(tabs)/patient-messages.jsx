import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  Pressable,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
  Image,
  Alert,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import doctorConnectionService from '../services/doctorConnectionService';
import authService from '../services/authService';
import Sidebar from '../components/Sidebar';
import { fixImageUrl } from '../utils/imageUrl';

const getDoctorInfo = (connection) => {
  const doctorProfile = connection?.doctor || connection || {};
  const doctorUser = doctorProfile.user || {};
  const id = connection?.doctor_id || doctorProfile.user_id || doctorUser.id || doctorProfile.id;
  const firstName = doctorUser.first_name || doctorProfile.first_name || '';
  const lastName = doctorUser.last_name || doctorProfile.last_name || '';
  const name = `${firstName} ${lastName}`.trim();
  const displayName = name ? (name.startsWith('Dr.') ? name : `Dr. ${name}`) : 'Doctor';
  const avatar = doctorUser.profile_picture || doctorProfile.profile_picture;
  const specialization = Array.isArray(doctorProfile.specialization)
    ? doctorProfile.specialization
    : (typeof doctorProfile.specialization === 'string'
      ? (() => {
          try {
            const parsed = JSON.parse(doctorProfile.specialization || '[]');
            return Array.isArray(parsed) ? parsed : [];
          } catch {
            return doctorProfile.specialization ? [doctorProfile.specialization] : [];
          }
        })()
      : []);

  return { id, displayName, avatar, specialization };
};

export default function PatientMessages() {
  const { t } = useTranslation();
  const { doctorId } = useLocalSearchParams();
  const insets = useSafeAreaInsets();
  const [connectedDoctors, setConnectedDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [userRole, setUserRole] = useState(null);
  const [isPatient, setIsPatient] = useState(true);
  const [roleChecked, setRoleChecked] = useState(false);

  useEffect(() => {
    checkUserRole();
  }, []);

  useEffect(() => {
    // Redirect doctors immediately to their messages page
    if (roleChecked && userRole === 'doctor') {
      router.replace('/(tabs)/doctor-messages');
      return;
    }
    
    if (roleChecked && isPatient && userRole !== 'doctor') {
      loadConnectedDoctors();
    } else if (roleChecked) {
      setConnectedDoctors([]);
      setLoading(false);
    }
  }, [roleChecked, isPatient, userRole]);

  const checkUserRole = async () => {
    try {
      const user = await authService.getCurrentUser();
      const role = user?.role || null;
      const patientStatus = role !== 'doctor';
      setUserRole(role);
      setIsPatient(patientStatus);
      setRoleChecked(true);
    } catch (error) {
      console.error('Failed to check user role:', error);
      setUserRole(null);
      setIsPatient(true);
      setRoleChecked(true);
    }
  };

  useEffect(() => {
    if (doctorId) {
      router.push(`/(tabs)/doctor-chat?doctorId=${doctorId}`);
    }
  }, [doctorId]);

  const loadConnectedDoctors = async () => {
    // Don't proceed if role hasn't been checked yet
    if (!roleChecked || userRole === null) {
      return;
    }
    
    // If user is a doctor, don't call the API
    if (userRole === 'doctor' || !isPatient) {
      console.log('🚫 Blocked loadConnectedDoctors - user is a doctor');
      setConnectedDoctors([]);
      setLoading(false);
      return;
    }
    
    // Double-check user role synchronously before making API call
    try {
      const currentUser = await authService.getCurrentUser();
      const currentRole = currentUser?.role;
      
      if (currentRole === 'doctor') {
        console.log('🚫 Blocked loadConnectedDoctors - verified doctor role');
        setConnectedDoctors([]);
        setLoading(false);
        return;
      }
    } catch (error) {
      console.error('Failed to check user role:', error);
      setConnectedDoctors([]);
      setLoading(false);
      return;
    }
    
    try {
      setLoading(true);
      const response = await doctorConnectionService.getConnectedDoctors();
      if (response.status === 'success') {
        setConnectedDoctors(response.data?.doctors || response.data || []);
      } else {
        setConnectedDoctors([]);
      }
    } catch (error) {
      // Silently fail - don't show error if user is a doctor
      if (error.message && error.message.includes('Only patients')) {
        console.log('🚫 Silently ignoring patient-only API error for doctor user');
        setConnectedDoctors([]);
        return;
      }
      console.error('Failed to load connected doctors:', error);
      setConnectedDoctors([]);
    } finally {
      setLoading(false);
    }
  };

  const handleDisconnect = (connection) => {
    const relationshipId = connection?.id;
    const doctorInfo = getDoctorInfo(connection);
    if (!relationshipId) return;

    Alert.alert(
      t('connectDoctor.confirmDisconnect') || 'Remove connection?',
      (t('connectDoctor.disconnectDesc') || `This will remove your connection with ${doctorInfo.displayName}.`),
      [
        { text: t('common.cancel') || 'Cancel', style: 'cancel' },
        {
          text: t('common.remove') || 'Remove',
          style: 'destructive',
          onPress: async () => {
            try {
              await doctorConnectionService.revokeConnection(relationshipId, '');
              // Refresh list
              await loadConnectedDoctors();
            } catch (e) {
              Alert.alert(t('connectDoctor.error') || 'Error', e?.message || 'Failed to remove connection');
            }
          }
        },
      ]
    );
  };

  const onRefresh = async () => {
    // Don't refresh if user is a doctor
    if (userRole === 'doctor') {
      return;
    }
    setRefreshing(true);
    await loadConnectedDoctors();
    setRefreshing(false);
  };

  const toggleSidebar = () => {
    setSidebarVisible(!sidebarVisible);
  };

  // Don't render if user is a doctor (will be redirected)
  if (roleChecked && userRole === 'doctor') {
    return null;
  }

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

        <Text style={{ fontSize: 32, fontWeight: '800', color: '#ffffff', marginBottom: 8 }}>
          {t('sidebar.messages')}
        </Text>
        <Text style={{ fontSize: 14, color: 'rgba(255, 255, 255, 0.7)' }}>
          {t('connectDoctor.connected')}
        </Text>
      </View>

      {/* Main Content */}
      <View style={{ flex: 1, backgroundColor: '#f8fafc', borderTopLeftRadius: 32, borderTopRightRadius: 32, paddingTop: 24 }}>
        {loading ? (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 60 }}>
            <ActivityIndicator size="large" color="#6366f1" />
            <Text style={{ color: '#64748b', marginTop: 16 }}>{t('common.loading')}</Text>
          </View>
        ) : connectedDoctors.length === 0 ? (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 60, paddingHorizontal: 40 }}>
            <View style={{
              width: 120,
              height: 120,
              borderRadius: 60,
              backgroundColor: '#e2e8f0',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 24,
            }}>
              <MaterialIcons name="message" size={64} color="#94a3b8" />
            </View>
            <Text style={{ fontSize: 24, fontWeight: '800', color: '#1e293b', marginBottom: 8, textAlign: 'center' }}>
              {t('connectDoctor.noConnectedDoctors')}
            </Text>
            <Text style={{ fontSize: 16, color: '#64748b', textAlign: 'center', marginBottom: 20 }}>
              {t('connectDoctor.findDoctors')}
            </Text>
            <Pressable
              onPress={() => router.push('/(tabs)/connect-to-doctor')}
              style={({ pressed }) => ({
                backgroundColor: pressed ? '#0ea5e9' : '#06b6d4',
                paddingVertical: 12,
                paddingHorizontal: 20,
                borderRadius: 12,
              })}
            >
              <Text style={{ color: '#ffffff', fontWeight: '700' }}>{t('connectDoctor.findDoctors')}</Text>
            </Pressable>
          </View>
        ) : (
          <ScrollView
            contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: Math.max(insets.bottom, 20) + 100 }}
            showsVerticalScrollIndicator={false}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          >
            {connectedDoctors.map((connection, index) => {
              const doctorInfo = getDoctorInfo(connection);
              if (!doctorInfo.id) {
                return null;
              }
              return (
                <View
                  key={doctorInfo.id || index}
                  style={{
                    backgroundColor: '#ffffff',
                    borderRadius: 20,
                    padding: 20,
                    marginBottom: 16,
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: 2 },
                    shadowOpacity: 0.08,
                    shadowRadius: 8,
                    elevation: 3,
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
                    <View style={{
                      width: 64,
                      height: 64,
                      borderRadius: 32,
                      backgroundColor: '#cffafe',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginRight: 16,
                      overflow: 'hidden',
                    }}>
                      {doctorInfo.avatar ? (
                        <Image source={{ uri: fixImageUrl(doctorInfo.avatar) || doctorInfo.avatar }} style={{ width: 64, height: 64 }} />
                      ) : (
                        <MaterialIcons name="person" size={32} color="#06b6d4" />
                      )}
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 18, fontWeight: '700', color: '#1e293b', marginBottom: 4 }}>
                        {doctorInfo.displayName}
                      </Text>
                      {doctorInfo.specialization?.length > 0 && (
                        <Text numberOfLines={1} style={{ fontSize: 13, color: '#64748b' }}>
                          {doctorInfo.specialization.join(', ')}
                        </Text>
                      )}
                    </View>
                  </View>

                  <View>
                    <Pressable
                      onPress={() => router.push(`/(tabs)/patient-prescriptions?doctorId=${doctorInfo.id}`)}
                      style={({ pressed }) => ({
                        backgroundColor: pressed ? '#7c3aed' : '#8b5cf6',
                        paddingVertical: 12,
                        borderRadius: 12,
                        alignItems: 'center',
                        flexDirection: 'row',
                        justifyContent: 'center',
                      })}
                    >
                      <MaterialIcons name="description" size={18} color="#ffffff" style={{ marginRight: 6 }} />
                      <Text style={{ fontSize: 13, fontWeight: '700', color: '#ffffff' }}>
                        {t('doctor.prescriptions')}
                      </Text>
                    </Pressable>
                  </View>

                  <Pressable
                    onPress={() => handleDisconnect(connection)}
                    style={({ pressed }) => ({
                      marginTop: 10,
                      backgroundColor: pressed ? '#fee2e2' : '#fff1f2',
                      borderWidth: 1,
                      borderColor: '#fecdd3',
                      paddingVertical: 10,
                      borderRadius: 12,
                      alignItems: 'center',
                      flexDirection: 'row',
                      justifyContent: 'center',
                    })}
                  >
                    <MaterialIcons name="link-off" size={18} color="#e11d48" style={{ marginRight: 6 }} />
                    <Text style={{ fontSize: 13, fontWeight: '800', color: '#e11d48' }}>
                      {t('connectDoctor.disconnect') || 'Remove connection'}
                    </Text>
                  </Pressable>
                </View>
              );
            })}
          </ScrollView>
        )}
      </View>

      <Sidebar
        visible={sidebarVisible}
        onClose={() => setSidebarVisible(false)}
        currentScreen="/(tabs)/patient-messages"
      />
    </SafeAreaView>
  );
}
