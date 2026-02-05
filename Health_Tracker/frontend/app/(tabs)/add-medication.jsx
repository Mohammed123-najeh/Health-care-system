import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  SafeAreaView,
  ScrollView,
  Pressable,
  TextInput,
  Alert,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Picker } from '@react-native-picker/picker';
import { Switch } from 'react-native';
import medicationService from '../services/medicationService';
import notificationService from '../services/notificationService';

export default function AddMedication() {
  const params = useLocalSearchParams();
  const [currentStep, setCurrentStep] = useState(1); // 1 = Basic Info, 2 = Schedule
  const [name, setName] = useState('');
  const [dose, setDose] = useState('');
  const [unit, setUnit] = useState('mg');
  const [purpose, setPurpose] = useState('');
  const [notes, setNotes] = useState('');
  const [startDate, setStartDate] = useState(new Date());
  const [endDate, setEndDate] = useState(null);
  const [isOngoing, setIsOngoing] = useState(true);
  const [timesPerDay, setTimesPerDay] = useState(['08:00']);
  const [showStartDatePicker, setShowStartDatePicker] = useState(false);
  const [showEndDatePicker, setShowEndDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [editingTimeIndex, setEditingTimeIndex] = useState(null);
  const [saving, setSaving] = useState(false);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);

  // Pre-fill data from parameters if available
  useEffect(() => {
    if (params.prefilled === 'true') {
      setName(params.name || '');
      setPurpose(params.purpose || '');
      
      // Try to extract dose from dosage string
      if (params.dosage) {
        const doseMatch = params.dosage.match(/(\d+(?:\.\d+)?)/);
        if (doseMatch) {
          setDose(doseMatch[1]);
        }
      }
      
      // Combine usage, frequency, and warnings into notes
      const noteParts = [];
      if (params.usage) noteParts.push(`Usage: ${params.usage}`);
      if (params.frequency) noteParts.push(`Frequency: ${params.frequency}`);
      if (params.warnings) noteParts.push(`⚠️ Warnings: ${params.warnings}`);
      if (params.summary) noteParts.push(`Summary: ${params.summary}`);
      
      setNotes(noteParts.join('\n\n'));
    }
  }, [params]);

  const unitOptions = medicationService.getUnitOptions();

  const handleNextStep = () => {
    // Validate basic info before moving to schedule
    if (!name.trim()) {
      Alert.alert('Validation Error', 'Please enter medication name');
      return;
    }
    if (!dose.trim()) {
      Alert.alert('Validation Error', 'Please enter dose');
      return;
    }
    if (!purpose.trim()) {
      Alert.alert('Validation Error', 'Please enter purpose');
      return;
    }
    setCurrentStep(2);
  };

  const handlePreviousStep = () => {
    setCurrentStep(1);
  };

  const handleAddTime = () => {
    setTimesPerDay([...timesPerDay, '12:00']);
  };

  const handleRemoveTime = (index) => {
    if (timesPerDay.length > 1) {
      const newTimes = timesPerDay.filter((_, i) => i !== index);
      setTimesPerDay(newTimes);
    }
  };

  const handleQuickSchedule = (schedule) => {
    setTimesPerDay(schedule);
  };

  const handleTimeChange = (event, selectedTime) => {
    setShowTimePicker(false);
    
    if (event.type === 'set' && selectedTime && editingTimeIndex !== null) {
      const hours = selectedTime.getHours().toString().padStart(2, '0');
      const minutes = selectedTime.getMinutes().toString().padStart(2, '0');
      const timeString = `${hours}:${minutes}`;
      
      const newTimes = [...timesPerDay];
      newTimes[editingTimeIndex] = timeString;
      setTimesPerDay(newTimes);
      setEditingTimeIndex(null);
    }
  };

  const openTimePicker = (index) => {
    setEditingTimeIndex(index);
    setShowTimePicker(true);
  };

  const handleSave = async () => {
    // Validation
    if (!name.trim()) {
      Alert.alert('Validation Error', 'Please enter medication name');
      return;
    }
    if (!dose.trim()) {
      Alert.alert('Validation Error', 'Please enter dose');
      return;
    }
    if (!purpose.trim()) {
      Alert.alert('Validation Error', 'Please enter purpose');
      return;
    }
    if (timesPerDay.length === 0) {
      Alert.alert('Validation Error', 'Please add at least one time');
      return;
    }

    try {
      setSaving(true);

      const medicationData = {
        name: name.trim(),
        dose: dose.trim(),
        unit: unit,
        purpose: purpose.trim(),
        notes: notes.trim() || null,
        start_date: startDate.toISOString().split('T')[0],
        end_date: isOngoing ? null : (endDate ? endDate.toISOString().split('T')[0] : null),
        times_per_day: timesPerDay,
        notifications_enabled: notificationsEnabled,
      };

      const response = await medicationService.createMedication(medicationData);

      if (response.status === 'success') {
        // Schedule notifications if enabled
        if (notificationsEnabled) {
          await notificationService.scheduleMedicationNotifications(response.data);
        }

        Alert.alert('Success', 'Medication added successfully', [
          {
            text: 'OK',
            onPress: () => router.replace('/(tabs)/medications'),
          },
        ]);
      }
    } catch (error) {
      console.error('Failed to save medication:', error);
      Alert.alert('Error', error.response?.data?.message || 'Failed to add medication');
    } finally {
      setSaving(false);
    }
  };

  const getTimeForPicker = (timeString) => {
    const [hours, minutes] = timeString.split(':').map(Number);
    const date = new Date();
    date.setHours(hours, minutes, 0, 0);
    return date;
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#f8fafc' }}>
      {/* Header */}
      <LinearGradient
        colors={['#667eea', '#764ba2']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: 24 }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
          <Pressable
            onPress={() => currentStep === 1 ? router.replace('/(tabs)/medications') : handlePreviousStep()}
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
          <View style={{ flex: 1, marginLeft: 16 }}>
            <Text style={{ fontSize: 24, fontWeight: '800', color: '#ffffff' }}>
              Add Medication
            </Text>
            <Text style={{ fontSize: 14, color: 'rgba(255, 255, 255, 0.9)', marginTop: 2 }}>
              Step {currentStep} of 2
            </Text>
          </View>
        </View>

        {/* Progress Bar */}
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <View style={{
            flex: 1,
            height: 4,
            borderRadius: 2,
            backgroundColor: 'rgba(255, 255, 255, 0.9)',
          }} />
          <View style={{
            flex: 1,
            height: 4,
            borderRadius: 2,
            backgroundColor: currentStep === 2 ? 'rgba(255, 255, 255, 0.9)' : 'rgba(255, 255, 255, 0.3)',
          }} />
        </View>
      </LinearGradient>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 20 }}>
        {/* Step 1: Basic Information */}
        {currentStep === 1 && (
          <>
            <View style={{ backgroundColor: '#ffffff', borderRadius: 20, padding: 20, marginBottom: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 8, elevation: 3 }}>
              <Text style={{ fontSize: 18, fontWeight: '700', color: '#1e293b', marginBottom: 16 }}>
                Basic Information
              </Text>

          <View style={{ marginBottom: 16 }}>
            <Text style={{ fontSize: 14, fontWeight: '600', color: '#64748b', marginBottom: 8 }}>
              Medication Name *
            </Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="e.g., Aspirin, Lisinopril"
              placeholderTextColor="#94a3b8"
              style={{
                backgroundColor: '#f8fafc',
                borderWidth: 1,
                borderColor: '#e2e8f0',
                borderRadius: 12,
                paddingHorizontal: 16,
                paddingVertical: 12,
                fontSize: 16,
                color: '#1e293b',
              }}
            />
          </View>

          <View style={{ flexDirection: 'row', gap: 12, marginBottom: 16 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 14, fontWeight: '600', color: '#64748b', marginBottom: 8 }}>
                Dose *
              </Text>
              <TextInput
                value={dose}
                onChangeText={setDose}
                placeholder="e.g., 500"
                placeholderTextColor="#94a3b8"
                keyboardType="numeric"
                style={{
                  backgroundColor: '#f8fafc',
                  borderWidth: 1,
                  borderColor: '#e2e8f0',
                  borderRadius: 12,
                  paddingHorizontal: 16,
                  paddingVertical: 12,
                  fontSize: 16,
                  color: '#1e293b',
                }}
              />
            </View>

            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 14, fontWeight: '600', color: '#64748b', marginBottom: 8 }}>
                Unit *
              </Text>
              <View style={{
                backgroundColor: '#f8fafc',
                borderWidth: 1,
                borderColor: '#e2e8f0',
                borderRadius: 12,
                overflow: 'hidden',
              }}>
                <Picker
                  selectedValue={unit}
                  onValueChange={setUnit}
                  style={{ height: 50, color: '#1e293b' }}
                >
                  {unitOptions.map((option) => (
                    <Picker.Item key={option.value} label={option.label} value={option.value} />
                  ))}
                </Picker>
              </View>
            </View>
          </View>

          <View style={{ marginBottom: 16 }}>
            <Text style={{ fontSize: 14, fontWeight: '600', color: '#64748b', marginBottom: 8 }}>
              Purpose *
            </Text>
            <TextInput
              value={purpose}
              onChangeText={setPurpose}
              placeholder="e.g., Blood pressure control"
              placeholderTextColor="#94a3b8"
              multiline
              numberOfLines={3}
              style={{
                backgroundColor: '#f8fafc',
                borderWidth: 1,
                borderColor: '#e2e8f0',
                borderRadius: 12,
                paddingHorizontal: 16,
                paddingVertical: 12,
                fontSize: 16,
                color: '#1e293b',
                height: 80,
                textAlignVertical: 'top',
              }}
            />
          </View>

          <View>
            <Text style={{ fontSize: 14, fontWeight: '600', color: '#64748b', marginBottom: 8 }}>
              Notes (Optional)
            </Text>
            <TextInput
              value={notes}
              onChangeText={setNotes}
              placeholder="Additional notes..."
              placeholderTextColor="#94a3b8"
              multiline
              numberOfLines={3}
              style={{
                backgroundColor: '#f8fafc',
                borderWidth: 1,
                borderColor: '#e2e8f0',
                borderRadius: 12,
                paddingHorizontal: 16,
                paddingVertical: 12,
                fontSize: 16,
                color: '#1e293b',
                height: 80,
                textAlignVertical: 'top',
              }}
            />
          </View>
            </View>

            {/* Continue Button */}
            <Pressable
              onPress={handleNextStep}
              style={{
                backgroundColor: '#667eea',
                borderRadius: 16,
                paddingVertical: 16,
                alignItems: 'center',
                shadowColor: '#667eea',
                shadowOpacity: 0.3,
                shadowRadius: 12,
                elevation: 5,
                marginBottom: 40,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={{ fontSize: 16, fontWeight: '700', color: '#ffffff', marginRight: 8 }}>
                  Continue to Schedule
                </Text>
                <MaterialIcons name="arrow-forward" size={24} color="#ffffff" />
              </View>
            </Pressable>
          </>
        )}

        {/* Step 2: Schedule */}
        {currentStep === 2 && (
          <>
            <View style={{ backgroundColor: '#ffffff', borderRadius: 20, padding: 20, marginBottom: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 8, elevation: 3 }}>
              <Text style={{ fontSize: 18, fontWeight: '700', color: '#1e293b', marginBottom: 16 }}>
                Schedule
              </Text>

              {/* Notification Toggle */}
              <View style={{ 
                flexDirection: 'row', 
                alignItems: 'center', 
                justifyContent: 'space-between',
                backgroundColor: '#f0fdf4',
                padding: 16,
                borderRadius: 12,
                marginBottom: 16,
                borderWidth: 1,
                borderColor: '#bbf7d0',
              }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                  <View style={{
                    width: 40,
                    height: 40,
                    borderRadius: 20,
                    backgroundColor: notificationsEnabled ? '#dcfce7' : '#f1f5f9',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginRight: 12,
                  }}>
                    <MaterialIcons 
                      name={notificationsEnabled ? "notifications-active" : "notifications-off"} 
                      size={20} 
                      color={notificationsEnabled ? "#16a34a" : "#64748b"} 
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 15, fontWeight: '700', color: '#1e293b', marginBottom: 2 }}>
                      Enable Reminders
                    </Text>
                    <Text style={{ fontSize: 12, color: '#64748b' }}>
                      Get notified when it's time to take this medication
                    </Text>
                  </View>
                </View>
                <Switch
                  value={notificationsEnabled}
                  onValueChange={setNotificationsEnabled}
                  trackColor={{ false: '#cbd5e1', true: '#86efac' }}
                  thumbColor={notificationsEnabled ? '#16a34a' : '#f1f5f9'}
                />
              </View>

              <View style={{ marginBottom: 16 }}>
                <Text style={{ fontSize: 14, fontWeight: '600', color: '#64748b', marginBottom: 8 }}>
                  Start Date *
                </Text>
            <Pressable
              onPress={() => setShowStartDatePicker(true)}
              style={{
                backgroundColor: '#f8fafc',
                borderWidth: 1,
                borderColor: '#e2e8f0',
                borderRadius: 12,
                paddingHorizontal: 16,
                paddingVertical: 12,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <Text style={{ fontSize: 16, color: '#1e293b' }}>
                {startDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
              </Text>
              <MaterialIcons name="calendar-today" size={20} color="#64748b" />
            </Pressable>
          </View>

          <View style={{ marginBottom: 16 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
              <Text style={{ fontSize: 14, fontWeight: '600', color: '#64748b' }}>
                End Date
              </Text>
              <Pressable
                onPress={() => setIsOngoing(!isOngoing)}
                style={{ flexDirection: 'row', alignItems: 'center' }}
              >
                <View
                  style={{
                    width: 20,
                    height: 20,
                    borderRadius: 4,
                    borderWidth: 2,
                    borderColor: isOngoing ? '#667eea' : '#cbd5e1',
                    backgroundColor: isOngoing ? '#667eea' : 'transparent',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginRight: 8,
                  }}
                >
                  {isOngoing && <MaterialIcons name="check" size={14} color="#ffffff" />}
                </View>
                <Text style={{ fontSize: 14, color: '#64748b', fontWeight: '600' }}>Ongoing</Text>
              </Pressable>
            </View>

            {!isOngoing && (
              <Pressable
                onPress={() => setShowEndDatePicker(true)}
                style={{
                  backgroundColor: '#f8fafc',
                  borderWidth: 1,
                  borderColor: '#e2e8f0',
                  borderRadius: 12,
                  paddingHorizontal: 16,
                  paddingVertical: 12,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <Text style={{ fontSize: 16, color: '#1e293b' }}>
                  {endDate ? endDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Select end date'}
                </Text>
                <MaterialIcons name="calendar-today" size={20} color="#64748b" />
              </Pressable>
            )}
          </View>

          <View>
            <Text style={{ fontSize: 14, fontWeight: '600', color: '#64748b', marginBottom: 8 }}>
              Times Per Day *
            </Text>

            {/* Quick Schedule Presets */}
            <View style={{ marginBottom: 16 }}>
              <Text style={{ fontSize: 12, fontWeight: '600', color: '#94a3b8', marginBottom: 8 }}>
                Quick Schedules
              </Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                <Pressable
                  onPress={() => handleQuickSchedule(['08:00'])}
                  style={{
                    backgroundColor: '#fff7ed',
                    paddingHorizontal: 12,
                    paddingVertical: 8,
                    borderRadius: 20,
                    borderWidth: 1,
                    borderColor: '#fed7aa',
                    flexDirection: 'row',
                    alignItems: 'center',
                  }}
                >
                  <MaterialIcons name="wb-sunny" size={16} color="#ea580c" />
                  <Text style={{ fontSize: 12, fontWeight: '600', color: '#ea580c', marginLeft: 4 }}>
                    Morning (8 AM)
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => handleQuickSchedule(['21:00'])}
                  style={{
                    backgroundColor: '#ede9fe',
                    paddingHorizontal: 12,
                    paddingVertical: 8,
                    borderRadius: 20,
                    borderWidth: 1,
                    borderColor: '#ddd6fe',
                    flexDirection: 'row',
                    alignItems: 'center',
                  }}
                >
                  <MaterialIcons name="nightlight" size={16} color="#7c3aed" />
                  <Text style={{ fontSize: 12, fontWeight: '600', color: '#7c3aed', marginLeft: 4 }}>
                    Night (9 PM)
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => handleQuickSchedule(['08:00', '21:00'])}
                  style={{
                    backgroundColor: '#dbeafe',
                    paddingHorizontal: 12,
                    paddingVertical: 8,
                    borderRadius: 20,
                    borderWidth: 1,
                    borderColor: '#bfdbfe',
                    flexDirection: 'row',
                    alignItems: 'center',
                  }}
                >
                  <MaterialIcons name="wb-twilight" size={16} color="#3b82f6" />
                  <Text style={{ fontSize: 12, fontWeight: '600', color: '#3b82f6', marginLeft: 4 }}>
                    Morning + Night
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => handleQuickSchedule(['08:00', '14:00', '21:00'])}
                  style={{
                    backgroundColor: '#dcfce7',
                    paddingHorizontal: 12,
                    paddingVertical: 8,
                    borderRadius: 20,
                    borderWidth: 1,
                    borderColor: '#bbf7d0',
                    flexDirection: 'row',
                    alignItems: 'center',
                  }}
                >
                  <MaterialIcons name="schedule" size={16} color="#16a34a" />
                  <Text style={{ fontSize: 12, fontWeight: '600', color: '#16a34a', marginLeft: 4 }}>
                    3× Daily (8-2-9)
                  </Text>
                </Pressable>
              </View>
            </View>

            {/* Manual Times List */}
            {timesPerDay.map((time, index) => (
              <View
                key={index}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  marginBottom: 8,
                  gap: 8,
                }}
              >
                <Pressable
                  onPress={() => openTimePicker(index)}
                  style={{
                    flex: 1,
                    backgroundColor: '#f8fafc',
                    borderWidth: 1,
                    borderColor: '#e2e8f0',
                    borderRadius: 12,
                    paddingHorizontal: 16,
                    paddingVertical: 12,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <Text style={{ fontSize: 16, color: '#1e293b' }}>
                    {medicationService.formatTime(time)}
                  </Text>
                  <MaterialIcons name="access-time" size={20} color="#64748b" />
                </Pressable>

                {timesPerDay.length > 1 && (
                  <Pressable
                    onPress={() => handleRemoveTime(index)}
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 22,
                      backgroundColor: '#fef2f2',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <MaterialIcons name="close" size={20} color="#ef4444" />
                  </Pressable>
                )}
              </View>
            ))}

            <Pressable
              onPress={handleAddTime}
              style={{
                backgroundColor: '#ede9fe',
                borderRadius: 12,
                paddingVertical: 12,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                marginTop: 8,
              }}
            >
              <MaterialIcons name="add" size={20} color="#7c3aed" />
              <Text style={{ fontSize: 14, fontWeight: '600', color: '#7c3aed', marginLeft: 6 }}>
                Add Time
              </Text>
            </Pressable>
          </View>
            </View>

            {/* Save Button */}
            <Pressable
              onPress={handleSave}
              disabled={saving}
              style={{
                backgroundColor: saving ? '#94a3b8' : '#667eea',
                borderRadius: 16,
                paddingVertical: 16,
                alignItems: 'center',
                shadowColor: '#667eea',
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: saving ? 0 : 0.3,
                shadowRadius: 12,
                elevation: saving ? 0 : 5,
                marginBottom: 40,
              }}
            >
              {saving ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <MaterialIcons name="check" size={24} color="#ffffff" />
                  <Text style={{ fontSize: 16, fontWeight: '700', color: '#ffffff', marginLeft: 8 }}>
                    Save Medication
                  </Text>
                </View>
              )}
            </Pressable>
          </>
        )}
      </ScrollView>

      {/* Date/Time Pickers */}
      {showStartDatePicker && (
        <DateTimePicker
          value={startDate}
          mode="date"
          display="default"
          onChange={(event, date) => {
            setShowStartDatePicker(Platform.OS === 'ios');
            if (date) setStartDate(date);
          }}
        />
      )}

      {showEndDatePicker && (
        <DateTimePicker
          value={endDate || new Date()}
          mode="date"
          display="default"
          minimumDate={startDate}
          onChange={(event, date) => {
            setShowEndDatePicker(Platform.OS === 'ios');
            if (date) setEndDate(date);
          }}
        />
      )}

      {showTimePicker && editingTimeIndex !== null && (
        <DateTimePicker
          value={getTimeForPicker(timesPerDay[editingTimeIndex])}
          mode="time"
          display="default"
          onChange={handleTimeChange}
        />
      )}
    </SafeAreaView>
  );
}

