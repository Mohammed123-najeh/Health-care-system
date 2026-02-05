import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  TextInput,
  Alert,
  ActivityIndicator,
  Modal,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import prescriptionService from '../services/prescriptionService';
import doctorConnectionService from '../services/doctorConnectionService';
import Sidebar from '../components/Sidebar';

export default function DoctorCreatePrescription() {
  const { t } = useTranslation();
  const { patientId } = useLocalSearchParams();
  const insets = useSafeAreaInsets();
  const [patient, setPatient] = useState(null);
  const [medications, setMedications] = useState([{ name: '', dosage: '', unit: 'mg', frequency: '', duration: '', quantity: '', instructions: '' }]);
  const [instructions, setInstructions] = useState('');
  const [notes, setNotes] = useState('');
  const [validUntil, setValidUntil] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [sidebarVisible, setSidebarVisible] = useState(false);

  useEffect(() => {
    if (patientId) {
      loadPatient();
    }
  }, [patientId]);

  const loadPatient = async () => {
    try {
      setLoading(true);
      const response = await doctorConnectionService.getConnectedPatients();
      if (response.status === 'success') {
        const patients = response.data?.patients || [];
        const foundPatient = patients.find(p => (p.patient || p).id == patientId);
        if (foundPatient) {
          setPatient(foundPatient.patient || foundPatient);
        }
      }
    } catch (error) {
      console.error('Failed to load patient:', error);
      Alert.alert(t('doctor.error'), t('doctor.failedToLoad'));
    } finally {
      setLoading(false);
    }
  };

  const addMedication = () => {
    setMedications([...medications, { name: '', dosage: '', unit: 'mg', frequency: '', duration: '', quantity: '', instructions: '' }]);
  };

  const removeMedication = (index) => {
    if (medications.length > 1) {
      setMedications(medications.filter((_, i) => i !== index));
    }
  };

  const updateMedication = (index, field, value) => {
    const updated = [...medications];
    updated[index][field] = value;
    setMedications(updated);
  };

  const handleSave = async () => {
    // Validate
    for (let i = 0; i < medications.length; i++) {
      const med = medications[i];
      if (!med.name || !med.dosage || !med.frequency || !med.duration) {
        Alert.alert(t('doctor.error'), `Please fill all required fields for medication ${i + 1}`);
        return;
      }
    }

    try {
      setSaving(true);
      const response = await prescriptionService.createPrescription({
        patient_id: patientId,
        medications: medications.map(med => ({
          name: med.name,
          dosage: med.dosage,
          unit: med.unit,
          frequency: med.frequency,
          duration: med.duration,
          quantity: med.quantity || null,
          instructions: med.instructions || null,
        })),
        instructions: instructions || null,
        notes: notes || null,
        valid_until: validUntil || null,
      });

      if (response.status === 'success') {
        Alert.alert(t('doctor.success'), t('doctor.prescriptionCreated'), [
          { text: t('common.ok'), onPress: () => router.back() }
        ]);
      }
    } catch (error) {
      console.error('Failed to create prescription:', error);
      Alert.alert(t('doctor.error'), error.message || t('doctor.failedToCreatePrescription'));
    } finally {
      setSaving(false);
    }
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

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#f8fafc' }} edges={['left', 'right', 'bottom']}>
      <StatusBar style="light" />
      <View style={{ position: 'absolute', inset: 0 }}>
        <LinearGradient colors={['#6366f1', '#8b5cf6']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1 }} />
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
          {t('doctor.createPrescription')}
        </Text>
        {patient && (
          <Text style={{ fontSize: 16, color: 'rgba(255, 255, 255, 0.9)' }}>
            {t('doctor.forPatient')}: {patient.first_name} {patient.last_name}
          </Text>
        )}
      </View>

      {/* Main Content */}
      <View style={{ flex: 1, backgroundColor: '#f8fafc', borderTopLeftRadius: 32, borderTopRightRadius: 32, paddingTop: 24 }}>
        <ScrollView
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: Math.max(insets.bottom, 20) + 100 }}
          showsVerticalScrollIndicator={false}
        >
          {/* Medications */}
          <View style={{ marginBottom: 24 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <Text style={{ fontSize: 20, fontWeight: '800', color: '#1e293b' }}>
                {t('doctor.medications')}
              </Text>
              <Pressable
                onPress={addMedication}
                style={{
                  backgroundColor: '#6366f1',
                  paddingHorizontal: 16,
                  paddingVertical: 8,
                  borderRadius: 12,
                  flexDirection: 'row',
                  alignItems: 'center',
                }}
              >
                <MaterialIcons name="add" size={20} color="#ffffff" style={{ marginRight: 6 }} />
                <Text style={{ fontSize: 14, fontWeight: '600', color: '#ffffff' }}>
                  {t('doctor.addMedication')}
                </Text>
              </Pressable>
            </View>

            {medications.map((med, index) => (
              <View
                key={index}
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
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                  <Text style={{ fontSize: 18, fontWeight: '700', color: '#1e293b' }}>
                    {t('doctor.medication')} {index + 1}
                  </Text>
                  {medications.length > 1 && (
                    <Pressable
                      onPress={() => removeMedication(index)}
                      style={{
                        backgroundColor: '#fee2e2',
                        padding: 8,
                        borderRadius: 8,
                      }}
                    >
                      <MaterialIcons name="delete" size={20} color="#ef4444" />
                    </Pressable>
                  )}
                </View>

                <View style={{ gap: 12 }}>
                  <View>
                    <Text style={{ fontSize: 14, fontWeight: '600', color: '#1e293b', marginBottom: 6 }}>
                      {t('doctor.medicationName')} *
                    </Text>
                    <TextInput
                      style={{
                        backgroundColor: '#f8fafc',
                        borderRadius: 12,
                        padding: 14,
                        fontSize: 15,
                        borderWidth: 1,
                        borderColor: '#e2e8f0',
                      }}
                      placeholder={t('doctor.enterMedicationName')}
                      value={med.name}
                      onChangeText={(value) => updateMedication(index, 'name', value)}
                    />
                  </View>

                  <View style={{ flexDirection: 'row', gap: 10 }}>
                    <View style={{ flex: 2 }}>
                      <Text style={{ fontSize: 14, fontWeight: '600', color: '#1e293b', marginBottom: 6 }}>
                        {t('doctor.dosage')} *
                      </Text>
                      <TextInput
                        style={{
                          backgroundColor: '#f8fafc',
                          borderRadius: 12,
                          padding: 14,
                          fontSize: 15,
                          borderWidth: 1,
                          borderColor: '#e2e8f0',
                        }}
                        placeholder="e.g., 500"
                        value={med.dosage}
                        onChangeText={(value) => updateMedication(index, 'dosage', value)}
                        keyboardType="numeric"
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 14, fontWeight: '600', color: '#1e293b', marginBottom: 6 }}>
                        {t('doctor.unit')}
                      </Text>
                      <TextInput
                        style={{
                          backgroundColor: '#f8fafc',
                          borderRadius: 12,
                          padding: 14,
                          fontSize: 15,
                          borderWidth: 1,
                          borderColor: '#e2e8f0',
                        }}
                        placeholder="mg"
                        value={med.unit}
                        onChangeText={(value) => updateMedication(index, 'unit', value)}
                      />
                    </View>
                  </View>

                  <View>
                    <Text style={{ fontSize: 14, fontWeight: '600', color: '#1e293b', marginBottom: 6 }}>
                      {t('doctor.frequency')} *
                    </Text>
                    <TextInput
                      style={{
                        backgroundColor: '#f8fafc',
                        borderRadius: 12,
                        padding: 14,
                        fontSize: 15,
                        borderWidth: 1,
                        borderColor: '#e2e8f0',
                      }}
                      placeholder="e.g., Twice daily, Every 8 hours"
                      value={med.frequency}
                      onChangeText={(value) => updateMedication(index, 'frequency', value)}
                    />
                  </View>

                  <View>
                    <Text style={{ fontSize: 14, fontWeight: '600', color: '#1e293b', marginBottom: 6 }}>
                      {t('doctor.duration')} *
                    </Text>
                    <TextInput
                      style={{
                        backgroundColor: '#f8fafc',
                        borderRadius: 12,
                        padding: 14,
                        fontSize: 15,
                        borderWidth: 1,
                        borderColor: '#e2e8f0',
                      }}
                      placeholder="e.g., 7 days, 2 weeks"
                      value={med.duration}
                      onChangeText={(value) => updateMedication(index, 'duration', value)}
                    />
                  </View>

                  <View>
                    <Text style={{ fontSize: 14, fontWeight: '600', color: '#1e293b', marginBottom: 6 }}>
                      {t('doctor.quantity')} ({t('doctor.optional')})
                    </Text>
                    <TextInput
                      style={{
                        backgroundColor: '#f8fafc',
                        borderRadius: 12,
                        padding: 14,
                        fontSize: 15,
                        borderWidth: 1,
                        borderColor: '#e2e8f0',
                      }}
                      placeholder="e.g., 30 tablets"
                      value={med.quantity}
                      onChangeText={(value) => updateMedication(index, 'quantity', value)}
                    />
                  </View>

                  <View>
                    <Text style={{ fontSize: 14, fontWeight: '600', color: '#1e293b', marginBottom: 6 }}>
                      {t('doctor.instructions')} ({t('doctor.optional')})
                    </Text>
                    <TextInput
                      style={{
                        backgroundColor: '#f8fafc',
                        borderRadius: 12,
                        padding: 14,
                        fontSize: 15,
                        borderWidth: 1,
                        borderColor: '#e2e8f0',
                        minHeight: 80,
                        textAlignVertical: 'top',
                      }}
                      placeholder={t('doctor.medicationInstructions')}
                      value={med.instructions}
                      onChangeText={(value) => updateMedication(index, 'instructions', value)}
                      multiline
                    />
                  </View>
                </View>
              </View>
            ))}
          </View>

          {/* General Instructions */}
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
            <Text style={{ fontSize: 18, fontWeight: '700', color: '#1e293b', marginBottom: 12 }}>
              {t('doctor.generalInstructions')}
            </Text>
            <TextInput
              style={{
                backgroundColor: '#f8fafc',
                borderRadius: 12,
                padding: 14,
                fontSize: 15,
                borderWidth: 1,
                borderColor: '#e2e8f0',
                minHeight: 100,
                textAlignVertical: 'top',
              }}
              placeholder={t('doctor.enterGeneralInstructions')}
              value={instructions}
              onChangeText={setInstructions}
              multiline
            />
          </View>

          {/* Notes */}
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
            <Text style={{ fontSize: 18, fontWeight: '700', color: '#1e293b', marginBottom: 12 }}>
              {t('doctor.notes')} ({t('doctor.optional')})
            </Text>
            <TextInput
              style={{
                backgroundColor: '#f8fafc',
                borderRadius: 12,
                padding: 14,
                fontSize: 15,
                borderWidth: 1,
                borderColor: '#e2e8f0',
                minHeight: 80,
                textAlignVertical: 'top',
              }}
              placeholder={t('doctor.enterNotes')}
              value={notes}
              onChangeText={setNotes}
              multiline
            />
          </View>

          {/* Valid Until */}
          <View style={{
            backgroundColor: '#ffffff',
            borderRadius: 20,
            padding: 20,
            marginBottom: 24,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.08,
            shadowRadius: 8,
            elevation: 3,
          }}>
            <Text style={{ fontSize: 18, fontWeight: '700', color: '#1e293b', marginBottom: 12 }}>
              {t('doctor.validUntil')} ({t('doctor.optional')})
            </Text>
            <TextInput
              style={{
                backgroundColor: '#f8fafc',
                borderRadius: 12,
                padding: 14,
                fontSize: 15,
                borderWidth: 1,
                borderColor: '#e2e8f0',
              }}
              placeholder="YYYY-MM-DD"
              value={validUntil}
              onChangeText={setValidUntil}
            />
          </View>

          {/* Save Button */}
          <Pressable
            onPress={handleSave}
            disabled={saving}
            style={{
              backgroundColor: saving ? '#94a3b8' : '#6366f1',
              paddingVertical: 16,
              borderRadius: 16,
              alignItems: 'center',
              justifyContent: 'center',
              flexDirection: 'row',
              marginBottom: 24,
            }}
          >
            {saving ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <>
                <MaterialIcons name="save" size={20} color="#ffffff" style={{ marginRight: 8 }} />
                <Text style={{ fontSize: 16, fontWeight: '700', color: '#ffffff' }}>
                  {t('doctor.createPrescription')}
                </Text>
              </>
            )}
          </Pressable>
        </ScrollView>
      </View>

      <Sidebar
        visible={sidebarVisible}
        onClose={() => setSidebarVisible(false)}
        currentScreen="/(tabs)/doctor-create-prescription"
      />
    </SafeAreaView>
  );
}
