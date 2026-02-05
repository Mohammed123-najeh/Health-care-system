import React, { useState } from 'react';
import { View, Text, Pressable, Animated } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { LineChart } from 'react-native-chart-kit';
import { Dimensions } from 'react-native';

const screenWidth = Dimensions.get('window').width;

const TrendComparisonCard = ({ comparisons }) => {
  const [expandedItems, setExpandedItems] = useState({});

  if (!comparisons || comparisons.length === 0) {
    return null;
  }

  const toggleExpanded = (index) => {
    setExpandedItems(prev => ({
      ...prev,
      [index]: !prev[index]
    }));
  };

  const getDirectionIcon = (direction) => {
    switch (direction) {
      case 'up': return 'trending-up';
      case 'down': return 'trending-down';
      case 'stable': return 'trending-flat';
      default: return 'trending-flat';
    }
  };

  const getDirectionColor = (direction, analyte) => {
    // For some analytes, up is good (like HDL cholesterol), for others down is good
    const goodUpAnalytes = ['hdl_cholesterol', 'good_cholesterol'];
    const isGoodUp = goodUpAnalytes.some(good => analyte?.toLowerCase().includes(good));
    
    if (direction === 'stable') return '#6b7280'; // Gray for stable
    
    // For most analytes, up is concerning, down is good
    if (isGoodUp) {
      return direction === 'up' ? '#10b981' : '#ef4444'; // Green for up, red for down
    } else {
      return direction === 'up' ? '#ef4444' : '#10b981'; // Red for up, green for down
    }
  };

  const getDirectionText = (direction) => {
    switch (direction) {
      case 'up': return 'Increased';
      case 'down': return 'Decreased';
      case 'stable': return 'Stable';
      default: return 'No Change';
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric',
      year: '2-digit'
    });
  };

  const generateChartData = (comparison) => {
    if (!comparison.current || !comparison.previous) return null;

    const currentValue = parseFloat(comparison.current.value);
    const previousValue = parseFloat(comparison.previous.value);
    
    // Create simple line chart data
    const data = {
      labels: ['Previous', 'Current'],
      datasets: [
        {
          data: [previousValue, currentValue],
          color: (opacity = 1) => getDirectionColor(comparison.direction, comparison.analyte),
          strokeWidth: 3,
        },
      ],
    };

    return data;
  };

  const chartConfig = {
    backgroundColor: '#ffffff',
    backgroundGradientFrom: '#ffffff',
    backgroundGradientTo: '#ffffff',
    decimalPlaces: 1,
    color: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
    labelColor: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
    style: {
      borderRadius: 16,
    },
    propsForDots: {
      r: '6',
      strokeWidth: '2',
      stroke: '#ffffff',
    },
    propsForLabels: {
      fontSize: 12,
    },
  };

  const renderComparison = (comparison, index) => {
    const isExpanded = expandedItems[index];
    const directionIcon = getDirectionIcon(comparison.direction);
    const directionColor = getDirectionColor(comparison.direction, comparison.analyte);
    const directionText = getDirectionText(comparison.direction);
    const chartData = generateChartData(comparison);

    const changeAmount = comparison.current && comparison.previous 
      ? Math.abs(parseFloat(comparison.current.value) - parseFloat(comparison.previous.value))
      : 0;

    const changePercent = comparison.current && comparison.previous
      ? Math.abs(((parseFloat(comparison.current.value) - parseFloat(comparison.previous.value)) / parseFloat(comparison.previous.value)) * 100)
      : 0;

    return (
      <View
        key={index}
        style={{
          backgroundColor: '#ffffff',
          borderRadius: 12,
          marginVertical: 6,
          marginHorizontal: 16,
          borderWidth: 1,
          borderColor: directionColor + '20',
          shadowColor: directionColor,
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.1,
          shadowRadius: 4,
          elevation: 3,
        }}
      >
        <Pressable
          onPress={() => toggleExpanded(index)}
          style={({ pressed }) => [
            { padding: 16 },
            pressed && { opacity: 0.7 }
          ]}
        >
          {/* Header */}
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
            {/* Direction Icon */}
            <View
              style={{
                width: 32,
                height: 32,
                borderRadius: 16,
                backgroundColor: directionColor + '15',
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: 12,
              }}
            >
              <MaterialIcons name={directionIcon} size={18} color={directionColor} />
            </View>

            {/* Analyte Info */}
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 16, fontWeight: '700', color: '#0f172a', marginBottom: 2 }}>
                {comparison.analyte}
              </Text>
              <Text style={{ fontSize: 12, color: '#64748b' }}>
                {directionText} • {changePercent.toFixed(1)}% change
              </Text>
            </View>

            {/* Expand Icon */}
            <MaterialIcons
              name={isExpanded ? 'keyboard-arrow-up' : 'keyboard-arrow-down'}
              size={24}
              color="#64748b"
            />
          </View>

          {/* Quick Stats */}
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 }}>
            <View style={{ alignItems: 'center', flex: 1 }}>
              <Text style={{ fontSize: 12, color: '#64748b', marginBottom: 2 }}>
                Previous
              </Text>
              <Text style={{ fontSize: 16, fontWeight: '700', color: '#0f172a' }}>
                {comparison.previous?.value || 'N/A'}
              </Text>
              {comparison.previous?.date && (
                <Text style={{ fontSize: 10, color: '#64748b' }}>
                  {formatDate(comparison.previous.date)}
                </Text>
              )}
            </View>
            
            <View style={{ alignItems: 'center', flex: 1 }}>
              <Text style={{ fontSize: 12, color: '#64748b', marginBottom: 2 }}>
                Current
              </Text>
              <Text style={{ fontSize: 16, fontWeight: '700', color: directionColor }}>
                {comparison.current?.value || 'N/A'}
              </Text>
              {comparison.current?.date && (
                <Text style={{ fontSize: 10, color: '#64748b' }}>
                  {formatDate(comparison.current.date)}
                </Text>
              )}
            </View>
            
            <View style={{ alignItems: 'center', flex: 1 }}>
              <Text style={{ fontSize: 12, color: '#64748b', marginBottom: 2 }}>
                Change
              </Text>
              <Text style={{ fontSize: 16, fontWeight: '700', color: directionColor }}>
                {comparison.direction === 'up' ? '+' : comparison.direction === 'down' ? '-' : ''}{changeAmount.toFixed(1)}
              </Text>
              <Text style={{ fontSize: 10, color: '#64748b' }}>
                {comparison.current?.unit || ''}
              </Text>
            </View>
          </View>
        </Pressable>

        {/* Expanded Content */}
        <Animated.View
          style={{
            height: isExpanded ? 'auto' : 0,
            overflow: 'hidden',
          }}
        >
          <View style={{ paddingHorizontal: 16, paddingBottom: 16 }}>
            {/* Chart */}
            {chartData && (
              <View style={{ marginBottom: 16 }}>
                <Text style={{ fontSize: 14, fontWeight: '600', color: '#0f172a', marginBottom: 8 }}>
                  Trend Visualization
                </Text>
                <LineChart
                  data={chartData}
                  width={screenWidth - 64} // Account for padding
                  height={160}
                  chartConfig={chartConfig}
                  bezier
                  style={{
                    borderRadius: 16,
                    marginLeft: -16,
                  }}
                />
              </View>
            )}

            {/* Clinical Notes */}
            {comparison.clinical_note && (
              <View style={{ marginBottom: 12 }}>
                <Text style={{ fontSize: 14, fontWeight: '600', color: '#0f172a', marginBottom: 8 }}>
                  Clinical Notes
                </Text>
                <Text style={{ fontSize: 14, color: '#475569', lineHeight: 20 }}>
                  {comparison.clinical_note}
                </Text>
              </View>
            )}

            {/* Additional Details */}
            <View style={{ 
              backgroundColor: '#f8fafc', 
              borderRadius: 8, 
              padding: 12,
              borderLeftWidth: 4,
              borderLeftColor: directionColor,
            }}>
              <Text style={{ fontSize: 12, color: '#64748b', marginBottom: 4 }}>
                Interpretation
              </Text>
              <Text style={{ fontSize: 13, color: '#475569', fontWeight: '500' }}>
                This value has {directionText.toLowerCase()} from your previous measurement.
                {comparison.clinical_note ? ' Please discuss with your healthcare provider.' : ''}
              </Text>
            </View>
          </View>
        </Animated.View>
      </View>
    );
  };

  return (
    <View>
      <View style={{ paddingHorizontal: 16, marginBottom: 8 }}>
        <Text style={{ fontSize: 18, fontWeight: '700', color: '#0f172a' }}>
          Trend Comparisons
        </Text>
        <Text style={{ fontSize: 14, color: '#64748b', marginTop: 4 }}>
          Changes from previous measurements
        </Text>
      </View>
      
      {comparisons.map((comparison, index) => 
        renderComparison(comparison, index)
      )}
    </View>
  );
};

export default TrendComparisonCard;
