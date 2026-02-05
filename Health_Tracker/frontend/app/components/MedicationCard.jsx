import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import medicationService from '../services/medicationService';

export default function MedicationCard({ medication, index = 0, onPress }) {
  const getMedicationGradient = (idx) => {
    const gradients = [
      ['#667eea', '#764ba2'],
      ['#f093fb', '#f5576c'],
      ['#4facfe', '#00f2fe'],
      ['#43e97b', '#38f9d7'],
      ['#fa709a', '#fee140'],
      ['#30cfd0', '#330867'],
    ];
    return gradients[idx % gradients.length];
  };

  const getNextScheduledTime = (med) => {
    if (!med.times_per_day || med.times_per_day.length === 0) {
      return 'No schedule';
    }
    
    const now = new Date();
    const currentTime = now.getHours() * 60 + now.getMinutes();
    
    // Find next upcoming time today
    for (const time of med.times_per_day) {
      const [hours, minutes] = time.split(':').map(Number);
      const timeInMinutes = hours * 60 + minutes;
      
      if (timeInMinutes > currentTime) {
        return `Next: ${medicationService.formatTime(time)}`;
      }
    }
    
    // If no time left today, show first time tomorrow
    return `Tomorrow: ${medicationService.formatTime(med.times_per_day[0])}`;
  };

  const handlePress = () => {
    if (onPress) {
      onPress(medication);
    } else {
      router.push(`/(tabs)/medication-detail?id=${medication.id}`);
    }
  };

  return (
    <Pressable
      onPress={handlePress}
      style={{
        marginBottom: 16,
        borderRadius: 20,
        overflow: 'hidden',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 12,
        elevation: 5,
      }}
    >
      <LinearGradient
        colors={getMedicationGradient(index)}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ padding: 20 }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' }}>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
              <View
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 24,
                  backgroundColor: 'rgba(255, 255, 255, 0.3)',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: 12,
                }}
              >
                <MaterialIcons name="medication" size={28} color="#ffffff" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 20, fontWeight: '800', color: '#ffffff', marginBottom: 2 }}>
                  {medication.name}
                </Text>
                <Text style={{ fontSize: 14, color: 'rgba(255, 255, 255, 0.9)', fontWeight: '600' }}>
                  {medication.dose} {medication.unit}
                </Text>
              </View>
            </View>

            <View style={{ marginTop: 12, flexDirection: 'row', alignItems: 'center' }}>
              <MaterialIcons name="schedule" size={16} color="rgba(255, 255, 255, 0.9)" />
              <Text style={{ fontSize: 13, color: 'rgba(255, 255, 255, 0.9)', marginLeft: 6, fontWeight: '600' }}>
                {getNextScheduledTime(medication)}
              </Text>
            </View>

            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 12, gap: 8 }}>
              {medication.pending_today > 0 && (
                <View
                  style={{
                    alignSelf: 'flex-start',
                    backgroundColor: 'rgba(255, 255, 255, 0.25)',
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    borderRadius: 20,
                    borderWidth: 1,
                    borderColor: 'rgba(255, 255, 255, 0.4)',
                  }}
                >
                  <Text style={{ fontSize: 12, fontWeight: '700', color: '#ffffff' }}>
                    {medication.pending_today} pending today
                  </Text>
                </View>
              )}

              {medication.notifications_enabled && (
                <View
                  style={{
                    alignSelf: 'flex-start',
                    backgroundColor: 'rgba(255, 255, 255, 0.25)',
                    paddingHorizontal: 10,
                    paddingVertical: 6,
                    borderRadius: 20,
                    borderWidth: 1,
                    borderColor: 'rgba(255, 255, 255, 0.4)',
                    flexDirection: 'row',
                    alignItems: 'center',
                  }}
                >
                  <MaterialIcons name="notifications-active" size={14} color="#ffffff" />
                  <Text style={{ fontSize: 12, fontWeight: '700', color: '#ffffff', marginLeft: 4 }}>
                    ON
                  </Text>
                </View>
              )}
            </View>
          </View>

          <MaterialIcons name="chevron-right" size={24} color="rgba(255, 255, 255, 0.8)" />
        </View>
      </LinearGradient>
    </Pressable>
  );
}

