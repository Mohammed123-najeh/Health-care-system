import React from 'react';
import { View, Text } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import Svg, { Circle, Text as SvgText, G } from 'react-native-svg';

const VitalsCard = ({ vitals }) => {
  if (!vitals || Object.keys(vitals).length === 0) {
    return null;
  }

  const getVitalColor = (vital, value) => {
    // BMI color coding
    if (vital === 'bmi') {
      if (value < 18.5) return '#3b82f6'; // Underweight - Blue
      if (value >= 18.5 && value < 25) return '#10b981'; // Normal - Green
      if (value >= 25 && value < 30) return '#f59e0b'; // Overweight - Orange
      return '#ef4444'; // Obese - Red
    }

    // Blood Pressure color coding
    if (vital === 'systolic' || vital === 'diastolic') {
      if (vital === 'systolic') {
        if (value < 120) return '#10b981'; // Normal
        if (value < 140) return '#f59e0b'; // Elevated
        return '#ef4444'; // High
      } else { // diastolic
        if (value < 80) return '#10b981'; // Normal
        if (value < 90) return '#f59e0b'; // Elevated
        return '#ef4444'; // High
      }
    }

    // Default color for other vitals
    return '#10b981';
  };

  const getVitalIcon = (vital) => {
    switch (vital) {
      case 'height': return 'straighten';
      case 'weight': return 'monitor-weight';
      case 'bmi': return 'fitness-center';
      case 'systolic': return 'favorite';
      case 'diastolic': return 'favorite-border';
      case 'temperature': return 'thermostat';
      case 'heart_rate': return 'favorite';
      case 'respiratory_rate': return 'air';
      default: return 'info';
    }
  };

  const getVitalUnit = (vital) => {
    switch (vital) {
      case 'height': return 'cm';
      case 'weight': return 'kg';
      case 'bmi': return 'kg/m²';
      case 'systolic':
      case 'diastolic': return 'mmHg';
      case 'temperature': return '°C';
      case 'heart_rate': return 'bpm';
      case 'respiratory_rate': return '/min';
      default: return '';
    }
  };

  const getVitalLabel = (vital) => {
    switch (vital) {
      case 'height': return 'Height';
      case 'weight': return 'Weight';
      case 'bmi': return 'BMI';
      case 'systolic': return 'Systolic BP';
      case 'diastolic': return 'Diastolic BP';
      case 'temperature': return 'Temperature';
      case 'heart_rate': return 'Heart Rate';
      case 'respiratory_rate': return 'Respiratory Rate';
      default: return vital;
    }
  };

  // Simple Gauge Component
  const SimpleGauge = ({ value, max, color, size = 80 }) => {
    const radius = (size - 20) / 2;
    const strokeWidth = 8;
    const circumference = 2 * Math.PI * radius;
    const progress = Math.min(value / max, 1);
    const strokeDasharray = circumference;
    const strokeDashoffset = circumference - (progress * circumference);

    return (
      <View style={{ alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={size} height={size}>
          {/* Background Circle */}
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="#f1f5f9"
            strokeWidth={strokeWidth}
            fill="none"
          />
          {/* Progress Circle */}
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={color}
            strokeWidth={strokeWidth}
            fill="none"
            strokeDasharray={strokeDasharray}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
          {/* Center Text */}
          <SvgText
            x={size / 2}
            y={size / 2 + 5}
            fontSize="14"
            fontWeight="bold"
            textAnchor="middle"
            fill="#0f172a"
          >
            {value}
          </SvgText>
        </Svg>
      </View>
    );
  };

  // Blood Pressure Gauge (Special case)
  const BloodPressureGauge = ({ systolic, diastolic, color }) => {
    return (
      <View style={{ alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ alignItems: 'center', marginRight: 20 }}>
            <View
              style={{
                width: 60,
                height: 60,
                borderRadius: 30,
                backgroundColor: color + '15',
                alignItems: 'center',
                justifyContent: 'center',
                borderWidth: 2,
                borderColor: color,
              }}
            >
              <Text style={{ fontSize: 16, fontWeight: '800', color: color }}>
                {systolic}
              </Text>
              <Text style={{ fontSize: 10, color: '#64748b' }}>
                systolic
              </Text>
            </View>
          </View>
          
          <Text style={{ fontSize: 24, color: '#64748b', marginHorizontal: 8 }}>
            /
          </Text>
          
          <View style={{ alignItems: 'center', marginLeft: 20 }}>
            <View
              style={{
                width: 60,
                height: 60,
                borderRadius: 30,
                backgroundColor: color + '15',
                alignItems: 'center',
                justifyContent: 'center',
                borderWidth: 2,
                borderColor: color,
              }}
            >
              <Text style={{ fontSize: 16, fontWeight: '800', color: color }}>
                {diastolic}
              </Text>
              <Text style={{ fontSize: 10, color: '#64748b' }}>
                diastolic
              </Text>
            </View>
          </View>
        </View>
      </View>
    );
  };

  const renderVital = (vital, value) => {
    if (value === null || value === undefined) return null;

    const color = getVitalColor(vital, value);
    const icon = getVitalIcon(vital);
    const unit = getVitalUnit(vital);
    const label = getVitalLabel(vital);

    return (
      <View
        key={vital}
        style={{
          backgroundColor: '#ffffff',
          borderRadius: 12,
          padding: 16,
          marginVertical: 6,
          marginHorizontal: 16,
          borderWidth: 1,
          borderColor: color + '20',
          shadowColor: color,
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.1,
          shadowRadius: 4,
          elevation: 3,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
          {/* Icon */}
          <View
            style={{
              width: 32,
              height: 32,
              borderRadius: 16,
              backgroundColor: color + '15',
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: 12,
            }}
          >
            <MaterialIcons name={icon} size={18} color={color} />
          </View>

          {/* Label and Value */}
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: '#0f172a', marginBottom: 2 }}>
              {label}
            </Text>
            <Text style={{ fontSize: 12, color: '#64748b' }}>
              Current measurement
            </Text>
          </View>

          {/* Value */}
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={{ fontSize: 18, fontWeight: '800', color: color }}>
              {value}
            </Text>
            {unit && (
              <Text style={{ fontSize: 12, color: '#64748b' }}>
                {unit}
              </Text>
            )}
          </View>
        </View>

        {/* Gauge Visualization */}
        <View style={{ alignItems: 'center' }}>
          {vital === 'systolic' || vital === 'diastolic' ? (
            // Special handling for blood pressure
            vitals.systolic && vitals.diastolic && (
              <BloodPressureGauge
                systolic={vitals.systolic}
                diastolic={vitals.diastolic}
                color={color}
              />
            )
          ) : (
            // Regular gauge for other vitals
            <SimpleGauge
              value={value}
              max={getMaxValueForVital(vital)}
              color={color}
            />
          )}
        </View>
      </View>
    );
  };

  const getMaxValueForVital = (vital) => {
    switch (vital) {
      case 'height': return 250; // cm
      case 'weight': return 200; // kg
      case 'bmi': return 50; // kg/m²
      case 'systolic': return 200; // mmHg
      case 'diastolic': return 120; // mmHg
      case 'temperature': return 45; // °C
      case 'heart_rate': return 200; // bpm
      case 'respiratory_rate': return 40; // /min
      default: return 100;
    }
  };

  // Special handling for blood pressure to avoid duplicate rendering
  const vitalsToRender = { ...vitals };
  if (vitals.systolic && vitals.diastolic) {
    delete vitalsToRender.diastolic; // Only render systolic, it will handle both
  }

  return (
    <View>
      <View style={{ paddingHorizontal: 16, marginBottom: 8 }}>
        <Text style={{ fontSize: 18, fontWeight: '700', color: '#0f172a' }}>
          Vitals
        </Text>
        <Text style={{ fontSize: 14, color: '#64748b', marginTop: 4 }}>
          Key health measurements
        </Text>
      </View>
      
      {Object.entries(vitalsToRender).map(([vital, value]) => 
        renderVital(vital, value)
      )}
    </View>
  );
};

export default VitalsCard;
