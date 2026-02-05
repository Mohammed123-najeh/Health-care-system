import React, { useEffect, useState } from 'react';
import { View, Text, Pressable, ScrollView, RefreshControl, ActivityIndicator, TextInput, Alert, Image } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import doctorConnectionService from '../services/doctorConnectionService';
import Sidebar from '../components/Sidebar';

export default function DoctorPatients() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [patients, setPatients] = useState([]);
  const [pendingRequests, setPendingRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('connected'); // 'connected' or 'pending'

  useEffect(() => {
    if (activeTab === 'connected') {
      loadPatients();
    } else {
      loadPendingRequests();
    }
  }, [activeTab]);

  const loadPatients = async (search = '') => {
    try {
      setLoading(true);
      const params = search ? { search } : {};
      const response = await doctorConnectionService.getConnectedPatients(params);
      if (response.status === 'success') {
        setPatients(response.data?.patients || []);
      }
    } catch (error) {
      console.error('Failed to load patients:', error);
      Alert.alert(t('doctor.error'), t('doctor.failedToLoad'));
    } finally {
      setLoading(false);
    }
  };

  const loadPendingRequests = async () => {
    try {
      setLoading(true);
      const response = await doctorConnectionService.getPendingRequests();
      if (response.status === 'success') {
        setPendingRequests(response.data?.requests || response.data || []);
      }
    } catch (error) {
      console.error('Failed to load pending requests:', error);
      setPendingRequests([]);
    } finally {
      setLoading(false);
    }
  };

  const handleAcceptRequest = async (requestId) => {
    try {
      const response = await doctorConnectionService.acceptRequest(requestId);
      if (response.status === 'success') {
        Alert.alert(t('connectDoctor.success'), t('connectDoctor.requestAccepted'));
        loadPendingRequests();
        loadPatients(); // Reload connected patients
      }
    } catch (error) {
      Alert.alert(t('connectDoctor.error'), error.message || t('connectDoctor.failedToAccept'));
    }
  };

  const handleDeclineRequest = async (requestId) => {
    Alert.alert(
      t('connectDoctor.declineRequest'),
      t('connectDoctor.declineConfirm'),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('connectDoctor.decline'),
          style: 'destructive',
          onPress: async () => {
            try {
              const response = await doctorConnectionService.declineRequest(requestId);
              if (response.status === 'success') {
                Alert.alert(t('connectDoctor.success'), t('connectDoctor.requestDeclined'));
                loadPendingRequests();
              }
            } catch (error) {
              Alert.alert(t('connectDoctor.error'), error.message || t('connectDoctor.failedToDecline'));
            }
          },
        },
      ]
    );
  };

  const handleCancelConnection = async (connectionId, patientName) => {
    Alert.alert(
      t('connectDoctor.cancelConnection'),
      t('connectDoctor.cancelConnectionConfirmDoctor', { name: patientName }),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('connectDoctor.disconnect'),
          style: 'destructive',
          onPress: async () => {
            try {
              const response = await doctorConnectionService.revokeConnection(connectionId);
              if (response.status === 'success') {
                Alert.alert(t('connectDoctor.success'), t('connectDoctor.connectionCancelled'));
                loadPatients(searchQuery);
              }
            } catch (error) {
              Alert.alert(t('connectDoctor.error'), error.message || t('connectDoctor.failedToCancelConnection'));
            }
          },
        },
      ]
    );
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadPatients(searchQuery);
    setRefreshing(false);
  };

  const handleSearch = (text) => {
    setSearchQuery(text);
    loadPatients(text);
  };

  const toggleSidebar = () => {
    setSidebarVisible(!sidebarVisible);
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  return (
    <SafeAreaView className="flex-1 bg-white" edges={['left', 'right', 'bottom']}>
      <StatusBar style="light" />
      <View className="absolute inset-0">
        <LinearGradient colors={['#10b981', '#059669']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1 }} />
      </View>

      {/* Header */}
      <View style={{ paddingHorizontal: 24, paddingTop: 20 + (insets.top || 0), paddingBottom: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, gap: 12 }}>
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
          
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Pressable
              onPress={() => router.push('/(tabs)/doctor-messages')}
              style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                backgroundColor: 'rgba(255, 255, 255, 0.2)',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <MaterialIcons name="message" size={24} color="#ffffff" />
            </Pressable>
            <Pressable
              onPress={() => router.push('/(tabs)/doctor-search-patients')}
              style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                backgroundColor: 'rgba(255, 255, 255, 0.2)',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <MaterialIcons name="person-add" size={24} color="#ffffff" />
            </Pressable>
          </View>
        </View>

        <Text style={{ fontSize: 32, fontWeight: '800', color: '#ffffff', marginBottom: 8 }}>
          {t('doctor.myPatients')}
        </Text>
        <Text style={{ fontSize: 14, color: 'rgba(255, 255, 255, 0.7)' }}>
          {t('doctor.manageConnectedPatients')}
        </Text>
      </View>

      {/* Tabs */}
      <View style={{ paddingHorizontal: 24, marginBottom: 16 }}>
        <View style={{ flexDirection: 'row', backgroundColor: 'rgba(255, 255, 255, 0.2)', borderRadius: 12, padding: 4 }}>
          <Pressable
            onPress={() => setActiveTab('connected')}
            style={{
              flex: 1,
              paddingVertical: 10,
              borderRadius: 8,
              backgroundColor: activeTab === 'connected' ? '#ffffff' : 'transparent',
              alignItems: 'center',
            }}
          >
            <Text style={{ 
              fontSize: 14, 
              fontWeight: '700', 
              color: activeTab === 'connected' ? '#10b981' : 'rgba(255, 255, 255, 0.8)' 
            }}>
              {t('doctor.connected')} ({patients.length})
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setActiveTab('pending')}
            style={{
              flex: 1,
              paddingVertical: 10,
              borderRadius: 8,
              backgroundColor: activeTab === 'pending' ? '#ffffff' : 'transparent',
              alignItems: 'center',
            }}
          >
            <Text style={{ 
              fontSize: 14, 
              fontWeight: '700', 
              color: activeTab === 'pending' ? '#f59e0b' : 'rgba(255, 255, 255, 0.8)' 
            }}>
              {t('connectDoctor.pending')} ({pendingRequests.length})
            </Text>
          </Pressable>
        </View>
      </View>

      {/* Search Bar */}
      <View style={{ paddingHorizontal: 24, marginBottom: 16 }}>
        <View style={{
          backgroundColor: '#ffffff',
          borderRadius: 16,
          paddingHorizontal: 16,
          paddingVertical: 12,
          flexDirection: 'row',
          alignItems: 'center',
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.1,
          shadowRadius: 8,
          elevation: 3,
        }}>
          <MaterialIcons name="search" size={24} color="#64748b" />
          <TextInput
            style={{ flex: 1, marginLeft: 12, fontSize: 16, color: '#1e293b' }}
            placeholder={t('doctor.searchPatients')}
            placeholderTextColor="#94a3b8"
            value={searchQuery}
            onChangeText={handleSearch}
          />
          {searchQuery.length > 0 && (
            <Pressable onPress={() => handleSearch('')}>
              <MaterialIcons name="close" size={20} color="#64748b" />
            </Pressable>
          )}
        </View>
      </View>

      {/* Main Content */}
      <View style={{ flex: 1, backgroundColor: '#f8fafc', borderTopLeftRadius: 32, borderTopRightRadius: 32, paddingTop: 24 }}>
        {loading ? (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 60 }}>
            <ActivityIndicator size="large" color="#6366f1" />
            <Text style={{ color: '#64748b', marginTop: 16 }}>
              {activeTab === 'connected' ? t('doctor.loadingPatients') : t('connectDoctor.loadingRequests')}
            </Text>
          </View>
        ) : activeTab === 'pending' ? (
          // Pending Requests Tab
          pendingRequests.length === 0 ? (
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
                <MaterialIcons name="schedule" size={64} color="#94a3b8" />
              </View>
              <Text style={{ fontSize: 24, fontWeight: '800', color: '#1e293b', marginBottom: 8, textAlign: 'center' }}>
                {t('connectDoctor.noPendingRequests')}
              </Text>
              <Text style={{ fontSize: 16, color: '#64748b', textAlign: 'center' }}>
                {t('connectDoctor.noPendingRequestsDesc')}
              </Text>
            </View>
          ) : (
            <ScrollView
              contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: Math.max(insets.bottom, 20) + 100 }}
              showsVerticalScrollIndicator={false}
              refreshControl={<RefreshControl refreshing={refreshing} onRefresh={loadPendingRequests} />}
            >
              {pendingRequests.map((request) => {
                const patient = request.patient || {};
                return (
                  <View
                    key={request.id}
                    style={{
                      backgroundColor: '#ffffff',
                      borderRadius: 20,
                      padding: 20,
                      marginBottom: 16,
                      borderWidth: 2,
                      borderColor: '#fef3c7',
                      shadowColor: '#000',
                      shadowOffset: { width: 0, height: 2 },
                      shadowOpacity: 0.08,
                      shadowRadius: 8,
                      elevation: 3,
                    }}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
                      <View style={{
                        width: 64,
                        height: 64,
                        borderRadius: 32,
                        backgroundColor: '#fef3c7',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginRight: 16,
                      }}>
                        {patient.profile_picture ? (
                          <Image source={{ uri: patient.profile_picture }} style={{ width: 64, height: 64, borderRadius: 32 }} />
                        ) : (
                          <MaterialIcons name="person" size={32} color="#f59e0b" />
                        )}
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 18, fontWeight: '700', color: '#1e293b', marginBottom: 4 }}>
                          {patient.first_name} {patient.last_name}
                        </Text>
                        {patient.email && (
                          <Text style={{ fontSize: 14, color: '#64748b', marginBottom: 4 }}>
                            {patient.email}
                          </Text>
                        )}
                        {patient.phone_number && (
                          <Text style={{ fontSize: 14, color: '#64748b' }}>
                            {patient.phone_number}
                          </Text>
                        )}
                      </View>
                    </View>
                    
                    {request.connection_notes && (
                      <View style={{
                        backgroundColor: '#fef3c7',
                        padding: 12,
                        borderRadius: 12,
                        marginBottom: 16,
                      }}>
                        <Text style={{ fontSize: 13, fontWeight: '600', color: '#92400e', marginBottom: 4 }}>
                          {t('connectDoctor.patientMessage')}:
                        </Text>
                        <Text style={{ fontSize: 14, color: '#78350f' }}>
                          {request.connection_notes}
                        </Text>
                      </View>
                    )}

                    <View style={{ flexDirection: 'row', gap: 10 }}>
                      <Pressable
                        onPress={() => handleAcceptRequest(request.id)}
                        style={{
                          flex: 1,
                          backgroundColor: '#10b981',
                          paddingVertical: 14,
                          borderRadius: 12,
                          alignItems: 'center',
                          flexDirection: 'row',
                          justifyContent: 'center',
                        }}
                      >
                        <MaterialIcons name="check" size={20} color="#ffffff" style={{ marginRight: 8 }} />
                        <Text style={{ fontSize: 15, fontWeight: '700', color: '#ffffff' }}>
                          {t('connectDoctor.accept')}
                        </Text>
                      </Pressable>
                      <Pressable
                        onPress={() => handleDeclineRequest(request.id)}
                        style={{
                          flex: 1,
                          backgroundColor: '#f1f5f9',
                          paddingVertical: 14,
                          borderRadius: 12,
                          alignItems: 'center',
                          flexDirection: 'row',
                          justifyContent: 'center',
                          borderWidth: 2,
                          borderColor: '#e2e8f0',
                        }}
                      >
                        <MaterialIcons name="close" size={20} color="#64748b" style={{ marginRight: 8 }} />
                        <Text style={{ fontSize: 15, fontWeight: '700', color: '#64748b' }}>
                          {t('connectDoctor.decline')}
                        </Text>
                      </Pressable>
                    </View>
                  </View>
                );
              })}
            </ScrollView>
          )
        ) : patients.length === 0 ? (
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
              <MaterialIcons name="people" size={64} color="#94a3b8" />
            </View>
            <Text style={{ fontSize: 24, fontWeight: '800', color: '#1e293b', marginBottom: 8, textAlign: 'center' }}>
              {t('doctor.noPatientsYet')}
            </Text>
            <Text style={{ fontSize: 16, color: '#64748b', marginBottom: 24, textAlign: 'center' }}>
              {searchQuery ? t('doctor.noPatientsFound') : t('doctor.startConnecting')}
            </Text>
            {!searchQuery && (
              <Pressable
                onPress={() => router.push('/(tabs)/doctor-search-patients')}
                style={{
                  backgroundColor: '#10b981',
                  paddingHorizontal: 32,
                  paddingVertical: 16,
                  borderRadius: 16,
                  shadowColor: '#10b981',
                  shadowOffset: { width: 0, height: 4 },
                  shadowOpacity: 0.3,
                  shadowRadius: 12,
                  elevation: 5,
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <MaterialIcons name="person-add" size={24} color="#ffffff" />
                  <Text style={{ fontSize: 16, fontWeight: '700', color: '#ffffff', marginLeft: 8 }}>
                    {t('doctor.connectWithPatient')}
                  </Text>
                </View>
              </Pressable>
            )}
          </View>
        ) : (
          <ScrollView
            contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: Math.max(insets.bottom, 20) + 100 }}
            showsVerticalScrollIndicator={false}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          >
            {patients.map((relationship) => {
              const patient = relationship.patient || relationship;
              return (
                <View
                  key={relationship.id}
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
                  <Pressable
                    onPress={() => router.push(`/(tabs)/doctor-patient-detail?id=${patient.id}`)}
                    style={{ marginBottom: 12 }}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <View style={{
                        width: 64,
                        height: 64,
                        borderRadius: 32,
                        backgroundColor: '#d1fae5',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginRight: 16,
                      }}>
                        {patient.profile_picture ? (
                          <Image source={{ uri: patient.profile_picture }} style={{ width: 64, height: 64, borderRadius: 32 }} />
                        ) : (
                          <MaterialIcons name="person" size={32} color="#10b981" />
                        )}
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 18, fontWeight: '700', color: '#1e293b', marginBottom: 4 }}>
                          {patient.first_name} {patient.last_name}
                        </Text>
                        {patient.email && (
                          <Text style={{ fontSize: 14, color: '#64748b', marginBottom: 4 }}>
                            {patient.email}
                          </Text>
                        )}
                        {patient.phone_number && (
                          <Text style={{ fontSize: 14, color: '#64748b', marginBottom: 4 }}>
                            {patient.phone_number}
                          </Text>
                        )}
                        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 }}>
                          <View style={{
                            paddingHorizontal: 10,
                            paddingVertical: 4,
                            borderRadius: 12,
                            backgroundColor: relationship.permissions === 'full_access' ? '#d1fae5' : '#fef3c7',
                          }}>
                            <Text style={{
                              fontSize: 11,
                              fontWeight: '600',
                              color: relationship.permissions === 'full_access' ? '#10b981' : '#f59e0b',
                              textTransform: 'capitalize',
                            }}>
                              {relationship.permissions === 'full_access' 
                                ? t('doctor.fullAccess')
                                : relationship.permissions === 'limited_access'
                                ? t('doctor.limitedAccess')
                                : t('doctor.emergencyOnly')}
                            </Text>
                          </View>
                          {relationship.connected_at && (
                            <Text style={{ fontSize: 12, color: '#94a3b8', marginLeft: 8 }}>
                              {t('doctor.connected')} {formatDate(relationship.connected_at)}
                            </Text>
                          )}
                        </View>
                      </View>
                      <MaterialIcons name="chevron-right" size={24} color="#cbd5e1" />
                    </View>
                  </Pressable>
                  
                  {/* Quick Actions */}
                  <View style={{ flexDirection: 'row', gap: 10, marginTop: 8 }}>
                    <Pressable
                      onPress={() => router.push(`/(tabs)/doctor-patient-detail?id=${patient.id}`)}
                      style={{
                        flex: 1,
                        backgroundColor: '#f1f5f9',
                        paddingVertical: 10,
                        borderRadius: 12,
                        alignItems: 'center',
                        flexDirection: 'row',
                        justifyContent: 'center',
                        borderWidth: 1,
                        borderColor: '#e2e8f0',
                      }}
                    >
                      <MaterialIcons name="visibility" size={18} color="#6366f1" style={{ marginRight: 6 }} />
                      <Text style={{ fontSize: 13, fontWeight: '600', color: '#6366f1' }}>
                        {t('doctor.viewDetails')}
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => router.push(`/(tabs)/doctor-create-prescription?patientId=${patient.id}`)}
                      style={{
                        flex: 1,
                        backgroundColor: '#6366f1',
                        paddingVertical: 10,
                        borderRadius: 12,
                        alignItems: 'center',
                        flexDirection: 'row',
                        justifyContent: 'center',
                      }}
                    >
                      <MaterialIcons name="description" size={18} color="#ffffff" style={{ marginRight: 6 }} />
                      <Text style={{ fontSize: 13, fontWeight: '600', color: '#ffffff' }}>
                        {t('doctor.prescription')}
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => router.push(`/(tabs)/doctor-messages?patientId=${patient.id}`)}
                      style={{
                        flex: 1,
                        backgroundColor: '#10b981',
                        paddingVertical: 10,
                        borderRadius: 12,
                        alignItems: 'center',
                        flexDirection: 'row',
                        justifyContent: 'center',
                      }}
                    >
                      <MaterialIcons name="message" size={18} color="#ffffff" style={{ marginRight: 6 }} />
                      <Text style={{ fontSize: 13, fontWeight: '600', color: '#ffffff' }}>
                        {t('doctor.chat')}
                      </Text>
                    </Pressable>
                  </View>
                  
                  {/* Cancel Connection Button */}
                  <Pressable
                    onPress={() => handleCancelConnection(relationship.id, `${patient.first_name} ${patient.last_name}`)}
                    style={{
                      marginTop: 10,
                      backgroundColor: '#fef2f2',
                      paddingVertical: 10,
                      borderRadius: 12,
                      alignItems: 'center',
                      flexDirection: 'row',
                      justifyContent: 'center',
                      borderWidth: 1,
                      borderColor: '#fecaca',
                    }}
                  >
                    <MaterialIcons name="link-off" size={18} color="#ef4444" style={{ marginRight: 6 }} />
                    <Text style={{ fontSize: 13, fontWeight: '600', color: '#ef4444' }}>
                      {t('connectDoctor.cancelConnection')}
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
        currentScreen="/(tabs)/doctor-patients"
      />
    </SafeAreaView>
  );
}
