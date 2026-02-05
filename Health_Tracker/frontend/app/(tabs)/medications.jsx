import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  SafeAreaView,
  ScrollView,
  Pressable,
  RefreshControl,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import medicationService from '../services/medicationService';
import Sidebar from '../components/Sidebar';
import MedicationCard from '../components/MedicationCard';

export default function Medications() {
  const { t } = useTranslation();
  const [medications, setMedications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [sidebarVisible, setSidebarVisible] = useState(false);

  useEffect(() => {
    loadMedications();
  }, []);

  const loadMedications = async () => {
    try {
      setLoading(true);
      const response = await medicationService.getMedications({ active: true });
      if (response.status === 'success') {
        setMedications(response.data || []);
      }
    } catch (error) {
      console.error('Failed to load medications:', error);
      Alert.alert(t('common.error'), t('medications.failedToLoad'));
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadMedications();
    setRefreshing(false);
  };

  const toggleSidebar = () => {
    setSidebarVisible(!sidebarVisible);
  };


  const renderEmptyState = () => (
    <View style={{ alignItems: 'center', paddingVertical: 60, paddingHorizontal: 20 }}>
      <View
        style={{
          width: 120,
          height: 120,
          borderRadius: 60,
          backgroundColor: '#ede9fe',
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 24,
        }}
      >
        <MaterialIcons name="medication" size={64} color="#7c3aed" />
      </View>
      <Text style={{ fontSize: 24, fontWeight: '800', color: '#1e293b', marginBottom: 8, textAlign: 'center' }}>
        {t('medications.noMedicationsYet')}
      </Text>
      <Text style={{ fontSize: 16, color: '#64748b', marginBottom: 24, textAlign: 'center' }}>
        {t('medications.startTracking')}
      </Text>
      <Pressable
        onPress={() => router.push('/(tabs)/add-medication')}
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
          <MaterialIcons name="add-circle" size={24} color="#ffffff" />
          <Text style={{ fontSize: 16, fontWeight: '700', color: '#ffffff', marginLeft: 8 }}>
            {t('medications.addFirstMedication')}
          </Text>
        </View>
      </Pressable>
    </View>
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#f8fafc' }}>
      {/* Header */}
      <View style={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: 16, backgroundColor: '#ffffff', borderBottomWidth: 1, borderBottomColor: '#e5e7eb' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Pressable
            onPress={toggleSidebar}
            style={{
              width: 44,
              height: 44,
              borderRadius: 22,
              backgroundColor: '#f1f5f9',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <MaterialIcons name="menu" size={24} color="#374151" />
          </Pressable>

          <View style={{ flex: 1, marginHorizontal: 16 }}>
            <Text style={{ fontSize: 24, fontWeight: '800', color: '#1e293b' }}>
              {t('medications.title')}
            </Text>
            {medications.length > 0 && (
              <Text style={{ fontSize: 14, color: '#64748b', marginTop: 2 }}>
                {t('medications.activeMedications', { count: medications.length })}
              </Text>
            )}
          </View>


        </View>
      </View>

      {/* Content */}
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 20 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Action Buttons Section */}
        <View style={{ marginBottom: 24 }}>
          <Pressable
            onPress={() => router.push('/(tabs)/upload-prescription')}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              paddingVertical: 18,
              paddingHorizontal: 24,
              borderRadius: 16,
              backgroundColor: '#10b981',
              marginBottom: 12,
              shadowColor: '#10b981',
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.3,
              shadowRadius: 8,
              elevation: 5,
            }}
          >
            <MaterialIcons name="camera-alt" size={24} color="#ffffff" />
            <Text style={{ color: '#ffffff', fontSize: 17, fontWeight: '700', marginLeft: 12 }}>
              {t('medications.medicationRecognition')}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => router.push('/(tabs)/add-medication')}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              paddingVertical: 18,
              paddingHorizontal: 24,
              borderRadius: 16,
              backgroundColor: '#667eea',
              borderWidth: 2,
              borderColor: '#667eea',
              shadowColor: '#667eea',
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.3,
              shadowRadius: 8,
              elevation: 5,
            }}
          >
            <MaterialIcons name="schedule" size={24} color="#ffffff" />
            <Text style={{ color: '#ffffff', fontSize: 17, fontWeight: '700', marginLeft: 12 }}>
              {t('medications.addMedicationScheduler')}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => router.push('/(tabs)/pharmacies')}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              paddingVertical: 18,
              paddingHorizontal: 24,
              borderRadius: 16,
              backgroundColor: '#10b981',
              marginTop: 12,
              shadowColor: '#10b981',
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.3,
              shadowRadius: 8,
              elevation: 5,
            }}
          >
            <MaterialIcons name="local-pharmacy" size={24} color="#ffffff" />
            <Text style={{ color: '#ffffff', fontSize: 17, fontWeight: '700', marginLeft: 12 }}>
              {t('medications.locateNearbyPharmacies')}
            </Text>
          </Pressable>
        </View>

        {/* Medications List */}
        {loading ? (
          <View style={{ alignItems: 'center', paddingVertical: 60 }}>
            <ActivityIndicator size="large" color="#667eea" />
            <Text style={{ fontSize: 14, color: '#64748b', marginTop: 12 }}>{t('medications.loadingMedications')}</Text>
          </View>
        ) : medications.length === 0 ? (
          renderEmptyState()
        ) : (
          <>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
              <MaterialIcons name="medication" size={24} color="#667eea" />
              <Text style={{ fontSize: 18, fontWeight: '700', color: '#1e293b', marginLeft: 8 }}>
                {t('medications.yourMedications')} ({medications.length})
              </Text>
            </View>
            {medications.map((medication, index) => (
              <MedicationCard key={medication.id} medication={medication} index={index} />
            ))}
          </>
        )}
      </ScrollView>

      {/* Sidebar */}
      <Sidebar visible={sidebarVisible} onClose={() => setSidebarVisible(false)} currentScreen="/(tabs)/medications" />
    </SafeAreaView>
  );
}

