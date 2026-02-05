import React from 'react';
import { View, Text, Dimensions } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

const { width } = Dimensions.get('window');

const HealthTrendChart = ({ title, data, type = 'bar' }) => {
  const getBarColor = (value, maxValue) => {
    const percentage = (value / maxValue) * 100;
    if (percentage >= 80) return '#22c55e';
    if (percentage >= 60) return '#f59e0b';
    if (percentage >= 40) return '#f97316';
    return '#dc2626';
  };

  const getStatusIcon = (value, maxValue) => {
    const percentage = (value / maxValue) * 100;
    if (percentage >= 80) return 'trending-up';
    if (percentage >= 60) return 'trending-flat';
    if (percentage >= 40) return 'trending-down';
    return 'warning';
  };

  const getStatusColor = (value, maxValue) => {
    const percentage = (value / maxValue) * 100;
    if (percentage >= 80) return '#22c55e';
    if (percentage >= 60) return '#f59e0b';
    if (percentage >= 40) return '#f97316';
    return '#dc2626';
  };

  const maxValue = Math.max(...data.map(item => item.value));

  return (
    <View style={{
      backgroundColor: 'white',
      borderRadius: 20,
      padding: 20,
      marginHorizontal: 16,
      marginBottom: 16,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.15,
      shadowRadius: 16,
      elevation: 8,
      borderWidth: 1,
      borderColor: '#f1f5f9',
    }}>
      {/* Header */}
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 20 }}>
        <View style={{
          width: 40,
          height: 40,
          borderRadius: 20,
          backgroundColor: '#e0e7ff',
          alignItems: 'center',
          justifyContent: 'center',
          marginRight: 12
        }}>
          <MaterialIcons name="show-chart" size={20} color="#6366f1" />
        </View>
        <Text style={{ fontSize: 18, fontWeight: '800', color: '#0f172a', flex: 1 }}>
          {title}
        </Text>
        <View style={{
          paddingHorizontal: 8,
          paddingVertical: 4,
          borderRadius: 12,
          backgroundColor: '#f1f5f9',
        }}>
          <Text style={{ fontSize: 10, fontWeight: '600', color: '#64748b' }}>
            TREND
          </Text>
        </View>
      </View>

      {/* Chart Content */}
      <View style={{ marginBottom: 16 }}>
        {data.map((item, index) => (
          <View key={index} style={{ marginBottom: 16 }}>
            {/* Label and Value */}
            <View style={{ 
              flexDirection: 'row', 
              justifyContent: 'space-between', 
              alignItems: 'center',
              marginBottom: 8 
            }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 14, fontWeight: '600', color: '#374151' }}>
                  {item.label}
                </Text>
                <Text style={{ fontSize: 12, color: '#6b7280', marginTop: 2 }}>
                  {item.description || ''}
                </Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={{ 
                  fontSize: 16, 
                  fontWeight: '700', 
                  color: getStatusColor(item.value, maxValue),
                  marginRight: 8
                }}>
                  {item.value}
                  {item.unit && (
                    <Text style={{ fontSize: 12, fontWeight: '500', color: '#6b7280' }}>
                      {item.unit}
                    </Text>
                  )}
                </Text>
                <MaterialIcons 
                  name={getStatusIcon(item.value, maxValue)} 
                  size={16} 
                  color={getStatusColor(item.value, maxValue)} 
                />
              </View>
            </View>

            {/* Progress Bar */}
            <View style={{
              height: 8,
              backgroundColor: '#f3f4f6',
              borderRadius: 4,
              overflow: 'hidden',
              position: 'relative',
            }}>
              <LinearGradient
                colors={[getBarColor(item.value, maxValue), getBarColor(item.value, maxValue) + '80']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={{
                  height: '100%',
                  width: `${(item.value / maxValue) * 100}%`,
                  borderRadius: 4,
                }}
              />
            </View>

            {/* Reference Range */}
            {item.reference && (
              <Text style={{ 
                fontSize: 11, 
                color: '#9ca3af', 
                marginTop: 4,
                fontStyle: 'italic'
              }}>
                Reference: {item.reference}
              </Text>
            )}
          </View>
        ))}
      </View>

      {/* Summary */}
      <View style={{
        backgroundColor: '#f8fafc',
        borderRadius: 12,
        padding: 12,
        borderLeftWidth: 4,
        borderLeftColor: '#6366f1',
      }}>
        <Text style={{ fontSize: 12, fontWeight: '600', color: '#374151', marginBottom: 4 }}>
          Summary
        </Text>
        <Text style={{ fontSize: 12, color: '#6b7280', lineHeight: 16 }}>
          {data.length} metrics analyzed • {data.filter(item => (item.value / maxValue) * 100 >= 80).length} in optimal range
        </Text>
      </View>
    </View>
  );
};

export default HealthTrendChart;
