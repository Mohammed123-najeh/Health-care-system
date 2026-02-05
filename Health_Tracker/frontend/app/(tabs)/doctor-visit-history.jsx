import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  SafeAreaView,
  ScrollView,
  Pressable,
  ActivityIndicator,
  Alert,
  RefreshControl,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import doctorVisitService from '../services/doctorVisitService';
import Sidebar from '../components/Sidebar';

const shadowStyle = (color = '#000', elevation = 8, opacity = 0.12, radius = 16, offsetY = 8) => ({
  shadowColor: color,
  shadowOffset: { width: 0, height: offsetY },
  shadowOpacity: opacity,
  shadowRadius: radius,
  elevation,
});

export default function DoctorVisitHistory() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [visits, setVisits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchVisits();
  }, []);

  const fetchVisits = async () => {
    try {
      setLoading(true);
      const response = await doctorVisitService.getAllVisits();
      if (response.status === 'success') {
        setVisits(response.data || []);
      }
    } catch (error) {
      console.error('Failed to fetch visits:', error);
      Alert.alert(t('common.error'), 'Failed to load visit history');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchVisits();
  };

  const getStatusColor = (status) => {
    const colors = {
      'recording': '#64748b',
      'transcribing': '#3b82f6',
      'transcribed': '#8b5cf6',
      'analyzing': '#f59e0b',
      'completed': '#10b981',
      'saved': '#6366f1',
    };
    return colors[status] || '#64748b';
  };

  const getStatusIcon = (status) => {
    const icons = {
      'recording': 'fiber-manual-record',
      'transcribing': 'settings-voice',
      'transcribed': 'notes',
      'analyzing': 'psychology',
      'completed': 'check-circle',
      'saved': 'bookmark',
    };
    return icons[status] || 'help';
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric' 
    });
  };

  const deleteVisit = async (visitId) => {
    Alert.alert(
      t('common.delete') || 'Delete Visit',
      'Are you sure you want to delete this visit? This action cannot be undone.',
      [
        { text: t('common.cancel') || 'Cancel', style: 'cancel' },
        {
          text: t('common.delete') || 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const response = await doctorVisitService.deleteVisit(visitId);
              if (response.status === 'success') {
                // Remove from list immediately for better UX
                setVisits(prevVisits => prevVisits.filter(v => v.id !== visitId));
                // Optionally show success message
                // Alert.alert(t('common.success') || 'Success', 'Visit deleted successfully');
              } else {
                throw new Error(response.message || 'Failed to delete visit');
              }
            } catch (error) {
              console.error('Delete visit error:', error);
              const errorMessage = error?.message || error?.toString() || 'Failed to delete visit';
              Alert.alert(
                t('common.error') || 'Error',
                errorMessage.includes('not found') 
                  ? 'Visit not found. It may have already been deleted.'
                  : errorMessage
              );
            }
          }
        }
      ]
    );
  };

  const toggleSidebar = () => {
    setSidebarVisible(!sidebarVisible);
  };

  if (loading && !refreshing) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: '#ffffff' }}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator size="large" color="#3b82f6" />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#f8fafc' }}>
      {/* Header */}
      <View style={{ 
        paddingHorizontal: 24, 
        paddingTop: Math.max(insets.top, 12), 
        paddingBottom: 20,
        backgroundColor: '#ffffff',
        borderBottomWidth: 1,
        borderBottomColor: '#e5e7eb',
      }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Pressable
            onPress={toggleSidebar}
            style={{
              width: 44,
              height: 44,
              borderRadius: 12,
              backgroundColor: '#f1f5f9',
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: 12,
            }}
          >
            <MaterialIcons name="menu" size={24} color="#374151" />
          </Pressable>

          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 24, fontWeight: '800', color: '#1e293b' }}>
              Visit History
            </Text>
            <Text style={{ fontSize: 13, color: '#64748b', marginTop: 2 }}>
              {visits.length} {visits.length === 1 ? 'visit' : 'visits'}
            </Text>
          </View>

          <Pressable
            onPress={() => router.back()}
            style={{
              width: 44,
              height: 44,
              borderRadius: 12,
              backgroundColor: '#f1f5f9',
              alignItems: 'center',
              justifyContent: 'center',
              marginLeft: 12,
            }}
          >
            <MaterialIcons name="arrow-back" size={24} color="#374151" />
          </Pressable>
        </View>
      </View>

      {visits.length === 0 ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40 }}>
          <MaterialIcons name="history" size={64} color="#cbd5e1" />
          <Text style={{ fontSize: 18, fontWeight: '700', color: '#64748b', marginTop: 16 }}>
            No Visits Yet
          </Text>
          <Text style={{ fontSize: 14, color: '#94a3b8', marginTop: 8, textAlign: 'center' }}>
            Your recorded doctor visits will appear here
          </Text>
        </View>
      ) : (
        <ScrollView 
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 24 }}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
        >
          {visits.map((visit) => {
            const statusColor = getStatusColor(visit.status);
            const statusIcon = getStatusIcon(visit.status);

            return (
              <Pressable
                key={visit.id}
                onPress={() => {
                  router.push({
                    pathname: '/(tabs)/doctor-visit',
                    params: { visitId: visit.id.toString() }
                  });
                }}
                style={{
                  backgroundColor: '#ffffff',
                  borderRadius: 20,
                  padding: 20,
                  marginBottom: 16,
                  borderLeftWidth: 5,
                  borderLeftColor: statusColor,
                  ...shadowStyle('#000', 4, 0.08, 12, 2),
                }}
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                  <View style={{ flex: 1 }}>
                    {visit.doctor_name && (
                      <Text style={{ fontSize: 18, fontWeight: '700', color: '#1e293b', marginBottom: 4 }}>
                        {visit.doctor_name}
                      </Text>
                    )}
                    {visit.clinic_name && (
                      <Text style={{ fontSize: 14, color: '#64748b', marginBottom: 8 }}>
                        {visit.clinic_name}
                      </Text>
                    )}
                    <Text style={{ fontSize: 13, color: '#94a3b8', marginTop: 4 }}>
                      {formatDate(visit.visit_date || visit.created_at)}
                    </Text>
                  </View>

                  <Pressable
                    onPress={(e) => {
                      e.stopPropagation();
                      deleteVisit(visit.id);
                    }}
                    style={{
                      padding: 8,
                      borderRadius: 8,
                    }}
                  >
                    <MaterialIcons name="delete-outline" size={22} color="#ef4444" />
                  </Pressable>
                </View>

                {/* Status Badge */}
                <View style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  alignSelf: 'flex-start',
                  paddingHorizontal: 12,
                  paddingVertical: 6,
                  borderRadius: 12,
                  backgroundColor: `${statusColor}15`,
                  marginTop: 8,
                }}>
                  <MaterialIcons name={statusIcon} size={16} color={statusColor} />
                  <Text style={{
                    fontSize: 12,
                    fontWeight: '600',
                    color: statusColor,
                    marginLeft: 6,
                    textTransform: 'capitalize',
                  }}>
                    {visit.status}
                  </Text>
                </View>

                {/* Summary Preview */}
                {visit.summary && (
                  <View style={{
                    marginTop: 12,
                    padding: 12,
                    backgroundColor: '#f8fafc',
                    borderRadius: 12,
                  }}>
                    <Text style={{ fontSize: 13, color: '#475569', lineHeight: 18 }} numberOfLines={2}>
                      {visit.summary}
                    </Text>
                  </View>
                )}
              </Pressable>
            );
          })}
        </ScrollView>
      )}

      <Sidebar 
        visible={sidebarVisible} 
        onClose={() => setSidebarVisible(false)} 
        currentScreen="/(tabs)/doctor-visit-history" 
      />
    </SafeAreaView>
  );
}
