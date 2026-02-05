import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  SafeAreaView,
  ScrollView,
  Pressable,
  Alert,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import medicationService from '../services/medicationService';

export default function MedicationDetail() {
  const { id } = useLocalSearchParams();
  const [medication, setMedication] = useState(null);
  const [schedule, setSchedule] = useState([]);
  const [currentViewDate, setCurrentViewDate] = useState(new Date());
  const [scheduleStart, setScheduleStart] = useState(null);
  const [scheduleEnd, setScheduleEnd] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showHelp, setShowHelp] = useState(false);

  useEffect(() => {
    if (id) {
      loadMedicationAndSchedule();
    }
  }, [id, currentViewDate]);

  const loadMedicationAndSchedule = async () => {
    try {
      setLoading(true);
      
      // Load medication details
      const medResponse = await medicationService.getMedicationDetails(id);
      if (medResponse.status === 'success') {
        setMedication(medResponse.data);
      }

      // Load schedule starting from current view date
      const viewDateStr = currentViewDate.toISOString().split('T')[0];
      const scheduleResponse = await medicationService.getWeeklySchedule(id, viewDateStr);
      if (scheduleResponse.status === 'success') {
        setSchedule(scheduleResponse.data.schedule || []);
        setScheduleStart(scheduleResponse.data.schedule_start);
        setScheduleEnd(scheduleResponse.data.schedule_end);
      }
    } catch (error) {
      console.error('Failed to load medication:', error);
      Alert.alert('Error', 'Failed to load medication details');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadMedicationAndSchedule();
    setRefreshing(false);
  };

  const handlePreviousWeek = () => {
    const newDate = new Date(currentViewDate);
    newDate.setDate(newDate.getDate() - 7);
    setCurrentViewDate(newDate);
  };

  const handleNextWeek = () => {
    const newDate = new Date(currentViewDate);
    newDate.setDate(newDate.getDate() + 7);
    setCurrentViewDate(newDate);
  };

  const handleToday = () => {
    setCurrentViewDate(new Date());
  };

  const handleMarkTaken = async (date, time, isOutsideWindow = false) => {
    // If outside the normal window, ask for confirmation
    if (isOutsideWindow) {
      Alert.alert(
        'Confirm Action',
        'You are marking this medication outside the scheduled time window. Did you take it at a different time?',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Yes, I took it',
            onPress: async () => {
              try {
                const response = await medicationService.markAsTaken(id, date, time);
                if (response.status === 'success') {
                  await loadMedicationAndSchedule();
                }
              } catch (error) {
                console.error('Failed to mark as taken:', error);
                Alert.alert('Error', 'Failed to mark medication as taken');
              }
            }
          }
        ]
      );
    } else {
      // Within window, mark directly without confirmation
      try {
        const response = await medicationService.markAsTaken(id, date, time);
        if (response.status === 'success') {
          await loadMedicationAndSchedule();
        }
      } catch (error) {
        console.error('Failed to mark as taken:', error);
        Alert.alert('Error', 'Failed to mark medication as taken');
      }
    }
  };

  const handleDelete = () => {
    Alert.alert(
      'Delete Medication',
      `Are you sure you want to delete ${medication?.name}? This will remove all tracking history.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await medicationService.deleteMedication(id);
              Alert.alert('Success', 'Medication deleted successfully', [
                { text: 'OK', onPress: () => router.replace('/(tabs)/medications') },
              ]);
            } catch (error) {
              Alert.alert('Error', 'Failed to delete medication');
            }
          },
        },
      ]
    );
  };

  const getStatusColor = (status) => {
    return medicationService.getStatusColor(status);
  };

  const isToday = () => {
    const today = new Date();
    const viewDate = new Date(currentViewDate);
    return today.toDateString() === viewDate.toDateString();
  };

  const getDateRangeDisplay = () => {
    if (!scheduleStart || !scheduleEnd) {
      return currentViewDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    }
    
    const start = new Date(scheduleStart);
    const end = new Date(scheduleEnd);
    
    // If same month
    if (start.getMonth() === end.getMonth()) {
      return `${start.toLocaleDateString('en-US', { month: 'short' })} ${start.getDate()}-${end.getDate()}`;
    }
    
    // Different months
    return `${start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - ${end.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
  };

  const isWithinNormalWindow = (dateStr, timeStr) => {
    const scheduleDateTime = new Date(`${dateStr}T${timeStr}`);
    const now = new Date();
    
    // Normal window: 1 hour early to 1 hour late
    const earlyWindow = new Date(scheduleDateTime.getTime() - 60 * 60 * 1000); // -1 hour
    const lateWindow = new Date(scheduleDateTime.getTime() + 60 * 60 * 1000); // +1 hour
    
    return now >= earlyWindow && now <= lateWindow;
  };

  const canMarkAsTaken = (dateStr, timeStr, status) => {
    // Can only mark if pending (already taken or missed can't be changed)
    if (status !== 'pending') return false;
    
    // Only allow marking on current day or past days
    const scheduleDate = new Date(dateStr);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    scheduleDate.setHours(0, 0, 0, 0);
    
    // Disable future dates completely
    if (scheduleDate > today) return false;
    
    // Allow marking anytime for today or past days (will ask for confirmation if outside window)
    return true;
  };

  if (loading && !medication) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: '#f8fafc' }}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator size="large" color="#667eea" />
          <Text style={{ fontSize: 14, color: '#64748b', marginTop: 12 }}>
            Loading medication...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!medication) {
    return null;
  }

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
            onPress={() => router.replace('/(tabs)/medications')}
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
              {medication.name}
            </Text>
            <Text style={{ fontSize: 16, color: 'rgba(255, 255, 255, 0.9)', marginTop: 2 }}>
              {medication.dose} {medication.unit}
            </Text>
          </View>
          <Pressable
            onPress={() => router.push(`/(tabs)/edit-medication?id=${id}`)}
            style={{
              width: 44,
              height: 44,
              borderRadius: 22,
              backgroundColor: 'rgba(255, 255, 255, 0.2)',
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: 8,
            }}
          >
            <MaterialIcons name="edit" size={20} color="#ffffff" />
          </Pressable>
          <Pressable
            onPress={handleDelete}
            style={{
              width: 44,
              height: 44,
              borderRadius: 22,
              backgroundColor: 'rgba(239, 68, 68, 0.3)',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <MaterialIcons name="delete" size={20} color="#ffffff" />
          </Pressable>
        </View>
      </LinearGradient>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 20 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Info Card */}
        <View style={{ backgroundColor: '#ffffff', borderRadius: 20, padding: 20, marginBottom: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 8, elevation: 3 }}>
          <Text style={{ fontSize: 18, fontWeight: '700', color: '#1e293b', marginBottom: 12 }}>
            Medication Details
          </Text>

          <View style={{ marginBottom: 12 }}>
            <Text style={{ fontSize: 12, fontWeight: '600', color: '#64748b', marginBottom: 4 }}>
              PURPOSE
            </Text>
            <Text style={{ fontSize: 14, color: '#1e293b' }}>{medication.purpose}</Text>
          </View>

          {medication.notes && (
            <View style={{ marginBottom: 12 }}>
              <Text style={{ fontSize: 12, fontWeight: '600', color: '#64748b', marginBottom: 4 }}>
                NOTES
              </Text>
              <Text style={{ fontSize: 14, color: '#1e293b' }}>{medication.notes}</Text>
            </View>
          )}

          <View style={{ marginBottom: 12 }}>
            <Text style={{ fontSize: 12, fontWeight: '600', color: '#64748b', marginBottom: 4 }}>
              SCHEDULE
            </Text>
            <Text style={{ fontSize: 14, color: '#1e293b' }}>
              {medicationService.formatDate(medication.start_date)} - {medication.end_date ? medicationService.formatDate(medication.end_date) : 'Ongoing'}
            </Text>
          </View>

          <View>
            <Text style={{ fontSize: 12, fontWeight: '600', color: '#64748b', marginBottom: 8 }}>
              TIMES PER DAY
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {medication.times_per_day.map((time, index) => (
                <View
                  key={index}
                  style={{
                    backgroundColor: '#ede9fe',
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    borderRadius: 20,
                  }}
                >
                  <Text style={{ fontSize: 13, fontWeight: '600', color: '#7c3aed' }}>
                    {medicationService.formatTime(time)}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        </View>

        {/* Date Range Navigation */}
        <View style={{ backgroundColor: '#ffffff', borderRadius: 20, padding: 16, marginBottom: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 8, elevation: 3 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Pressable
              onPress={handlePreviousWeek}
              style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                backgroundColor: '#f1f5f9',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <MaterialIcons name="chevron-left" size={24} color="#64748b" />
            </Pressable>

            <Pressable onPress={handleToday}>
              <View style={{ alignItems: 'center' }}>
                <Text style={{ fontSize: 16, fontWeight: '700', color: isToday() ? '#667eea' : '#1e293b' }}>
                  {getDateRangeDisplay()}
                </Text>
                {isToday() && (
                  <Text style={{ fontSize: 11, color: '#667eea', fontWeight: '600', marginTop: 2 }}>
                    Current
                  </Text>
                )}
              </View>
            </Pressable>

            <Pressable
              onPress={handleNextWeek}
              style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                backgroundColor: '#f1f5f9',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <MaterialIcons name="chevron-right" size={24} color="#64748b" />
            </Pressable>
          </View>
        </View>

        {/* Daily Schedule */}
        <View style={{ backgroundColor: '#ffffff', borderRadius: 20, padding: 20, marginBottom: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 8, elevation: 3 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <Text style={{ fontSize: 18, fontWeight: '700', color: '#1e293b' }}>
              Medication Schedule
            </Text>
            {schedule.length > 0 && (
              <Text style={{ fontSize: 12, color: '#64748b', fontWeight: '600' }}>
                {schedule.length} {schedule.length === 1 ? 'day' : 'days'}
              </Text>
            )}
          </View>

          {schedule.map((day, dayIndex) => (
            <View
              key={dayIndex}
              style={{
                marginBottom: 16,
                paddingBottom: 16,
                borderBottomWidth: dayIndex < schedule.length - 1 ? 1 : 0,
                borderBottomColor: '#f1f5f9',
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
                <Text style={{ fontSize: 16, fontWeight: '700', color: '#1e293b', flex: 1 }}>
                  {day.day_name}
                </Text>
                <Text style={{ fontSize: 13, color: '#64748b', fontWeight: '600' }}>
                  {new Date(day.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                </Text>
              </View>

              {!day.is_active ? (
                <View style={{
                  backgroundColor: '#f8fafc',
                  borderRadius: 12,
                  padding: 12,
                  alignItems: 'center',
                }}>
                  <Text style={{ fontSize: 13, color: '#94a3b8' }}>
                    Not scheduled for this day
                  </Text>
                </View>
              ) : (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {day.times.map((timeSlot, timeIndex) => {
                    const canMark = canMarkAsTaken(day.date, timeSlot.time, timeSlot.status);
                    const withinWindow = isWithinNormalWindow(day.date, timeSlot.time);
                    const statusColor = getStatusColor(timeSlot.status);

                    return (
                      <Pressable
                        key={timeIndex}
                        onPress={() => {
                          if (canMark) {
                            handleMarkTaken(day.date, timeSlot.time, !withinWindow);
                          }
                        }}
                        disabled={!canMark}
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          backgroundColor: timeSlot.status === 'taken' ? '#dcfce7' : timeSlot.status === 'missed' ? '#fee2e2' : '#f8fafc',
                          paddingHorizontal: 12,
                          paddingVertical: 8,
                          borderRadius: 20,
                          borderWidth: 2,
                          borderColor: statusColor + '40',
                          opacity: !canMark ? 0.5 : 1,
                        }}
                      >
                        <View
                          style={{
                            width: 24,
                            height: 24,
                            borderRadius: 12,
                            backgroundColor: statusColor,
                            alignItems: 'center',
                            justifyContent: 'center',
                            marginRight: 8,
                          }}
                        >
                          {timeSlot.status === 'taken' && (
                            <MaterialIcons name="check" size={16} color="#ffffff" />
                          )}
                          {timeSlot.status === 'missed' && (
                            <MaterialIcons name="close" size={16} color="#ffffff" />
                          )}
                        </View>
                        <Text style={{ fontSize: 13, fontWeight: '600', color: '#1e293b' }}>
                          {medicationService.formatTime(timeSlot.time)}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              )}
            </View>
          ))}
        </View>

        {/* Help Section - Collapsible */}
        <View style={{ marginBottom: 40 }}>
          {/* Help Button */}
          <Pressable
            onPress={() => setShowHelp(!showHelp)}
            style={{
              backgroundColor: '#ffffff',
              borderRadius: 16,
              padding: 16,
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.08,
              shadowRadius: 8,
              elevation: 3,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <View style={{
                width: 36,
                height: 36,
                borderRadius: 18,
                backgroundColor: '#eff6ff',
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: 12,
              }}>
                <MaterialIcons name="help" size={20} color="#3b82f6" />
              </View>
              <Text style={{ fontSize: 15, fontWeight: '600', color: '#1e293b' }}>
                How to Track Medications
              </Text>
            </View>
            <MaterialIcons 
              name={showHelp ? "keyboard-arrow-up" : "keyboard-arrow-down"} 
              size={24} 
              color="#64748b" 
            />
          </Pressable>

          {/* Expandable Help Content */}
          {showHelp && (
            <View style={{
              backgroundColor: '#ffffff',
              borderRadius: 16,
              padding: 20,
              marginTop: 8,
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.08,
              shadowRadius: 8,
              elevation: 3,
            }}>
              <Text style={{ fontSize: 14, fontWeight: '700', color: '#1e293b', marginBottom: 12 }}>
                Status Legend
              </Text>
              <View style={{ gap: 8 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <View style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: '#6b7280', marginRight: 8 }} />
                  <Text style={{ fontSize: 13, color: '#64748b' }}>Pending - Not taken yet (tap to mark)</Text>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <View style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: '#10b981', marginRight: 8 }} />
                  <Text style={{ fontSize: 13, color: '#64748b' }}>Taken - Successfully marked</Text>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <View style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: '#ef4444', marginRight: 8 }} />
                  <Text style={{ fontSize: 13, color: '#64748b' }}>Missed - Not taken (can't change)</Text>
                </View>
              </View>
              
              <View style={{ marginTop: 16, paddingTop: 16, borderTopWidth: 1, borderTopColor: '#f1f5f9' }}>
                <Text style={{ fontSize: 14, fontWeight: '700', color: '#1e293b', marginBottom: 12 }}>
                  Timing Rules
                </Text>
                <View style={{ flexDirection: 'row', alignItems: 'flex-start', marginBottom: 8 }}>
                  <MaterialIcons name="schedule" size={16} color="#10b981" style={{ marginRight: 8, marginTop: 2 }} />
                  <Text style={{ fontSize: 12, color: '#64748b', flex: 1, lineHeight: 18 }}>
                    <Text style={{ fontWeight: '700', color: '#10b981' }}>Normal window:</Text> 1 hour before to 1 hour after scheduled time
                  </Text>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'flex-start', marginBottom: 8 }}>
                  <MaterialIcons name="touch-app" size={16} color="#667eea" style={{ marginRight: 8, marginTop: 2 }} />
                  <Text style={{ fontSize: 12, color: '#64748b', flex: 1, lineHeight: 18 }}>
                    <Text style={{ fontWeight: '700', color: '#667eea' }}>Outside window:</Text> You can still mark it, but you'll be asked to confirm
                  </Text>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
                  <MaterialIcons name="event-busy" size={16} color="#f59e0b" style={{ marginRight: 8, marginTop: 2 }} />
                  <Text style={{ fontSize: 12, color: '#64748b', flex: 1, lineHeight: 18 }}>
                    <Text style={{ fontWeight: '700', color: '#f59e0b' }}>Future days:</Text> Cannot mark medications for future dates
                  </Text>
                </View>
              </View>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

