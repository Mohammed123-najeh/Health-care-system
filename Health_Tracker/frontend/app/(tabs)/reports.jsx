import React, { useEffect, useState, useRef } from 'react';
import { 
  View, 
  Text, 
  SafeAreaView, 
  ScrollView, 
  Pressable, 
  RefreshControl,
  Alert,
  ActivityIndicator,
  Animated,
  Dimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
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

// Modern Report Card Component - Clean Redesign
const ReportCard = ({ report, index, onPress, onDelete, formatDate, getStatusColor, getStatusText }) => {
  const cardScale = useRef(new Animated.Value(0.95)).current;
  const cardOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(cardScale, {
        toValue: 1,
        delay: index * 100,
        tension: 100,
        friction: 8,
        useNativeDriver: true,
      }),
      Animated.timing(cardOpacity, {
        toValue: 1,
        delay: index * 100,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const statusColor = getStatusColor(report.status || 'pending');
  const isActive = (report.status || '') === 'completed';

  return (
    <Animated.View
      style={{
        opacity: cardOpacity,
        transform: [{ scale: cardScale }],
      }}
    >
      <Pressable
        onPress={() => onPress(report)}
        style={({ pressed }) => [
          {
            backgroundColor: '#ffffff',
            borderRadius: 24,
            marginBottom: 16,
            borderWidth: 1,
            borderColor: '#e2e8f0',
            overflow: 'hidden',
          },
          shadowStyle('#000', 4, 0.06, 12, 4),
          { transform: [{ scale: pressed ? 0.99 : 1 }] },
        ]}
      >
        {/* Status indicator bar */}
        {isActive && (
          <View style={{
            height: 4,
            backgroundColor: statusColor,
            width: '100%',
          }} />
        )}
        
        <View style={{ padding: 20 }}>
          {/* Header Row */}
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 16 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
              <View style={{
                width: 48,
                height: 48,
                borderRadius: 12,
                backgroundColor: hexToRgba(statusColor, 0.1),
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: 12,
              }}>
                <MaterialIcons name="assignment" size={24} color={statusColor} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 16, fontWeight: '700', color: '#0f172a', marginBottom: 6 }}>
                  Lab Report
                </Text>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <MaterialIcons name="schedule" size={14} color="#94a3b8" />
                  <Text style={{ fontSize: 12, color: '#64748b', marginLeft: 4, fontWeight: '500' }}>
                    {formatDate(report.created_at)}
                  </Text>
                </View>
              </View>
            </View>
            
            {/* Status Badge */}
            <View style={{
              paddingHorizontal: 10,
              paddingVertical: 5,
              borderRadius: 8,
              backgroundColor: hexToRgba(statusColor, 0.1),
            }}>
              <Text style={{ fontSize: 10, fontWeight: '700', color: statusColor, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                {getStatusText(report.status)}
              </Text>
            </View>
          </View>

          {/* File Info - Clean Chip */}
          <View style={{
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: '#f8fafc',
            paddingVertical: 8,
            paddingHorizontal: 12,
            borderRadius: 8,
            marginBottom: report.simplified_summary ? 16 : 0,
          }}>
            <MaterialIcons name="description" size={16} color="#64748b" />
            <Text style={{ fontSize: 11, color: '#475569', marginLeft: 8, fontWeight: '600' }}>
              {(report.file_type || 'PDF').toUpperCase()} • {report.file_size_formatted || (report.file_size ? labReportService.formatFileSize(report.file_size) : 'N/A')}
            </Text>
          </View>

          {/* Summary Preview - Clean Design */}
          {report.simplified_summary && (
            <View style={{
              backgroundColor: '#f0fdf4',
              borderRadius: 12,
              padding: 12,
              borderWidth: 1,
              borderColor: '#dcfce7',
              marginBottom: 16,
            }}>
              <Text style={{ fontSize: 11, fontWeight: '700', color: '#15803d', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                Summary
              </Text>
              <Text style={{ fontSize: 13, color: '#166534', lineHeight: 20, fontWeight: '500' }} numberOfLines={2}>
                {report.simplified_summary}
              </Text>
            </View>
          )}

          {/* Actions - Minimal Design */}
          <View style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'flex-end',
            paddingTop: 16,
            borderTopWidth: 1,
            borderTopColor: '#f1f5f9',
            gap: 8,
          }}>
            <Pressable
              onPress={() => onPress(report)}
              style={({ pressed }) => [
                {
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingHorizontal: 16,
                  paddingVertical: 8,
                  borderRadius: 8,
                  backgroundColor: '#f0f9ff',
                },
                { transform: [{ scale: pressed ? 0.96 : 1 }] },
              ]}
            >
              <MaterialIcons name="visibility" size={16} color="#0284c7" />
              <Text style={{ fontSize: 12, fontWeight: '600', color: '#0284c7', marginLeft: 6 }}>
                View
              </Text>
            </Pressable>
            
            <Pressable
              onPress={(e) => {
                e.stopPropagation();
                onDelete(report.id, 'Lab Report');
              }}
              style={({ pressed }) => [
                {
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingHorizontal: 16,
                  paddingVertical: 8,
                  borderRadius: 8,
                  backgroundColor: '#fef2f2',
                },
                { transform: [{ scale: pressed ? 0.96 : 1 }] },
              ]}
            >
              <MaterialIcons name="delete-outline" size={16} color="#dc2626" />
              <Text style={{ fontSize: 12, fontWeight: '600', color: '#dc2626', marginLeft: 6 }}>
                Delete
              </Text>
            </Pressable>
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
};

export default function Reports() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [stats, setStats] = useState(null);
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [totalReports, setTotalReports] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  const REPORTS_PER_PAGE = 6;

  // Animation refs
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const statsScaleAnim = useRef(new Animated.Value(0.9)).current;

  useEffect(() => {
    loadReports(1, true);
    loadStats();
    
    // Animate on mount
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }),
      Animated.spring(statsScaleAnim, {
        toValue: 1,
        delay: 200,
        tension: 80,
        friction: 8,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const loadReports = async (page = 1, reset = false) => {
    try {
      if (reset) {
        setLoading(true);
        setReports([]);
      } else {
        setLoadingMore(true);
      }

      const response = await labReportService.getUserReports({
        page: page,
        per_page: REPORTS_PER_PAGE
      });

      if (response.status === 'success') {
        const newReports = response.data.reports;
        const pagination = response.data.pagination;

        if (reset) {
          setReports(newReports);
        } else {
          setReports(prevReports => [...prevReports, ...newReports]);
        }

        setCurrentPage(pagination.current_page);
        setLastPage(pagination.last_page);
        setTotalReports(pagination.total);
      }
    } catch (error) {
      console.error('Failed to load reports:', error);
      Alert.alert('Error', 'Failed to load reports');
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  const loadStats = async () => {
    try {
      const response = await labReportService.getStats();
      if (response.status === 'success') {
        setStats(response.data);
      }
    } catch (error) {
      console.error('Failed to load stats:', error);
    }
  };

  const loadMoreReports = () => {
    if (currentPage < lastPage && !loadingMore) {
      loadReports(currentPage + 1, false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    setCurrentPage(1);
    await Promise.all([loadReports(1, true), loadStats()]);
    setRefreshing(false);
  };

  const toggleSidebar = () => {
    setSidebarVisible(!sidebarVisible);
  };

  const handleUploadReport = () => {
    router.push('/(tabs)/upload-report');
  };

  const handleReportPress = (report) => {
    router.push(`/(tabs)/report-detail?id=${report.id}`);
  };

  const handleOverallHealthAnalysis = () => {
    router.push('/(tabs)/overall-health-report');
  };

  const handleDeleteReport = (reportId, reportTitle) => {
    Alert.alert(
      'Delete Report',
      `Are you sure you want to delete "${reportTitle}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await labReportService.deleteReport(reportId);
              setCurrentPage(1);
              await loadReports(1, true);
              await loadStats();
              Alert.alert('Success', 'Report deleted successfully');
            } catch (error) {
              Alert.alert('Error', 'Failed to delete report');
            }
          }
        }
      ]
    );
  };

  const getStatusColor = (status) => {
    return labReportService.getStatusColor(status);
  };

  const getStatusText = (status) => {
    return labReportService.getStatusText(status);
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return 'N/A';
      return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
    } catch (error) {
      return 'N/A';
    }
  };

  const renderEmptyState = () => (
    <Animated.View style={{ opacity: fadeAnim, alignItems: 'center', paddingVertical: 48 }}>
      <LinearGradient
        colors={['#ede9fe', '#f3e8ff']}
        style={{
          width: 120,
          height: 120,
          borderRadius: 60,
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 24,
        }}
      >
        <MaterialIcons name="assignment" size={56} color="#8b5cf6" />
      </LinearGradient>
      <Text style={{ fontSize: 22, fontWeight: '800', color: '#1e293b', marginBottom: 8, letterSpacing: -0.5 }}>
        {t('reports.noReports')}
      </Text>
      <Text style={{ fontSize: 15, color: '#64748b', textAlign: 'center', marginBottom: 32, paddingHorizontal: 32, lineHeight: 22 }}>
        {t('reports.uploadFirstReport')}
      </Text>
      <Pressable
        onPress={handleUploadReport}
        style={({ pressed }) => [
          {
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: 28,
            paddingVertical: 16,
            borderRadius: 16,
            backgroundColor: '#6366f1',
          },
          shadowStyle('#6366f1', 8, 0.3, 16, 4),
          { transform: [{ scale: pressed ? 0.96 : 1 }] },
        ]}
      >
        <MaterialIcons name="add-circle" size={24} color="white" />
        <Text style={{ fontSize: 16, fontWeight: '700', color: 'white', marginLeft: 10 }}>
          {t('reports.uploadReport')}
        </Text>
      </Pressable>
    </Animated.View>
  );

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
          minHeight: 44, // Ensure consistent height for proper centering
        }}>
          <Pressable
            onPress={toggleSidebar}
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
              {t('reports.title')}
            </Text>
            <Text style={{ fontSize: 13, color: '#64748b', fontWeight: '500', lineHeight: 16 }}>
              {totalReports > 0 
                ? `${t('reports.showing')} ${reports.length} ${t('reports.of')} ${totalReports} ${t('reports.totalReports')}` 
                : t('reports.subtitle')}
            </Text>
          </View>

          <Pressable
            onPress={handleUploadReport}
            style={({ pressed }) => [
              {
                minWidth: 48,
                height: 48,
                paddingHorizontal: 14,
                borderRadius: 12,
                backgroundColor: '#6366f1',
                alignItems: 'center',
                justifyContent: 'center',
                borderWidth: 1,
                borderColor: '#4f46e5',
              },
              shadowStyle('#6366f1', 6, 0.3, 12, 3),
              { transform: [{ scale: pressed ? 0.96 : 1 }] },
            ]}
          >
            <MaterialIcons name="add" size={24} color="white" />
          </Pressable>
        </View>
      </Animated.View>

      {/* Enhanced Stats Cards */}
      {stats && (
        <Animated.View 
          style={{ 
            opacity: fadeAnim,
            transform: [{ scale: statsScaleAnim }],
            paddingHorizontal: 24, 
            marginBottom: 24,
          }}
        >
          <View style={{ flexDirection: 'row', gap: 12 }}>
            {/* Total Reports */}
            <LinearGradient
              colors={['#ffffff', '#f8fafc']}
              style={{
                flex: 1,
                borderRadius: 20,
                padding: 18,
                borderWidth: 1.5,
                borderColor: '#e2e8f0',
              }}
            >
              <View style={{ marginBottom: 10 }}>
                <View style={{
                  width: 40,
                  height: 40,
                  borderRadius: 12,
                  backgroundColor: '#dbeafe',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 8,
                }}>
                  <MaterialIcons name="assignment" size={20} color="#3b82f6" />
                </View>
                <Text style={{ fontSize: 11, fontWeight: '700', color: '#64748b', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                  {t('reports.total')}
                </Text>
              </View>
              <Text style={{ fontSize: 28, fontWeight: '800', color: '#1e293b', letterSpacing: -1 }}>
                {stats.total_reports}
              </Text>
            </LinearGradient>

            {/* Completed */}
            <LinearGradient
              colors={['#ffffff', '#f0fdf4']}
              style={{
                flex: 1,
                borderRadius: 20,
                padding: 18,
                borderWidth: 1.5,
                borderColor: '#bbf7d0',
              }}
            >
              <View style={{ marginBottom: 10 }}>
                <View style={{
                  width: 40,
                  height: 40,
                  borderRadius: 12,
                  backgroundColor: '#d1fae5',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 8,
                }}>
                  <MaterialIcons name="check-circle" size={20} color="#10b981" />
                </View>
                <Text style={{ fontSize: 11, fontWeight: '700', color: '#64748b', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                  {t('reports.completed')}
                </Text>
              </View>
              <Text style={{ fontSize: 28, fontWeight: '800', color: '#1e293b', letterSpacing: -1 }}>
                {stats.completed_reports}
              </Text>
            </LinearGradient>

            {/* Pending */}
            <LinearGradient
              colors={['#ffffff', '#fffbeb']}
              style={{
                flex: 1,
                borderRadius: 20,
                padding: 18,
                borderWidth: 1.5,
                borderColor: '#fde68a',
              }}
            >
              <View style={{ marginBottom: 10 }}>
                <View style={{
                  width: 40,
                  height: 40,
                  borderRadius: 12,
                  backgroundColor: '#fef3c7',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 8,
                }}>
                  <MaterialIcons name="schedule" size={20} color="#f59e0b" />
                </View>
                <Text style={{ fontSize: 11, fontWeight: '700', color: '#64748b', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                  {t('reports.pending')}
                </Text>
              </View>
              <Text style={{ fontSize: 28, fontWeight: '800', color: '#1e293b', letterSpacing: -1 }}>
                {stats.pending_reports + stats.analyzing_reports}
              </Text>
            </LinearGradient>
          </View>
        </Animated.View>
      )}

      {/* Overall Health Analysis Button */}
      {stats && stats.completed_reports > 0 && (
        <Animated.View style={{ opacity: fadeAnim, paddingHorizontal: 24, marginBottom: 20 }}>
          <View style={{ position: 'relative' }}>
            {/* Decorative background glow */}
            <View
              style={{
                position: 'absolute',
                top: -8,
                left: -8,
                right: -8,
                bottom: -8,
                borderRadius: 20,
                backgroundColor: hexToRgba('#10b981', 0.12),
                blur: 20,
              }}
            />
            
            <Pressable
              onPress={handleOverallHealthAnalysis}
              style={({ pressed }) => [
                {
                  borderRadius: 32,
                  overflow: 'hidden',
                  minHeight: 56,
                  borderWidth: 2,
                  borderColor: '#ffffff',
                },
                shadowStyle('#10b981', 10, 0.35, 20, 5),
                { 
                  opacity: pressed ? 0.95 : 1,
                  transform: [{ scale: pressed ? 0.98 : 1 }] 
                },
              ]}
            >
              <LinearGradient
                colors={['#10b981', '#059669', '#047857', '#065f46']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={{
                  paddingVertical: 14,
                  paddingHorizontal: 20,
                  alignItems: 'center',
                  justifyContent: 'center',
                  minHeight: 56,
                  position: 'relative',
                }}
              >
                {/* Subtle overlay pattern */}
                <View
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    backgroundColor: hexToRgba('#ffffff', 0.08),
                  }}
                />
                
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', position: 'relative', zIndex: 1 }}>
                  {/* Icon with background circle */}
                  <View
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 18,
                      backgroundColor: hexToRgba('#ffffff', 0.25),
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginRight: 10,
                      borderWidth: 2,
                      borderColor: hexToRgba('#ffffff', 0.4),
                    }}
                  >
                    <MaterialIcons name="health-and-safety" size={20} color="#ffffff" />
                  </View>
                  
                  <View style={{ flex: 1, alignItems: 'center' }}>
                    <Text style={{ fontSize: 16, fontWeight: '800', color: '#ffffff', letterSpacing: 0.3, marginBottom: 1 }}>
                      Overall Health Analysis
                    </Text>
                    <Text style={{ fontSize: 11, fontWeight: '500', color: hexToRgba('#ffffff', 0.9), letterSpacing: 0.2 }}>
                      Comprehensive insights from all reports
                    </Text>
                  </View>
                  
                  {/* Arrow indicator */}
                  <View
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: 14,
                      backgroundColor: hexToRgba('#ffffff', 0.2),
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginLeft: 10,
                    }}
                  >
                    <MaterialIcons name="arrow-forward" size={18} color="#ffffff" />
                  </View>
                </View>
              </LinearGradient>
            </Pressable>
          </View>
        </Animated.View>
      )}

      {/* Reports List */}
      <Animated.ScrollView 
        style={{ flex: 1, paddingHorizontal: 24 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl 
            refreshing={refreshing} 
            onRefresh={onRefresh}
            tintColor="#6366f1"
            colors={['#6366f1']}
          />
        }
        contentContainerStyle={{ paddingBottom: 32 }}
      >
        {loading ? (
          <View style={{ alignItems: 'center', paddingVertical: 64 }}>
            <ActivityIndicator size="large" color="#6366f1" />
            <Text style={{ fontSize: 15, color: '#64748b', marginTop: 16, fontWeight: '500' }}>
              {t('common.loading')}
            </Text>
          </View>
        ) : reports.length === 0 ? (
          renderEmptyState()
        ) : (
          <>
            {reports.map((report, index) => (
              <ReportCard 
                key={report.id} 
                report={report} 
                index={index}
                onPress={handleReportPress}
                onDelete={handleDeleteReport}
                formatDate={formatDate}
                getStatusColor={getStatusColor}
                getStatusText={getStatusText}
              />
            ))}
            
            {/* Load More Button */}
            {currentPage < lastPage && (
              <Pressable
                onPress={loadMoreReports}
                disabled={loadingMore}
                style={({ pressed }) => [
                  {
                    backgroundColor: '#ffffff',
                    borderRadius: 16,
                    padding: 18,
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderWidth: 2,
                    borderColor: '#e2e8f0',
                    marginTop: 8,
                  },
                  shadowStyle('#000', 4, 0.08, 12, 2),
                  { 
                    opacity: loadingMore ? 0.6 : 1,
                    transform: [{ scale: pressed ? 0.98 : 1 }],
                  },
                ]}
              >
                {loadingMore ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <ActivityIndicator size="small" color="#6366f1" />
                    <Text style={{ fontSize: 15, fontWeight: '700', color: '#6366f1', marginLeft: 12 }}>
                      {t('common.loading')}
                    </Text>
                  </View>
                ) : (
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <MaterialIcons name="expand-more" size={24} color="#6366f1" />
                    <Text style={{ fontSize: 15, fontWeight: '700', color: '#6366f1', marginLeft: 8 }}>
                      {t('reports.loadMore')} ({totalReports - reports.length} {t('reports.remaining')})
                    </Text>
                  </View>
                )}
              </Pressable>
            )}

            {/* End of List Indicator */}
            {currentPage === lastPage && reports.length > 0 && (
              <View style={{ alignItems: 'center', paddingVertical: 24 }}>
                <View style={{
                  backgroundColor: '#ffffff',
                  borderRadius: 20,
                  paddingHorizontal: 20,
                  paddingVertical: 10,
                  borderWidth: 1.5,
                  borderColor: '#e2e8f0',
                }}>
                  <Text style={{ fontSize: 13, fontWeight: '600', color: '#64748b' }}>
                    ✓ {t('reports.allLoaded')}
                  </Text>
                </View>
              </View>
            )}
          </>
        )}
      </Animated.ScrollView>

      {/* Sidebar */}
      <Sidebar
        visible={sidebarVisible}
        onClose={() => setSidebarVisible(false)}
        currentScreen="/(tabs)/reports"
      />
    </SafeAreaView>
  );
}
