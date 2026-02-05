import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  TextInput,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import prescriptionService from '../services/prescriptionService';
import Sidebar from '../components/Sidebar';

export default function DoctorPrescriptionDetail() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams();
  const insets = useSafeAreaInsets();
  const [prescription, setPrescription] = useState(null);
  const [medications, setMedications] = useState([]);
  const [instructions, setInstructions] = useState('');
  const [notes, setNotes] = useState('');
  const [validUntil, setValidUntil] = useState('');
  const [status, setStatus] = useState('active');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [sidebarVisible, setSidebarVisible] = useState(false);

  useEffect(() => {
    if (id) {
      loadPrescription();
    }
  }, [id]);

  const loadPrescription = async () => {
    try {
      setLoading(true);
      const response = await prescriptionService.getPrescription(id);
      if (response.status === 'success') {
        const data = response.data?.prescription || response.data;
        setPrescription(data);
        setMedications(data.medications || []);
        setInstructions(data.instructions || '');
        setNotes(data.notes || '');
        setValidUntil(data.valid_until || '');
        setStatus(data.status || 'active');
      }
    } catch (error) {
      console.error('Failed to load prescription:', error);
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
    updated[index] = { ...updated[index], [field]: value };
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
      const response = await prescriptionService.updatePrescription(id, {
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
        status: status,
      });

      if (response.status === 'success') {
        Alert.alert(t('doctor.success'), t('doctor.prescriptionUpdated'), [
          { text: t('common.ok'), onPress: () => {
            setIsEditing(false);
            loadPrescription();
          }}
        ]);
      }
    } catch (error) {
      console.error('Failed to update prescription:', error);
      Alert.alert(t('doctor.error'), error.message || t('doctor.failedToUpdatePrescription'));
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = async () => {
    Alert.alert(
      t('doctor.cancelPrescription'),
      t('doctor.cancelPrescriptionConfirm'),
      [
        { text: t('common.no'), style: 'cancel' },
        {
          text: t('common.yes'),
          style: 'destructive',
          onPress: async () => {
            try {
              setSaving(true);
              const response = await prescriptionService.cancelPrescription(id);
              if (response.status === 'success') {
                Alert.alert(t('doctor.success'), t('doctor.prescriptionCancelled'), [
                  { text: t('common.ok'), onPress: () => router.back() }
                ]);
              }
            } catch (error) {
              Alert.alert(t('doctor.error'), error.message || t('doctor.failedToCancelPrescription'));
            } finally {
              setSaving(false);
            }
          },
        },
      ]
    );
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const getStatusColor = (s) => {
    const colors = {
      active: '#10b981',
      completed: '#6366f1',
      cancelled: '#ef4444',
    };
    return colors[s] || '#64748b';
  };

  if (loading) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: '#f8fafc' }}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator size="large" color="#6366f1" />
          <Text style={{ marginTop: 16, color: '#64748b' }}>{t('doctor.loadingPrescriptions')}</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!prescription) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: '#f8fafc' }}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 40 }}>
          <MaterialIcons name="error-outline" size={64} color="#ef4444" />
          <Text style={{ fontSize: 20, fontWeight: '700', color: '#1e293b', marginTop: 16, textAlign: 'center' }}>
            {t('doctor.prescriptionNotFound')}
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
            <Text style={{ color: '#ffffff', fontWeight: '600' }}>{t('doctor.goBack')}</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#f8fafc' }} edges={['left', 'right', 'bottom']}>
      <StatusBar style="light" />
      <View style={{ position: 'absolute', inset: 0 }}>
        <LinearGradient colors={['#ec4899', '#db2777']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1 }} />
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
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {!isEditing && status === 'active' && (
              <Pressable
                onPress={() => setIsEditing(true)}
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 22,
                  backgroundColor: 'rgba(255, 255, 255, 0.2)',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <MaterialIcons name="edit" size={24} color="#ffffff" />
              </Pressable>
            )}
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
        </View>

        <Text style={{ fontSize: 28, fontWeight: '800', color: '#ffffff', marginBottom: 8 }}>
          {isEditing ? t('doctor.editPrescription') : t('doctor.prescriptionDetails')}
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Text style={{ fontSize: 16, color: 'rgba(255, 255, 255, 0.9)' }}>
            {prescription.patient?.first_name} {prescription.patient?.last_name}
          </Text>
          <View style={{
            paddingHorizontal: 10,
            paddingVertical: 4,
            borderRadius: 8,
            backgroundColor: `${getStatusColor(status)}40`,
          }}>
            <Text style={{ fontSize: 12, fontWeight: '700', color: '#ffffff', textTransform: 'capitalize' }}>
              {status}
            </Text>
          </View>
        </View>
      </View>

      {/* Main Content */}
      <View style={{ flex: 1, backgroundColor: '#f8fafc', borderTopLeftRadius: 32, borderTopRightRadius: 32, paddingTop: 24 }}>
        <ScrollView
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: Math.max(insets.bottom, 20) + 100 }}
          showsVerticalScrollIndicator={false}
        >
          {/* Prescription Info */}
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
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 }}>
              <Text style={{ fontSize: 14, color: '#64748b' }}>{t('doctor.prescriptionDate')}</Text>
              <Text style={{ fontSize: 14, fontWeight: '600', color: '#1e293b' }}>
                {formatDate(prescription.prescription_date)}
              </Text>
            </View>
            {prescription.valid_until && (
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={{ fontSize: 14, color: '#64748b' }}>{t('doctor.validUntil')}</Text>
                <Text style={{ fontSize: 14, fontWeight: '600', color: '#1e293b' }}>
                  {formatDate(prescription.valid_until)}
                </Text>
              </View>
            )}
          </View>

          {/* Medications */}
          <View style={{ marginBottom: 24 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <Text style={{ fontSize: 20, fontWeight: '800', color: '#1e293b' }}>
                {t('doctor.medications')}
              </Text>
              {isEditing && (
                <Pressable
                  onPress={addMedication}
                  style={{
                    backgroundColor: '#ec4899',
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
              )}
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
                    {isEditing ? `${t('doctor.medication')} ${index + 1}` : med.name}
                  </Text>
                  {isEditing && medications.length > 1 && (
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

                {isEditing ? (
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
                          value={String(med.dosage || '')}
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
                        placeholder="e.g., Twice daily"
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
                        placeholder="e.g., 7 days"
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
                        value={med.quantity || ''}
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
                        value={med.instructions || ''}
                        onChangeText={(value) => updateMedication(index, 'instructions', value)}
                        multiline
                      />
                    </View>
                  </View>
                ) : (
                  <View style={{ gap: 8 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <MaterialIcons name="medication" size={18} color="#ec4899" style={{ marginRight: 8 }} />
                      <Text style={{ fontSize: 14, color: '#64748b' }}>
                        {med.dosage} {med.unit} - {med.frequency}
                      </Text>
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <MaterialIcons name="schedule" size={18} color="#64748b" style={{ marginRight: 8 }} />
                      <Text style={{ fontSize: 14, color: '#64748b' }}>
                        {t('doctor.duration')}: {med.duration}
                      </Text>
                    </View>
                    {med.quantity && (
                      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <MaterialIcons name="inventory" size={18} color="#64748b" style={{ marginRight: 8 }} />
                        <Text style={{ fontSize: 14, color: '#64748b' }}>
                          {t('doctor.quantity')}: {med.quantity}
                        </Text>
                      </View>
                    )}
                    {med.instructions && (
                      <View style={{ marginTop: 8, backgroundColor: '#f8fafc', padding: 12, borderRadius: 12 }}>
                        <Text style={{ fontSize: 13, color: '#64748b', fontStyle: 'italic' }}>
                          {med.instructions}
                        </Text>
                      </View>
                    )}
                  </View>
                )}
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
            {isEditing ? (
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
            ) : (
              <Text style={{ fontSize: 14, color: '#64748b' }}>
                {instructions || t('doctor.noInstructions')}
              </Text>
            )}
          </View>

          {/* Notes */}
          {(isEditing || notes) && (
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
                {t('doctor.notes')}
              </Text>
              {isEditing ? (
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
              ) : (
                <Text style={{ fontSize: 14, color: '#64748b' }}>{notes}</Text>
              )}
            </View>
          )}

          {/* Valid Until (editable) */}
          {isEditing && (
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
          )}

          {/* Action Buttons */}
          {isEditing ? (
            <View style={{ gap: 12 }}>
              <Pressable
                onPress={handleSave}
                disabled={saving}
                style={{
                  backgroundColor: saving ? '#94a3b8' : '#ec4899',
                  paddingVertical: 16,
                  borderRadius: 16,
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexDirection: 'row',
                }}
              >
                {saving ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <>
                    <MaterialIcons name="save" size={20} color="#ffffff" style={{ marginRight: 8 }} />
                    <Text style={{ fontSize: 16, fontWeight: '700', color: '#ffffff' }}>
                      {t('doctor.saveChanges')}
                    </Text>
                  </>
                )}
              </Pressable>
              <Pressable
                onPress={() => {
                  setIsEditing(false);
                  loadPrescription(); // Reset changes
                }}
                style={{
                  backgroundColor: '#f1f5f9',
                  paddingVertical: 16,
                  borderRadius: 16,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderWidth: 1,
                  borderColor: '#e2e8f0',
                }}
              >
                <Text style={{ fontSize: 16, fontWeight: '700', color: '#64748b' }}>
                  {t('common.cancel')}
                </Text>
              </Pressable>
            </View>
          ) : status === 'active' && (
            <View style={{ gap: 12 }}>
              <Pressable
                onPress={() => setIsEditing(true)}
                style={{
                  backgroundColor: '#ec4899',
                  paddingVertical: 16,
                  borderRadius: 16,
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexDirection: 'row',
                }}
              >
                <MaterialIcons name="edit" size={20} color="#ffffff" style={{ marginRight: 8 }} />
                <Text style={{ fontSize: 16, fontWeight: '700', color: '#ffffff' }}>
                  {t('doctor.editPrescription')}
                </Text>
              </Pressable>
              <Pressable
                onPress={handleCancel}
                disabled={saving}
                style={{
                  backgroundColor: '#fef2f2',
                  paddingVertical: 16,
                  borderRadius: 16,
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexDirection: 'row',
                  borderWidth: 1,
                  borderColor: '#fecaca',
                }}
              >
                <MaterialIcons name="cancel" size={20} color="#ef4444" style={{ marginRight: 8 }} />
                <Text style={{ fontSize: 16, fontWeight: '700', color: '#ef4444' }}>
                  {t('doctor.cancelPrescription')}
                </Text>
              </Pressable>
            </View>
          )}
        </ScrollView>
      </View>

      <Sidebar
        visible={sidebarVisible}
        onClose={() => setSidebarVisible(false)}
        currentScreen="/(tabs)/doctor-prescription-detail"
      />
    </SafeAreaView>
  );
}
