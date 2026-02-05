import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Alert,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import prescriptionService from '../services/prescriptionService';
import doctorConnectionService from '../services/doctorConnectionService';
import authService from '../services/authService';
import Sidebar from '../components/Sidebar';

export default function PatientPrescriptions() {
  const { t } = useTranslation();
  const { doctorId } = useLocalSearchParams();
  const insets = useSafeAreaInsets();
  const [prescriptions, setPrescriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [filter, setFilter] = useState('all'); // all, active, completed
  const [connectedDoctors, setConnectedDoctors] = useState([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [selectedDoctorId, setSelectedDoctorId] = useState(doctorId || 'all');
  const [userRole, setUserRole] = useState(null);
  const [isPatient, setIsPatient] = useState(true);
  const [roleChecked, setRoleChecked] = useState(false);

  useEffect(() => {
    checkUserRole();
  }, []);

  useEffect(() => {
    if (roleChecked && isPatient && userRole !== 'doctor') {
      loadPrescriptions();
    }
  }, [filter, selectedDoctorId, roleChecked, isPatient, userRole]);

  useEffect(() => {
    if (roleChecked && isPatient && userRole !== 'doctor') {
      loadConnectedDoctors();
    } else if (roleChecked && userRole === 'doctor') {
      setConnectedDoctors([]);
      setLoadingDoctors(false);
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
      setSelectedDoctorId(doctorId);
    }
  }, [doctorId]);

  const loadPrescriptions = async () => {
    try {
      setLoading(true);
      const params = {};
      if (selectedDoctorId && selectedDoctorId !== 'all') {
        // Filter by specific doctor if selected
        params.doctor_id = selectedDoctorId;
      }
      if (filter !== 'all') {
        params.status = filter;
      }
      
      const response = await prescriptionService.getPrescriptions(params);
      if (response.status === 'success') {
        setPrescriptions(response.data?.prescriptions || []);
      }
    } catch (error) {
      console.error('Failed to load prescriptions:', error);
      Alert.alert(t('doctor.error'), t('doctor.failedToLoad'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const loadConnectedDoctors = async () => {
    // Don't proceed if role hasn't been checked yet
    if (!roleChecked || userRole === null) {
      return;
    }
    
    // If user is a doctor, don't call the API
    if (userRole === 'doctor' || !isPatient) {
      console.log('🚫 Blocked loadConnectedDoctors - user is a doctor');
      setConnectedDoctors([]);
      setLoadingDoctors(false);
      return;
    }
    
    // Double-check user role synchronously before making API call
    try {
      const currentUser = await authService.getCurrentUser();
      const currentRole = currentUser?.role;
      
      if (currentRole === 'doctor') {
        console.log('🚫 Blocked loadConnectedDoctors - verified doctor role');
        setConnectedDoctors([]);
        setLoadingDoctors(false);
        return;
      }
    } catch (error) {
      console.error('Failed to check user role:', error);
      setConnectedDoctors([]);
      setLoadingDoctors(false);
      return;
    }
    
    try {
      setLoadingDoctors(true);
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
      setLoadingDoctors(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([loadPrescriptions(), loadConnectedDoctors()]);
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const getStatusColor = (status) => {
    const colors = {
      active: '#10b981',
      completed: '#6366f1',
      cancelled: '#ef4444',
    };
    return colors[status] || '#64748b';
  };

  const getDoctorLabel = (connection) => {
    const doctorProfile = connection?.doctor || connection || {};
    const doctorUser = doctorProfile.user || {};
    const firstName = doctorUser.first_name || doctorProfile.first_name || '';
    const lastName = doctorUser.last_name || doctorProfile.last_name || '';
    const name = `${firstName} ${lastName}`.trim();
    if (!name) return 'Doctor';
    return name.startsWith('Dr.') ? name : `Dr. ${name}`;
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#f8fafc' }} edges={['left', 'right', 'bottom']}>
      <StatusBar style="light" />
      <View style={{ position: 'absolute', inset: 0 }}>
        <LinearGradient colors={['#8b5cf6', '#6366f1']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1 }} />
      </View>

      {/* Header */}
      <View style={{ paddingHorizontal: 24, paddingTop: 20 + (insets.top || 0), paddingBottom: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <Pressable
            onPress={() => router.replace('/(tabs)/profile')}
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
            onPress={() => setSidebarVisible(true)}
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
          {t('doctor.prescriptions')}
        </Text>
        <Text style={{ fontSize: 14, color: 'rgba(255, 255, 255, 0.7)' }}>
          {t('doctor.viewYourPrescriptions')}
        </Text>
      </View>

      {/* Connected Doctors */}
      <View style={{ paddingHorizontal: 24, marginBottom: 16 }}>
        <Text style={{ fontSize: 14, fontWeight: '700', color: '#ffffff', marginBottom: 10 }}>
          {t('connectDoctor.connected')}
        </Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingRight: 12 }}>
          <Pressable
            onPress={() => setSelectedDoctorId('all')}
            style={({ pressed }) => ({
              paddingHorizontal: 14,
              paddingVertical: 8,
              borderRadius: 999,
              marginRight: 8,
              backgroundColor: selectedDoctorId === 'all' ? '#ffffff' : 'rgba(255, 255, 255, 0.2)',
              opacity: pressed ? 0.9 : 1,
            })}
          >
            <Text style={{ fontSize: 12, fontWeight: '700', color: selectedDoctorId === 'all' ? '#8b5cf6' : '#ffffff' }}>
              {t('common.all')}
            </Text>
          </Pressable>

          {loadingDoctors ? (
            <View style={{ justifyContent: 'center', paddingHorizontal: 8 }}>
              <ActivityIndicator size="small" color="#ffffff" />
            </View>
          ) : (
            connectedDoctors.map((connection, index) => {
              const doctorProfile = connection?.doctor || connection || {};
              const doctorIdValue = connection?.doctor_id || doctorProfile.user_id || doctorProfile.user?.id || doctorProfile.id;
              if (!doctorIdValue) return null;
              return (
                <Pressable
                  key={doctorIdValue || index}
                  onPress={() => setSelectedDoctorId(String(doctorIdValue))}
                  style={({ pressed }) => ({
                    paddingHorizontal: 14,
                    paddingVertical: 8,
                    borderRadius: 999,
                    marginRight: 8,
                    backgroundColor: String(selectedDoctorId) === String(doctorIdValue) ? '#ffffff' : 'rgba(255, 255, 255, 0.2)',
                    opacity: pressed ? 0.9 : 1,
                  })}
                >
                  <Text style={{
                    fontSize: 12,
                    fontWeight: '700',
                    color: String(selectedDoctorId) === String(doctorIdValue) ? '#8b5cf6' : '#ffffff',
                  }}>
                    {getDoctorLabel(connection)}
                  </Text>
                </Pressable>
              );
            })
          )}
        </ScrollView>
        {!loadingDoctors && connectedDoctors.length === 0 && (
          <View style={{ marginTop: 10 }}>
            <Text style={{ color: 'rgba(255, 255, 255, 0.8)', fontSize: 12, marginBottom: 8 }}>
              {t('connectDoctor.noConnectedDoctors')}
            </Text>
            <Pressable
              onPress={() => router.push('/(tabs)/connect-to-doctor')}
              style={({ pressed }) => ({
                alignSelf: 'flex-start',
                paddingHorizontal: 12,
                paddingVertical: 8,
                borderRadius: 12,
                backgroundColor: pressed ? '#0ea5e9' : '#06b6d4',
              })}
            >
              <Text style={{ color: '#ffffff', fontSize: 12, fontWeight: '700' }}>
                {t('connectDoctor.findDoctors')}
              </Text>
            </Pressable>
          </View>
        )}
      </View>

      {/* Filter Tabs */}
      <View style={{ paddingHorizontal: 24, marginBottom: 16 }}>
        <View style={{ flexDirection: 'row', backgroundColor: 'rgba(255, 255, 255, 0.2)', borderRadius: 12, padding: 4 }}>
          {['all', 'active', 'completed'].map((f) => (
            <Pressable
              key={f}
              onPress={() => setFilter(f)}
              style={{
                flex: 1,
                paddingVertical: 10,
                borderRadius: 8,
                backgroundColor: filter === f ? '#ffffff' : 'transparent',
                alignItems: 'center',
              }}
            >
              <Text style={{
                fontSize: 12,
                fontWeight: '700',
                color: filter === f ? '#8b5cf6' : 'rgba(255, 255, 255, 0.8)',
              }}>
                {t(`doctor.${f}`)}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {/* Main Content */}
      <View style={{ flex: 1, backgroundColor: '#f8fafc', borderTopLeftRadius: 32, borderTopRightRadius: 32, paddingTop: 24 }}>
        {loading ? (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 60 }}>
            <ActivityIndicator size="large" color="#6366f1" />
            <Text style={{ color: '#64748b', marginTop: 16 }}>{t('doctor.loadingPrescriptions')}</Text>
          </View>
        ) : prescriptions.length === 0 ? (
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
              <MaterialIcons name="description" size={64} color="#94a3b8" />
            </View>
            <Text style={{ fontSize: 24, fontWeight: '800', color: '#1e293b', marginBottom: 8, textAlign: 'center' }}>
              {t('doctor.noPrescriptions')}
            </Text>
            <Text style={{ fontSize: 16, color: '#64748b', textAlign: 'center' }}>
              {t('doctor.noPrescriptionsDesc')}
            </Text>
          </View>
        ) : (
          <ScrollView
            contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: Math.max(insets.bottom, 20) + 100 }}
            showsVerticalScrollIndicator={false}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          >
            {prescriptions.map((prescription) => (
              <View
                key={prescription.id}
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
                {/* Header */}
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 20, fontWeight: '800', color: '#1e293b', marginBottom: 4 }}>
                      {t('doctor.prescription')} #{prescription.id}
                    </Text>
                    {prescription.doctor && (
                      <Text style={{ fontSize: 14, color: '#64748b' }}>
                        {t('doctor.by')} Dr. {prescription.doctor.first_name} {prescription.doctor.last_name}
                      </Text>
                    )}
                  </View>
                  <View style={{
                    backgroundColor: getStatusColor(prescription.status) + '20',
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    borderRadius: 12,
                  }}>
                    <Text style={{
                      fontSize: 12,
                      fontWeight: '700',
                      color: getStatusColor(prescription.status),
                      textTransform: 'capitalize',
                    }}>
                      {prescription.status}
                    </Text>
                  </View>
                </View>

                {/* Medications */}
                {prescription.medications && prescription.medications.length > 0 && (
                  <View style={{ marginBottom: 16 }}>
                    <Text style={{ fontSize: 16, fontWeight: '700', color: '#1e293b', marginBottom: 12 }}>
                      {t('doctor.medications')}
                    </Text>
                    {prescription.medications.map((med, index) => (
                      <View
                        key={index}
                        style={{
                          backgroundColor: '#f8fafc',
                          borderRadius: 12,
                          padding: 14,
                          marginBottom: 10,
                          borderLeftWidth: 3,
                          borderLeftColor: '#6366f1',
                        }}
                      >
                        <Text style={{ fontSize: 16, fontWeight: '700', color: '#1e293b', marginBottom: 6 }}>
                          {med.name}
                        </Text>
                        <View style={{ gap: 4 }}>
                          <Text style={{ fontSize: 14, color: '#64748b' }}>
                            {t('doctor.dosage')}: {med.dosage} {med.unit}
                          </Text>
                          <Text style={{ fontSize: 14, color: '#64748b' }}>
                            {t('doctor.frequency')}: {med.frequency}
                          </Text>
                          <Text style={{ fontSize: 14, color: '#64748b' }}>
                            {t('doctor.duration')}: {med.duration}
                          </Text>
                          {med.quantity && (
                            <Text style={{ fontSize: 14, color: '#64748b' }}>
                              {t('doctor.quantity')}: {med.quantity}
                            </Text>
                          )}
                          {med.instructions && (
                            <Text style={{ fontSize: 14, color: '#1e293b', marginTop: 4, fontStyle: 'italic' }}>
                              {t('doctor.instructions')}: {med.instructions}
                            </Text>
                          )}
                        </View>
                      </View>
                    ))}
                  </View>
                )}

                {/* Instructions */}
                {prescription.instructions && (
                  <View style={{ marginBottom: 12 }}>
                    <Text style={{ fontSize: 14, fontWeight: '700', color: '#1e293b', marginBottom: 6 }}>
                      {t('doctor.generalInstructions')}:
                    </Text>
                    <Text style={{ fontSize: 14, color: '#64748b' }}>
                      {prescription.instructions}
                    </Text>
                  </View>
                )}

                {/* Notes */}
                {prescription.notes && (
                  <View style={{ marginBottom: 12 }}>
                    <Text style={{ fontSize: 14, fontWeight: '700', color: '#1e293b', marginBottom: 6 }}>
                      {t('doctor.notes')}:
                    </Text>
                    <Text style={{ fontSize: 14, color: '#64748b' }}>
                      {prescription.notes}
                    </Text>
                  </View>
                )}

                {/* Dates */}
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#e2e8f0' }}>
                  <View>
                    <Text style={{ fontSize: 12, color: '#94a3b8', marginBottom: 4 }}>
                      {t('doctor.prescriptionDate')}
                    </Text>
                    <Text style={{ fontSize: 14, fontWeight: '600', color: '#1e293b' }}>
                      {formatDate(prescription.prescription_date)}
                    </Text>
                  </View>
                  {prescription.valid_until && (
                    <View>
                      <Text style={{ fontSize: 12, color: '#94a3b8', marginBottom: 4 }}>
                        {t('doctor.validUntil')}
                      </Text>
                      <Text style={{ fontSize: 14, fontWeight: '600', color: '#1e293b' }}>
                        {formatDate(prescription.valid_until)}
                      </Text>
                    </View>
                  )}
                </View>
              </View>
            ))}
          </ScrollView>
        )}
      </View>

      <Sidebar
        visible={sidebarVisible}
        onClose={() => setSidebarVisible(false)}
        currentScreen="/(tabs)/patient-prescriptions"
      />
    </SafeAreaView>
  );
}
