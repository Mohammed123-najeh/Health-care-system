import React, { useEffect, useState } from 'react';
import { View, Text, Pressable, ScrollView, RefreshControl, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import prescriptionService from '../services/prescriptionService';
import Sidebar from '../components/Sidebar';

export default function DoctorPrescriptions() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [prescriptions, setPrescriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [filter, setFilter] = useState('active'); // active, all, completed, cancelled

  useEffect(() => {
    loadPrescriptions();
  }, [filter]);

  const loadPrescriptions = async () => {
    try {
      setLoading(true);
      const params = filter !== 'all' ? { status: filter } : {};
      const response = await prescriptionService.getPrescriptions(params);
      if (response.status === 'success') {
        setPrescriptions(response.data?.prescriptions || []);
      }
    } catch (error) {
      console.error('Failed to load prescriptions:', error);
      Alert.alert('Error', 'Failed to load prescriptions. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadPrescriptions();
    setRefreshing(false);
  };

  const toggleSidebar = () => {
    setSidebarVisible(!sidebarVisible);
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

  return (
    <SafeAreaView className="flex-1 bg-white" edges={['left', 'right', 'bottom']}>
      <StatusBar style="light" />
      <View className="absolute inset-0">
        <LinearGradient colors={['#ec4899', '#db2777']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1 }} />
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
          {t('doctor.prescriptions')}
        </Text>
        <Text style={{ fontSize: 14, color: 'rgba(255, 255, 255, 0.7)' }}>
          {t('doctor.managePrescriptions')}
        </Text>
      </View>

      {/* Filter Tabs */}
      <View style={{ paddingHorizontal: 24, marginBottom: 16 }}>
        <View style={{ flexDirection: 'row', backgroundColor: 'rgba(255, 255, 255, 0.2)', borderRadius: 12, padding: 4, flexWrap: 'wrap', gap: 4 }}>
          {['active', 'completed', 'cancelled', 'all'].map((f) => (
            <Pressable
              key={f}
              onPress={() => setFilter(f)}
              style={{
                paddingHorizontal: 16,
                paddingVertical: 8,
                borderRadius: 8,
                backgroundColor: filter === f ? '#ffffff' : 'transparent',
              }}
            >
              <Text style={{
                fontSize: 13,
                fontWeight: '700',
                color: filter === f ? '#ec4899' : 'rgba(255, 255, 255, 0.8)',
                textTransform: 'capitalize',
              }}>
                {f === 'active' ? t('doctor.active') : f === 'completed' ? t('doctor.completed') : f === 'cancelled' ? t('doctor.cancelled') : t('doctor.all')}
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
              {t('doctor.noPrescriptionsFound')}
            </Text>
          </View>
        ) : (
          <ScrollView
            contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: Math.max(insets.bottom, 20) + 100 }}
            showsVerticalScrollIndicator={false}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          >
            {prescriptions.map((prescription) => (
              <Pressable
                key={prescription.id}
                onPress={() => router.push(`/(tabs)/doctor-prescription-detail?id=${prescription.id}`)}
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
                <View style={{ flexDirection: 'row', alignItems: 'flex-start', marginBottom: 12 }}>
                  <View style={{
                    width: 56,
                    height: 56,
                    borderRadius: 28,
                    backgroundColor: '#fce7f3',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginRight: 16,
                  }}>
                    <MaterialIcons name="description" size={28} color="#ec4899" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 18, fontWeight: '700', color: '#1e293b', marginBottom: 4 }}>
                      {prescription.patient?.first_name} {prescription.patient?.last_name}
                    </Text>
                    <Text style={{ fontSize: 14, color: '#64748b', marginBottom: 4 }}>
                      {prescription.medications?.length || 0} {prescription.medications?.length === 1 ? t('doctor.medication') : t('doctor.medications')}
                    </Text>
                    <Text style={{ fontSize: 12, color: '#94a3b8' }}>
                      {t('doctor.prescribed')}: {formatDate(prescription.prescription_date)}
                    </Text>
                  </View>
                  <View style={{
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    borderRadius: 12,
                    backgroundColor: `${getStatusColor(prescription.status)}20`,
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

                {prescription.medications && prescription.medications.length > 0 && (
                  <View style={{ marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#f1f5f9' }}>
                    {prescription.medications.slice(0, 2).map((med, index) => (
                      <Text key={index} style={{ fontSize: 13, color: '#64748b', marginBottom: 4 }}>
                        • {med.name} - {med.dosage} {med.unit} ({med.frequency})
                      </Text>
                    ))}
                    {prescription.medications.length > 2 && (
                      <Text style={{ fontSize: 13, color: '#94a3b8', fontStyle: 'italic' }}>
                        +{prescription.medications.length - 2} {t('doctor.more')}
                      </Text>
                    )}
                  </View>
                )}
              </Pressable>
            ))}
          </ScrollView>
        )}
      </View>

      <Sidebar
        visible={sidebarVisible}
        onClose={() => setSidebarVisible(false)}
        currentScreen="/(tabs)/doctor-prescriptions"
      />
    </SafeAreaView>
  );
}
