import React, { useState } from 'react';
import { View, Text, Pressable, Animated, Alert } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

const LabValueCard = ({ lab, onPress, onLongPress }) => {
  const [expanded, setExpanded] = useState(false);
  const animatedHeight = React.useRef(new Animated.Value(0)).current;

  const {
    name,
    simple_name,
    simple_explanation,
    value,
    unit,
    reference_range,
    flag,
    color = '#6b7280'
  } = lab;

  // Color coding based on flag
  const getStatusColor = (flag) => {
    switch (flag) {
      case 'normal': return '#10b981'; // Green
      case 'low':
      case 'high': return '#ef4444'; // Red
      case 'unknown': return '#6b7280'; // Gray
      default: return '#6b7280';
    }
  };

  const getStatusIcon = (flag) => {
    switch (flag) {
      case 'normal': return 'check-circle';
      case 'low': return 'trending-down';
      case 'high': return 'trending-up';
      case 'unknown': return 'help-outline';
      default: return 'help-outline';
    }
  };

  const getStatusText = (flag) => {
    switch (flag) {
      case 'normal': return 'Normal';
      case 'low': return 'Low';
      case 'high': return 'High';
      case 'unknown': return 'Unknown';
      default: return 'Unknown';
    }
  };

  const statusColor = getStatusColor(flag);
  const statusIcon = getStatusIcon(flag);
  const statusText = getStatusText(flag);

  // Parse reference range for visualization
  const parseReferenceRange = (range) => {
    if (!range) return { min: 0, max: 100, current: 50 };
    
    // Try to extract numbers from range like "3.5-5.0" or "10-20 mg/dL"
    const numbers = range.match(/[\d.]+/g);
    if (numbers && numbers.length >= 2) {
      const min = parseFloat(numbers[0]);
      const max = parseFloat(numbers[1]);
      const current = parseFloat(value) || 0;
      return { min, max, current };
    }
    
    return { min: 0, max: 100, current: 50 };
  };

  const { min, max, current } = parseReferenceRange(reference_range);
  const rangeWidth = max - min;
  const position = Math.max(0, Math.min(100, ((current - min) / rangeWidth) * 100));

  const toggleExpanded = () => {
    setExpanded(!expanded);
    Animated.timing(animatedHeight, {
      toValue: expanded ? 0 : 1,
      duration: 300,
      useNativeDriver: false,
    }).start();
  };

  const handleLongPress = () => {
    if (onLongPress) {
      onLongPress(lab);
    } else {
      // Default behavior: show alert to ask MedGemma
      Alert.alert(
        'Ask MedGemma?',
        `Would you like to ask MedGemma about "${lab.simple_name || lab.name}"?`,
        [
          { text: 'Cancel', style: 'cancel' },
          { 
            text: 'Ask MedGemma', 
            onPress: () => onLongPress?.(lab),
            style: 'default'
          },
        ]
      );
    }
  };

  return (
    <Pressable
      onPress={() => {
        toggleExpanded();
        onPress?.(lab);
      }}
      onLongPress={handleLongPress}
      style={({ pressed }) => [
        {
          backgroundColor: '#ffffff',
          borderRadius: 12,
          padding: 16,
          marginVertical: 6,
          marginHorizontal: 16,
          borderWidth: 1,
          borderColor: statusColor + '20',
          shadowColor: statusColor,
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.1,
          shadowRadius: 4,
          elevation: 3,
        },
        pressed && {
          transform: [{ scale: 0.98 }],
        },
      ]}
    >
      {/* Header */}
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
        {/* Status Icon */}
        <View
          style={{
            width: 32,
            height: 32,
            borderRadius: 16,
            backgroundColor: statusColor + '15',
            alignItems: 'center',
            justifyContent: 'center',
            marginRight: 12,
          }}
        >
          <MaterialIcons name={statusIcon} size={18} color={statusColor} />
        </View>

        {/* Lab Info */}
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 16, fontWeight: '700', color: '#0f172a', marginBottom: 2 }}>
            {simple_name || name}
          </Text>
          <Text style={{ fontSize: 12, color: '#64748b' }}>
            {statusText} • {reference_range}
          </Text>
        </View>

        {/* Value */}
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={{ fontSize: 18, fontWeight: '800', color: statusColor }}>
            {value}
          </Text>
          {unit && (
            <Text style={{ fontSize: 12, color: '#64748b' }}>
              {unit}
            </Text>
          )}
        </View>
      </View>

      {/* Range Visualization */}
      <View style={{ marginBottom: 12 }}>
        <View
          style={{
            height: 8,
            backgroundColor: '#f1f5f9',
            borderRadius: 4,
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          {/* Range Background */}
          <View
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: 0,
              bottom: 0,
              backgroundColor: statusColor + '20',
              borderRadius: 4,
            }}
          />

          {/* Current Value Indicator */}
          <View
            style={{
              position: 'absolute',
              left: `${position}%`,
              top: -4,
              width: 16,
              height: 16,
              borderRadius: 8,
              backgroundColor: statusColor,
              borderWidth: 3,
              borderColor: '#ffffff',
              shadowColor: statusColor,
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.3,
              shadowRadius: 4,
              elevation: 4,
            }}
          />

          {/* Range Labels */}
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 12 }}>
            <Text style={{ fontSize: 10, color: '#64748b' }}>
              {min}
            </Text>
            <Text style={{ fontSize: 10, color: '#64748b' }}>
              {max}
            </Text>
          </View>
        </View>
      </View>

      {/* Expandable Content */}
      <Animated.View
        style={{
          height: animatedHeight.interpolate({
            inputRange: [0, 1],
            outputRange: [0, 80],
          }),
          overflow: 'hidden',
        }}
      >
        {simple_explanation && (
          <View style={{ paddingTop: 12, borderTopWidth: 1, borderTopColor: '#f1f5f9' }}>
            <Text style={{ fontSize: 14, color: '#475569', lineHeight: 20 }}>
              {simple_explanation}
            </Text>
          </View>
        )}
      </Animated.View>

      {/* Expand/Collapse Indicator */}
      <View style={{ alignItems: 'center', marginTop: 8 }}>
        <MaterialIcons
          name={expanded ? 'keyboard-arrow-up' : 'keyboard-arrow-down'}
          size={20}
          color="#64748b"
        />
      </View>
    </Pressable>
  );
};

export default LabValueCard;
