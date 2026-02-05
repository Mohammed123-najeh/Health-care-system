import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Alert,
  ActivityIndicator,
  Image,
  RefreshControl,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import doctorPatientDataService from '../services/doctorPatientDataService';
import Sidebar from '../components/Sidebar';

export default function DoctorPatientDetail() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams();
  const insets = useSafeAreaInsets();
  const [patient, setPatient] = useState(null);
  const [profile, setProfile] = useState(null);
  const [labReports, setLabReports] = useState([]);
  const [medications, setMedications] = useState([]);
  const [visits, setVisits] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [activeTab, setActiveTab] = useState('overview'); // 'overview', 'reports', 'medications', 'visits'

  useEffect(() => {
    if (id) {
      loadPatientData();
    }
  }, [id]);

  const loadPatientData = async () => {
    try {
      setLoading(true);
      await Promise.all([
        loadPatientProfile(),
        loadPatientSummary(),
      ]);
    } catch (error) {
      console.error('Failed to load patient data:', error);
      Alert.alert(t('doctor.error'), t('doctor.failedToLoad'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const loadPatientProfile = async () => {
    try {
      const response = await doctorPatientDataService.getPatientProfile(id);
      if (response.status === 'success') {
        setPatient(response.data.patient);
        setProfile(response.data.profile);
      }
    } catch (error) {
      console.error('Failed to load patient profile:', error);
    }
  };

  const loadPatientSummary = async () => {
    try {
      const response = await doctorPatientDataService.getPatientSummary(id);
      if (response.status === 'success') {
        setSummary(response.data);
        setLabReports(response.data.recent_lab_reports || []);
        setMedications(response.data.current_medications || []);
        setVisits(response.data.recent_visits || []);
      }
    } catch (error) {
      console.error('Failed to load patient summary:', error);
    }
  };

  const loadLabReports = async () => {
    try {
      const response = await doctorPatientDataService.getPatientLabReports(id);
      if (response.status === 'success') {
        setLabReports(response.data.reports || []);
      }
    } catch (error) {
      console.error('Failed to load lab reports:', error);
    }
  };

  const loadMedications = async () => {
    try {
      const response = await doctorPatientDataService.getPatientMedications(id);
      if (response.status === 'success') {
        setMedications(response.data || []);
      }
    } catch (error) {
      console.error('Failed to load medications:', error);
    }
  };

  const loadVisits = async () => {
    try {
      const response = await doctorPatientDataService.getPatientDoctorVisits(id);
      if (response.status === 'success') {
        setVisits(response.data || []);
      }
    } catch (error) {
      console.error('Failed to load visits:', error);
    }
  };

  useEffect(() => {
    if (activeTab === 'reports') {
      loadLabReports();
    } else if (activeTab === 'medications') {
      loadMedications();
    } else if (activeTab === 'visits') {
      loadVisits();
    }
  }, [activeTab]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadPatientData();
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const toggleSidebar = () => {
    setSidebarVisible(!sidebarVisible);
  };

  if (loading) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: '#f8fafc' }}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator size="large" color="#6366f1" />
          <Text style={{ marginTop: 16, color: '#64748b' }}>{t('doctor.loadingPatientData')}</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!patient) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: '#f8fafc' }}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40 }}>
          <MaterialIcons name="error-outline" size={64} color="#ef4444" />
          <Text style={{ fontSize: 20, fontWeight: '800', color: '#1e293b', marginTop: 16, textAlign: 'center' }}>
            {t('doctor.patientNotFound')}
          </Text>
          <Pressable
            onPress={() => router.back()}
            style={{
              marginTop: 24,
              backgroundColor: '#6366f1',
              paddingHorizontal: 24,
              paddingVertical: 12,
              borderRadius: 12,
            }}
          >
            <Text style={{ color: '#ffffff', fontWeight: '700' }}>{t('common.goBack')}</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#f8fafc' }} edges={['left', 'right', 'bottom']}>
      <StatusBar style="light" />
      <View style={{ position: 'absolute', inset: 0 }}>
        <LinearGradient colors={['#10b981', '#059669']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1 }} />
      </View>

      {/* Header */}
      <View style={{ paddingHorizontal: 24, paddingTop: 20 + (insets.top || 0), paddingBottom: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <Pressable
            onPress={() => router.back()}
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

        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
          <View style={{
            width: 80,
            height: 80,
            borderRadius: 40,
            backgroundColor: 'rgba(255, 255, 255, 0.2)',
            alignItems: 'center',
            justifyContent: 'center',
            marginRight: 16,
            overflow: 'hidden',
          }}>
            {patient.profile_picture ? (
              <Image source={{ uri: patient.profile_picture }} style={{ width: 80, height: 80 }} />
            ) : (
              <MaterialIcons name="person" size={40} color="#ffffff" />
            )}
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 28, fontWeight: '800', color: '#ffffff', marginBottom: 4 }}>
              {patient.first_name} {patient.last_name}
            </Text>
            {patient.email && (
              <Text style={{ fontSize: 14, color: 'rgba(255, 255, 255, 0.8)' }}>
                {patient.email}
              </Text>
            )}
            {patient.phone_number && (
              <Text style={{ fontSize: 14, color: 'rgba(255, 255, 255, 0.8)' }}>
                {patient.phone_number}
              </Text>
            )}
          </View>
        </View>
      </View>

      {/* Tabs */}
      <View style={{ paddingHorizontal: 24, marginBottom: 16 }}>
        <View style={{ flexDirection: 'row', backgroundColor: 'rgba(255, 255, 255, 0.2)', borderRadius: 12, padding: 4 }}>
          {[
            { id: 'overview', label: t('doctor.overview'), icon: 'dashboard' },
            { id: 'reports', label: t('doctor.labReports'), icon: 'assignment' },
            { id: 'medications', label: t('doctor.medications'), icon: 'medication' },
            { id: 'visits', label: t('doctor.visits'), icon: 'event' },
          ].map((tab) => (
            <Pressable
              key={tab.id}
              onPress={() => setActiveTab(tab.id)}
              style={{
                flex: 1,
                paddingVertical: 10,
                borderRadius: 8,
                backgroundColor: activeTab === tab.id ? '#ffffff' : 'transparent',
                alignItems: 'center',
              }}
            >
              <Text style={{
                fontSize: 12,
                fontWeight: '700',
                color: activeTab === tab.id ? '#10b981' : 'rgba(255, 255, 255, 0.8)',
              }}>
                {tab.label}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {/* Main Content */}
      <View style={{ flex: 1, backgroundColor: '#f8fafc', borderTopLeftRadius: 32, borderTopRightRadius: 32, paddingTop: 24 }}>
        <ScrollView
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: Math.max(insets.bottom, 20) + 100 }}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
          {activeTab === 'overview' && (
            <>
              {/* MedGemma diagnosis assistant - quick access */}
              <Pressable
                onPress={() => router.push(`/(tabs)/doctor-medgemma?patientId=${id}`)}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  backgroundColor: '#f0fdfa',
                  borderRadius: 16,
                  padding: 16,
                  marginBottom: 16,
                  borderWidth: 1.5,
                  borderColor: '#0d9488',
                  shadowColor: '#0d9488',
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.1,
                  shadowRadius: 8,
                  elevation: 3,
                }}
              >
                <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: '#ccfbf1', alignItems: 'center', justifyContent: 'center', marginRight: 14 }}>
                  <MaterialIcons name="psychology" size={26} color="#0d9488" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 16, fontWeight: '800', color: '#0f172a', marginBottom: 2 }}>{t('doctor.askMedGemma')}</Text>
                  <Text style={{ fontSize: 13, color: '#64748b' }}>{t('doctor.diagnosisAssistant')}</Text>
                </View>
                <MaterialIcons name="chevron-right" size={24} color="#0d9488" />
              </Pressable>

              {/* Patient Profile Info */}
              {profile && (
                <View style={{
                  backgroundColor: '#ffffff',
                  borderRadius: 20,
                  padding: 20,
                  marginBottom: 16,
                  shadowColor: '#000',
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.08,
                  shadowRadius: 8,
                  elevation: 3,
                }}>
                  <Text style={{ fontSize: 20, fontWeight: '800', color: '#1e293b', marginBottom: 16 }}>
                    {t('doctor.patientProfile')}
                  </Text>
                  <View style={{ gap: 12 }}>
                    {profile.age && (
                      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <MaterialIcons name="cake" size={20} color="#6366f1" style={{ marginRight: 12 }} />
                        <Text style={{ fontSize: 15, color: '#1e293b' }}>
                          {t('doctor.age')}: {profile.age} {t('doctor.years')}
                        </Text>
                      </View>
                    )}
                    {profile.gender && (
                      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <MaterialIcons name="person" size={20} color="#6366f1" style={{ marginRight: 12 }} />
                        <Text style={{ fontSize: 15, color: '#1e293b' }}>
                          {t('doctor.gender')}: {profile.gender}
                        </Text>
                      </View>
                    )}
                    {profile.blood_type && (
                      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <MaterialIcons name="bloodtype" size={20} color="#ef4444" style={{ marginRight: 12 }} />
                        <Text style={{ fontSize: 15, color: '#1e293b' }}>
                          {t('doctor.bloodType')}: {profile.blood_type}
                        </Text>
                      </View>
                    )}
                    {profile.height && (
                      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <MaterialIcons name="height" size={20} color="#10b981" style={{ marginRight: 12 }} />
                        <Text style={{ fontSize: 15, color: '#1e293b' }}>
                          {t('doctor.height')}: {profile.height} cm
                        </Text>
                      </View>
                    )}
                    {profile.weight && (
                      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <MaterialIcons name="monitor-weight" size={20} color="#10b981" style={{ marginRight: 12 }} />
                        <Text style={{ fontSize: 15, color: '#1e293b' }}>
                          {t('doctor.weight')}: {profile.weight} kg
                        </Text>
                      </View>
                    )}
                    {profile.allergies && (
                      <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
                        <MaterialIcons name="warning" size={20} color="#f59e0b" style={{ marginRight: 12, marginTop: 2 }} />
                        <View style={{ flex: 1 }}>
                          <Text style={{ fontSize: 15, fontWeight: '700', color: '#1e293b', marginBottom: 4 }}>
                            {t('doctor.allergies')}:
                          </Text>
                          <Text style={{ fontSize: 14, color: '#64748b' }}>{profile.allergies}</Text>
                        </View>
                      </View>
                    )}
                    {profile.medical_conditions && (
                      <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
                        <MaterialIcons name="medical-services" size={20} color="#6366f1" style={{ marginRight: 12, marginTop: 2 }} />
                        <View style={{ flex: 1 }}>
                          <Text style={{ fontSize: 15, fontWeight: '700', color: '#1e293b', marginBottom: 4 }}>
                            {t('doctor.medicalConditions')}:
                          </Text>
                          <Text style={{ fontSize: 14, color: '#64748b' }}>{profile.medical_conditions}</Text>
                        </View>
                      </View>
                    )}
                    {profile.family_history && (
                      <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
                        <MaterialIcons name="family-restroom" size={20} color="#8b5cf6" style={{ marginRight: 12, marginTop: 2 }} />
                        <View style={{ flex: 1 }}>
                          <Text style={{ fontSize: 15, fontWeight: '700', color: '#1e293b', marginBottom: 4 }}>
                            {t('doctor.familyHistory')}:
                          </Text>
                          <Text style={{ fontSize: 14, color: '#64748b' }}>{profile.family_history}</Text>
                        </View>
                      </View>
                    )}
                  </View>
                </View>
              )}

              {/* Health Metrics */}
              {summary && summary.health_metrics && (
                <View style={{
                  backgroundColor: '#ffffff',
                  borderRadius: 20,
                  padding: 20,
                  marginBottom: 16,
                  shadowColor: '#000',
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.08,
                  shadowRadius: 8,
                  elevation: 3,
                }}>
                  <Text style={{ fontSize: 20, fontWeight: '800', color: '#1e293b', marginBottom: 16 }}>
                    {t('doctor.healthMetrics')}
                  </Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
                    <View style={{
                      flex: 1,
                      minWidth: '45%',
                      backgroundColor: '#e0e7ff',
                      padding: 16,
                      borderRadius: 12,
                      alignItems: 'center',
                    }}>
                      <MaterialIcons name="assignment" size={32} color="#6366f1" />
                      <Text style={{ fontSize: 24, fontWeight: '800', color: '#6366f1', marginTop: 8 }}>
                        {summary.health_metrics.total_reports || 0}
                      </Text>
                      <Text style={{ fontSize: 12, color: '#64748b', marginTop: 4 }}>
                        {t('doctor.labReports')}
                      </Text>
                    </View>
                    <View style={{
                      flex: 1,
                      minWidth: '45%',
                      backgroundColor: '#d1fae5',
                      padding: 16,
                      borderRadius: 12,
                      alignItems: 'center',
                    }}>
                      <MaterialIcons name="medication" size={32} color="#10b981" />
                      <Text style={{ fontSize: 24, fontWeight: '800', color: '#10b981', marginTop: 8 }}>
                        {summary.health_metrics.total_medications || 0}
                      </Text>
                      <Text style={{ fontSize: 12, color: '#64748b', marginTop: 4 }}>
                        {t('doctor.medications')}
                      </Text>
                    </View>
                    <View style={{
                      flex: 1,
                      minWidth: '45%',
                      backgroundColor: '#fef3c7',
                      padding: 16,
                      borderRadius: 12,
                      alignItems: 'center',
                    }}>
                      <MaterialIcons name="event" size={32} color="#f59e0b" />
                      <Text style={{ fontSize: 24, fontWeight: '800', color: '#f59e0b', marginTop: 8 }}>
                        {summary.health_metrics.total_visits || 0}
                      </Text>
                      <Text style={{ fontSize: 12, color: '#64748b', marginTop: 4 }}>
                        {t('doctor.visits')}
                      </Text>
                    </View>
                  </View>
                </View>
              )}

              {/* Recent Lab Reports */}
              {summary && summary.recent_lab_reports && summary.recent_lab_reports.length > 0 && (
                <View style={{
                  backgroundColor: '#ffffff',
                  borderRadius: 20,
                  padding: 20,
                  marginBottom: 16,
                  shadowColor: '#000',
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.08,
                  shadowRadius: 8,
                  elevation: 3,
                }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                    <Text style={{ fontSize: 20, fontWeight: '800', color: '#1e293b' }}>
                      {t('doctor.recentLabReports')}
                    </Text>
                    <Pressable onPress={() => setActiveTab('reports')}>
                      <Text style={{ fontSize: 14, fontWeight: '600', color: '#6366f1' }}>
                        {t('common.viewAll')}
                      </Text>
                    </Pressable>
                  </View>
                  {summary.recent_lab_reports.slice(0, 3).map((report) => (
                    <Pressable
                      key={report.id}
                      onPress={() => router.push(`/(tabs)/report-detail?id=${report.id}&patientId=${id}`)}
                      style={{
                        backgroundColor: '#f8fafc',
                        borderRadius: 12,
                        padding: 16,
                        marginBottom: 12,
                        borderWidth: 1,
                        borderColor: '#e2e8f0',
                      }}
                    >
                      <Text style={{ fontSize: 16, fontWeight: '700', color: '#1e293b', marginBottom: 4 }}>
                        {report.document_type || t('doctor.labReport')}
                      </Text>
                      <Text style={{ fontSize: 13, color: '#64748b' }}>
                        {formatDate(report.report_date || report.created_at)}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              )}

              {/* Current Medications */}
              {summary && summary.current_medications && summary.current_medications.length > 0 && (
                <View style={{
                  backgroundColor: '#ffffff',
                  borderRadius: 20,
                  padding: 20,
                  marginBottom: 16,
                  shadowColor: '#000',
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.08,
                  shadowRadius: 8,
                  elevation: 3,
                }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                    <Text style={{ fontSize: 20, fontWeight: '800', color: '#1e293b' }}>
                      {t('doctor.currentMedications')}
                    </Text>
                    <Pressable onPress={() => setActiveTab('medications')}>
                      <Text style={{ fontSize: 14, fontWeight: '600', color: '#6366f1' }}>
                        {t('common.viewAll')}
                      </Text>
                    </Pressable>
                  </View>
                  {summary.current_medications.slice(0, 3).map((medication) => (
                    <View
                      key={medication.id}
                      style={{
                        backgroundColor: '#f8fafc',
                        borderRadius: 12,
                        padding: 16,
                        marginBottom: 12,
                        borderWidth: 1,
                        borderColor: '#e2e8f0',
                      }}
                    >
                      <Text style={{ fontSize: 16, fontWeight: '700', color: '#1e293b', marginBottom: 4 }}>
                        {medication.name}
                      </Text>
                      <Text style={{ fontSize: 13, color: '#64748b' }}>
                        {medication.dose} {medication.unit} - {medication.purpose}
                      </Text>
                    </View>
                  ))}
                </View>
              )}
            </>
          )}

          {activeTab === 'reports' && (
            <View>
              {labReports.length === 0 ? (
                <View style={{ alignItems: 'center', paddingVertical: 60 }}>
                  <MaterialIcons name="assignment" size={64} color="#cbd5e1" />
                  <Text style={{ fontSize: 18, fontWeight: '700', color: '#64748b', marginTop: 16 }}>
                    {t('doctor.noLabReports')}
                  </Text>
                </View>
              ) : (
                labReports.map((report) => (
                  <Pressable
                    key={report.id}
                    onPress={() => router.push(`/(tabs)/report-detail?id=${report.id}&patientId=${id}`)}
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
                    <Text style={{ fontSize: 18, fontWeight: '700', color: '#1e293b', marginBottom: 8 }}>
                      {report.document_type || t('doctor.labReport')}
                    </Text>
                    <Text style={{ fontSize: 14, color: '#64748b', marginBottom: 4 }}>
                      {formatDate(report.report_date || report.created_at)}
                    </Text>
                    {report.simplified_summary && (
                      <Text style={{ fontSize: 14, color: '#1e293b', marginTop: 8 }} numberOfLines={2}>
                        {report.simplified_summary}
                      </Text>
                    )}
                  </Pressable>
                ))
              )}
            </View>
          )}

          {activeTab === 'medications' && (
            <View>
              {medications.length === 0 ? (
                <View style={{ alignItems: 'center', paddingVertical: 60 }}>
                  <MaterialIcons name="medication" size={64} color="#cbd5e1" />
                  <Text style={{ fontSize: 18, fontWeight: '700', color: '#64748b', marginTop: 16 }}>
                    {t('doctor.noMedications')}
                  </Text>
                </View>
              ) : (
                medications.map((medication) => (
                  <View
                    key={medication.id}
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
                    <Text style={{ fontSize: 18, fontWeight: '700', color: '#1e293b', marginBottom: 8 }}>
                      {medication.name}
                    </Text>
                    <Text style={{ fontSize: 14, color: '#64748b', marginBottom: 4 }}>
                      {medication.dose} {medication.unit}
                    </Text>
                    <Text style={{ fontSize: 14, color: '#64748b', marginBottom: 4 }}>
                      {t('doctor.purpose')}: {medication.purpose}
                    </Text>
                    {medication.times_per_day && medication.times_per_day.length > 0 && (
                      <Text style={{ fontSize: 14, color: '#64748b' }}>
                        {t('doctor.timesPerDay')}: {medication.times_per_day.join(', ')}
                      </Text>
                    )}
                  </View>
                ))
              )}
            </View>
          )}

          {activeTab === 'visits' && (
            <View>
              {visits.length === 0 ? (
                <View style={{ alignItems: 'center', paddingVertical: 60 }}>
                  <MaterialIcons name="event" size={64} color="#cbd5e1" />
                  <Text style={{ fontSize: 18, fontWeight: '700', color: '#64748b', marginTop: 16 }}>
                    {t('doctor.noVisits')}
                  </Text>
                </View>
              ) : (
                visits.map((visit) => (
                  <View
                    key={visit.id}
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
                    <Text style={{ fontSize: 18, fontWeight: '700', color: '#1e293b', marginBottom: 8 }}>
                      {formatDate(visit.visit_date)}
                    </Text>
                    {visit.summary && (
                      <Text style={{ fontSize: 14, color: '#64748b' }} numberOfLines={3}>
                        {visit.summary}
                      </Text>
                    )}
                  </View>
                ))
              )}
            </View>
          )}
        </ScrollView>
      </View>

      <Sidebar
        visible={sidebarVisible}
        onClose={() => setSidebarVisible(false)}
        currentScreen="/(tabs)/doctor-patient-detail"
      />
    </SafeAreaView>
  );
}
