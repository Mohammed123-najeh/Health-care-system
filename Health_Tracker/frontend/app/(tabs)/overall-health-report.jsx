import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  SafeAreaView,
  ScrollView,
  Pressable,
  ActivityIndicator,
  Animated,
  Dimensions,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import labReportService from '../services/labReportService';
import Sidebar from '../components/Sidebar';

const { width } = Dimensions.get('window');

// Utility functions
const hexToRgba = (hex, alpha = 1) => {
  const clean = hex.replace('#', '');
  const bigint = parseInt(clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean, 16);
  const r = (bigint >> 16) & 255;
  const g = (bigint >> 8) & 255;
  const b = bigint & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

const shadowStyle = (color = '#000', elevation = 8, opacity = 0.12, radius = 16, offsetY = 8) => ({
  shadowColor: color,
  shadowOffset: { width: 0, height: offsetY },
  shadowOpacity: opacity,
  shadowRadius: radius,
  elevation,
});

export default function OverallHealthReport() {
  const { t, i18n } = useTranslation();
  const insets = useSafeAreaInsets();
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [loading, setLoading] = useState(true);
  const [healthData, setHealthData] = useState(null);
  const [error, setError] = useState(null);

  // Animation refs
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;

  useEffect(() => {
    loadHealthAnalysis();

    // Animate on mount
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }),
      Animated.spring(slideAnim, {
        toValue: 0,
        tension: 80,
        friction: 10,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const loadHealthAnalysis = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await labReportService.getOverallHealthAnalysis(i18n.language || 'en');
      
      if (response.status === 'success') {
        setHealthData(response.data);
      } else {
        throw new Error(response.message || 'Failed to generate health analysis');
      }
    } catch (error) {
      console.error('Failed to load health analysis:', error);
      setError(error.message || 'Failed to load health analysis. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const getHealthScoreColor = (score) => {
    if (!score) return '#94a3b8';
    const num = parseInt(score);
    if (num >= 80) return '#10b981';
    if (num >= 60) return '#f59e0b';
    return '#ef4444';
  };

  const renderSectionCard = (title, icon, iconColor, children, gradientColors = null) => {
    const cardBg = gradientColors ? undefined : '#ffffff';
    
    return (
      <Animated.View
        style={{
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }],
          marginBottom: 20,
        }}
      >
        {gradientColors ? (
          <LinearGradient
            colors={gradientColors}
            style={{
              borderRadius: 20,
              padding: 20,
              borderWidth: 1.5,
              borderColor: hexToRgba(iconColor, 0.3),
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
              <View style={{
                width: 48,
                height: 48,
                borderRadius: 12,
                backgroundColor: hexToRgba(iconColor, 0.2),
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: 14,
              }}>
                <MaterialIcons name={icon} size={24} color={iconColor} />
              </View>
              <Text style={{ fontSize: 20, fontWeight: '800', color: '#1e293b', letterSpacing: -0.3, flex: 1 }}>
                {title}
              </Text>
            </View>
            {children}
          </LinearGradient>
        ) : (
          <View style={{
            backgroundColor: cardBg,
            borderRadius: 20,
            padding: 20,
            borderWidth: 1.5,
            borderColor: '#e2e8f0',
            ...shadowStyle('#000', 4, 0.1, 12, 4),
          }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
              <View style={{
                width: 48,
                height: 48,
                borderRadius: 12,
                backgroundColor: hexToRgba(iconColor, 0.15),
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: 14,
              }}>
                <MaterialIcons name={icon} size={24} color={iconColor} />
              </View>
              <Text style={{ fontSize: 20, fontWeight: '800', color: '#1e293b', letterSpacing: -0.3, flex: 1 }}>
                {title}
              </Text>
            </View>
            {children}
          </View>
        )}
      </Animated.View>
    );
  };

  const renderListItems = (items, color = '#64748b', showBullets = true) => {
    if (!items || !Array.isArray(items) || items.length === 0) {
      return (
        <Text style={{ fontSize: 14, color: '#94a3b8', fontStyle: 'italic', paddingLeft: 8 }}>
          No information available
        </Text>
      );
    }

    return items.map((item, index) => {
      const text = typeof item === 'string' ? item : (item.text || item.recommendation || JSON.stringify(item));
      return (
        <View key={index} style={{ flexDirection: 'row', alignItems: 'flex-start', marginBottom: 12 }}>
          {showBullets && (
            <View style={{
              width: 6,
              height: 6,
              borderRadius: 3,
              backgroundColor: color,
              marginTop: 8,
              marginRight: 12,
            }} />
          )}
          <Text style={{ fontSize: 15, color: color, lineHeight: 22, flex: 1, fontWeight: '500' }}>
            {text}
          </Text>
        </View>
      );
    });
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#ffffff' }}>
      {/* Modern Background */}
      <View style={{ position: 'absolute', inset: 0 }}>
        <LinearGradient 
          colors={['#f0f9ff', '#e0e7ff', '#fdf4ff']} 
          start={{ x: 0, y: 0 }} 
          end={{ x: 1, y: 1 }} 
          style={{ flex: 1 }} 
        />
        <LinearGradient 
          colors={['rgba(139, 92, 246, 0.1)', 'rgba(59, 130, 246, 0.05)']} 
          style={{ 
            position: 'absolute', 
            width: 280, 
            height: 280, 
            borderRadius: 140, 
            top: -80, 
            right: -80,
          }} 
        />
        <LinearGradient 
          colors={['rgba(59, 130, 246, 0.08)', 'rgba(236, 72, 153, 0.05)']} 
          style={{ 
            position: 'absolute', 
            width: 300, 
            height: 300, 
            borderRadius: 150, 
            bottom: -100, 
            left: -100,
          }} 
        />
      </View>

      {/* Header */}
      <Animated.View 
        style={{ 
          opacity: fadeAnim,
          paddingHorizontal: 24, 
          paddingTop: Math.max(insets.top, 12), 
          paddingBottom: 20,
        }}
      >
        <View style={{ 
          flexDirection: 'row', 
          alignItems: 'center', 
          justifyContent: 'space-between',
          minHeight: 44,
        }}>
          <Pressable
            onPress={() => setSidebarVisible(true)}
            style={({ pressed }) => [
              {
                minWidth: 48,
                height: 48,
                paddingHorizontal: 14,
                borderRadius: 12,
                backgroundColor: '#ffffff',
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: 12,
                borderWidth: 1,
                borderColor: '#e2e8f0',
              },
              shadowStyle('#000', 4, 0.1, 8, 2),
              { transform: [{ scale: pressed ? 0.96 : 1 }] },
            ]}
          >
            <MaterialIcons name="menu" size={24} color="#475569" />
          </Pressable>
          
          <View style={{ flex: 1, justifyContent: 'center', paddingLeft: 4 }}>
            <Text style={{ fontSize: 24, fontWeight: '800', color: '#1e293b', letterSpacing: -0.3, lineHeight: 28, marginBottom: 2 }}>
              Overall Health Report
            </Text>
            <Text style={{ fontSize: 13, color: '#64748b', fontWeight: '500', lineHeight: 16 }}>
              Comprehensive analysis from all your reports
            </Text>
          </View>

          <Pressable
            onPress={() => router.replace('/(tabs)/reports')}
            style={({ pressed }) => [
              {
                minWidth: 48,
                height: 48,
                paddingHorizontal: 14,
                borderRadius: 12,
                backgroundColor: '#ffffff',
                alignItems: 'center',
                justifyContent: 'center',
                borderWidth: 1,
                borderColor: '#e2e8f0',
              },
              shadowStyle('#000', 4, 0.1, 8, 2),
              { transform: [{ scale: pressed ? 0.96 : 1 }] },
            ]}
          >
            <MaterialIcons name="arrow-back" size={24} color="#475569" />
          </Pressable>
        </View>
      </Animated.View>

      {/* Content */}
      <Animated.ScrollView 
        style={{ flex: 1, paddingHorizontal: 24 }}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 32 }}
      >
        {loading ? (
          <View style={{ alignItems: 'center', paddingVertical: 64 }}>
            <ActivityIndicator size="large" color="#8b5cf6" />
            <Text style={{ fontSize: 16, color: '#64748b', marginTop: 20, fontWeight: '600' }}>
              Analyzing all your reports...
            </Text>
            <Text style={{ fontSize: 14, color: '#94a3b8', marginTop: 8, textAlign: 'center' }}>
              This may take a few moments
            </Text>
          </View>
        ) : error ? (
          <View style={{ alignItems: 'center', paddingVertical: 48 }}>
            <View style={{
              width: 80,
              height: 80,
              borderRadius: 40,
              backgroundColor: '#fee2e2',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 20,
            }}>
              <MaterialIcons name="error-outline" size={40} color="#ef4444" />
            </View>
            <Text style={{ fontSize: 18, fontWeight: '700', color: '#1e293b', marginBottom: 12, textAlign: 'center' }}>
              Unable to Generate Report
            </Text>
            <Text style={{ fontSize: 14, color: '#64748b', textAlign: 'center', marginBottom: 24, paddingHorizontal: 20 }}>
              {error}
            </Text>
            <Pressable
              onPress={loadHealthAnalysis}
              style={({ pressed }) => [
                {
                  backgroundColor: '#8b5cf6',
                  paddingHorizontal: 24,
                  paddingVertical: 14,
                  borderRadius: 12,
                },
                shadowStyle('#8b5cf6', 6, 0.3, 12, 3),
                { transform: [{ scale: pressed ? 0.96 : 1 }] },
              ]}
            >
              <Text style={{ fontSize: 15, fontWeight: '700', color: '#ffffff' }}>
                Try Again
              </Text>
            </Pressable>
          </View>
        ) : healthData?.analysis ? (
          <>
            {/* Health Score Card */}
            {healthData.analysis.health_score && (
              <Animated.View style={{ opacity: fadeAnim, marginBottom: 20 }}>
                <LinearGradient
                  colors={['#8b5cf6', '#a78bfa', '#c084fc']}
                  style={{
                    borderRadius: 24,
                    padding: 24,
                    alignItems: 'center',
                  }}
                >
                  <Text style={{ fontSize: 14, fontWeight: '700', color: '#ffffff', opacity: 0.9, marginBottom: 12, textTransform: 'uppercase', letterSpacing: 1 }}>
                    Your Health Score
                  </Text>
                  <View style={{
                    width: 120,
                    height: 120,
                    borderRadius: 60,
                    backgroundColor: 'rgba(255, 255, 255, 0.2)',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: 16,
                    borderWidth: 4,
                    borderColor: 'rgba(255, 255, 255, 0.3)',
                  }}>
                    <Text style={{ fontSize: 48, fontWeight: '800', color: '#ffffff' }}>
                      {healthData.analysis.health_score}
                    </Text>
                  </View>
                  <Text style={{ fontSize: 18, fontWeight: '700', color: '#ffffff', textAlign: 'center' }}>
                    {healthData.analysis.overall_health_status || 'Health Assessment'}
                  </Text>
                </LinearGradient>
              </Animated.View>
            )}

            {/* Overall Health Status */}
            {healthData.analysis.overall_health_status && !healthData.analysis.health_score && (
              renderSectionCard(
                'Overall Health Status',
                'health-and-safety',
                '#8b5cf6',
                <Text style={{ fontSize: 16, color: '#475569', lineHeight: 24, fontWeight: '500' }}>
                  {healthData.analysis.overall_health_status}
                </Text>
              )
            )}

            {/* Areas to Care About */}
            {renderSectionCard(
              'Areas That Need Attention',
              'warning',
              '#f59e0b',
              renderListItems(healthData.analysis.areas_to_care_about, '#f59e0b'),
              ['#fffbeb', '#ffffff']
            )}

            {/* Key Concerns */}
            {renderSectionCard(
              'Key Concerns',
              'error-outline',
              '#ef4444',
              renderListItems(healthData.analysis.key_concerns, '#dc2626'),
              ['#fef2f2', '#ffffff']
            )}

            {/* Positive Aspects */}
            {renderSectionCard(
              'Positive Aspects',
              'check-circle',
              '#10b981',
              renderListItems(healthData.analysis.positive_aspects, '#059669'),
              ['#f0fdf4', '#ffffff']
            )}

            {/* Recommendations */}
            {renderSectionCard(
              'Health Recommendations',
              'lightbulb',
              '#6366f1',
              renderListItems(healthData.analysis.recommendations, '#475569')
            )}

            {/* Foods to Avoid */}
            {renderSectionCard(
              'Foods to Avoid',
              'block',
              '#ef4444',
              renderListItems(healthData.analysis.foods_to_avoid, '#dc2626')
            )}

            {/* Foods to Eat */}
            {renderSectionCard(
              'Beneficial Foods',
              'restaurant',
              '#10b981',
              renderListItems(healthData.analysis.foods_to_eat, '#059669')
            )}

            {/* General Health Advice */}
            {renderSectionCard(
              'General Health Advice',
              'favorite',
              '#ec4899',
              renderListItems(healthData.analysis.general_health_advice, '#475569')
            )}

            {/* Next Steps */}
            {renderSectionCard(
              'Recommended Next Steps',
              'directions',
              '#06b6d4',
              renderListItems(healthData.analysis.next_steps, '#0891b2')
            )}

            {/* Footer Info */}
            <Animated.View style={{ opacity: fadeAnim, marginTop: 8 }}>
              <View style={{
                backgroundColor: '#f8fafc',
                borderRadius: 16,
                padding: 16,
                borderWidth: 1,
                borderColor: '#e2e8f0',
              }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                  <MaterialIcons name="info" size={18} color="#64748b" />
                  <Text style={{ fontSize: 13, fontWeight: '700', color: '#475569', marginLeft: 8 }}>
                    Analysis Information
                  </Text>
                </View>
                <Text style={{ fontSize: 12, color: '#64748b', lineHeight: 18 }}>
                  Based on analysis of {healthData.reports_analyzed} report(s) • Generated on {new Date(healthData.analysis_date).toLocaleDateString()}
                </Text>
                <Text style={{ fontSize: 12, color: '#94a3b8', lineHeight: 18, marginTop: 8, fontStyle: 'italic' }}>
                  This analysis is for informational purposes only. Please consult with a healthcare professional for medical advice.
                </Text>
              </View>
            </Animated.View>
          </>
        ) : null}
      </Animated.ScrollView>

      {/* Sidebar */}
      <Sidebar
        visible={sidebarVisible}
        onClose={() => setSidebarVisible(false)}
        currentScreen="/(tabs)/overall-health-report"
      />
    </SafeAreaView>
  );
}
