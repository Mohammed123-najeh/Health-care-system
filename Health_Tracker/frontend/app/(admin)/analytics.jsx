import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  SafeAreaView,
  ScrollView,
  Pressable,
  ActivityIndicator,
  Alert,
  RefreshControl,
  Dimensions,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import i18n from '../i18n/i18n.config';
import { LineChart, BarChart, PieChart, ProgressChart } from 'react-native-chart-kit';
import adminService from '../services/adminService';

const { width: screenWidth } = Dimensions.get('window');
const chartWidth = screenWidth - 64;
const isWeb = Platform.OS === 'web';

export default function Analytics() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const currentLanguage = i18n.language || 'en';
  const isRTL = currentLanguage === 'ar';
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [dashboardData, setDashboardData] = useState(null);
  const [userGrowthData, setUserGrowthData] = useState(null);
  const [featureUsageData, setFeatureUsageData] = useState(null);
  const [healthTrendsData, setHealthTrendsData] = useState(null);
  const [systemMetricsData, setSystemMetricsData] = useState(null);
  const [aiUsageData, setAiUsageData] = useState(null);
  const [growthPeriod, setGrowthPeriod] = useState('30d');

  useEffect(() => {
    loadData();
  }, [activeTab, growthPeriod]);

  const loadData = async () => {
    try {
      setLoading(true);
      
      switch (activeTab) {
        case 'dashboard':
          const dashboard = await adminService.getDashboardAnalytics();
          if (dashboard.status === 'success') {
            setDashboardData(dashboard.data);
          }
          break;
        case 'growth':
          const growth = await adminService.getUserGrowth({ period: growthPeriod, group_by: 'day' });
          if (growth.status === 'success') {
            setUserGrowthData(growth.data);
          }
          break;
        case 'features':
          const features = await adminService.getFeatureUsage();
          if (features.status === 'success') {
            setFeatureUsageData(features.data);
          }
          break;
        case 'health':
          const health = await adminService.getHealthTrends();
          if (health.status === 'success') {
            setHealthTrendsData(health.data);
          }
          break;
        case 'system':
          const system = await adminService.getSystemMetrics();
          if (system.status === 'success') {
            setSystemMetricsData(system.data);
          }
          break;
        case 'ai':
          const ai = await adminService.getAIUsage();
          if (ai.status === 'success') {
            setAiUsageData(ai.data);
          }
          break;
      }
    } catch (error) {
      Alert.alert(t('admin.analytics.failedToLoad'), t('admin.analytics.failedToLoad'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const chartConfig = {
    backgroundColor: '#ffffff',
    backgroundGradientFrom: '#ffffff',
    backgroundGradientTo: '#ffffff',
    decimalPlaces: 0,
    color: (opacity = 1) => `rgba(99, 102, 241, ${opacity})`,
    labelColor: (opacity = 1) => `rgba(30, 41, 59, ${opacity})`,
    style: {
      borderRadius: 16,
    },
    propsForDots: {
      r: '6',
      strokeWidth: '2',
      stroke: '#6366f1',
    },
    propsForLabels: {
      fontSize: 11,
      fontWeight: '600',
    },
  };

  const tabs = [
    { id: 'dashboard', label: t('admin.analytics.overview'), icon: 'dashboard' },
    { id: 'growth', label: t('admin.analytics.growth'), icon: 'trending-up' },
    { id: 'features', label: t('admin.analytics.features'), icon: 'apps' },
    { id: 'health', label: t('admin.analytics.health'), icon: 'favorite' },
    { id: 'system', label: t('admin.analytics.system'), icon: 'computer' },
    { id: 'ai', label: t('admin.analytics.aiUsage'), icon: 'psychology' },
  ];

  const renderDashboard = () => {
    if (!dashboardData) return null;

    // Prepare data for charts
    const userMetricsValues = [
      dashboardData.user_metrics.total_users || 0,
      dashboardData.user_metrics.active_users_30d || 0,
      dashboardData.user_metrics.new_users_this_month || 0,
      dashboardData.user_metrics.suspended_users || 0,
    ];
    
    const userMetricsData = {
      labels: ['Total', 'Active', 'New', 'Suspended'],
      datasets: [{
        data: userMetricsValues,
        color: (opacity = 1) => `rgba(99, 102, 241, ${opacity})`,
        strokeWidth: 2,
      }],
    };

    const featureUsageValues = [
      dashboardData.feature_usage.total_lab_reports || 0,
      dashboardData.feature_usage.total_medications || 0,
      dashboardData.feature_usage.total_doctor_visits || 0,
      dashboardData.feature_usage.total_conversations || 0,
    ];

    const featureUsageChartData = {
      labels: ['Reports', 'Meds', 'Visits', 'Chats'],
      datasets: [{
        data: featureUsageValues,
        color: (opacity = 1) => `rgba(16, 185, 129, ${opacity})`,
        strokeWidth: 2,
      }],
    };

    return (
      <View>
        {/* Key Metrics Cards */}
        <View style={{ marginBottom: 16 }}>
          <Text style={{ fontSize: 16, fontWeight: '700', color: '#1e293b', marginBottom: 10, textAlign: isRTL ? 'right' : 'left' }}>
            {t('admin.analytics.keyMetrics')}
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            <View style={{
              flex: 1,
              minWidth: '45%',
              backgroundColor: '#ffffff',
              borderRadius: 14,
              padding: 14,
              borderWidth: 1,
              borderColor: '#e2e8f0',
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.1,
              shadowRadius: 4,
              elevation: 3,
            }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                <View style={{
                  width: 32,
                  height: 32,
                  borderRadius: 8,
                  backgroundColor: '#dbeafe',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: 8,
                }}>
                  <MaterialIcons name="people" size={18} color="#3b82f6" />
                </View>
                <Text style={{ fontSize: 11, color: '#64748b', fontWeight: '600', textAlign: isRTL ? 'right' : 'left' }}>
                  {t('admin.dashboard.totalUsers')}
                </Text>
              </View>
              <Text style={{ fontSize: 28, fontWeight: '800', color: '#1e293b' }}>
                {dashboardData.user_metrics.total_users}
              </Text>
            </View>

            <View style={{
              flex: 1,
              minWidth: '45%',
              backgroundColor: '#ffffff',
              borderRadius: 14,
              padding: 14,
              borderWidth: 1,
              borderColor: '#e2e8f0',
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.1,
              shadowRadius: 4,
              elevation: 3,
            }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                <View style={{
                  width: 32,
                  height: 32,
                  borderRadius: 8,
                  backgroundColor: '#d1fae5',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: 8,
                }}>
                  <MaterialIcons name="trending-up" size={18} color="#10b981" />
                </View>
                <Text style={{ fontSize: 11, color: '#64748b', fontWeight: '600', textAlign: isRTL ? 'right' : 'left' }}>
                  {t('admin.dashboard.active30d')}
                </Text>
              </View>
              <Text style={{ fontSize: 28, fontWeight: '800', color: '#1e293b' }}>
                {dashboardData.user_metrics.active_users_30d}
              </Text>
            </View>

            <View style={{
              flex: 1,
              minWidth: '45%',
              backgroundColor: '#ffffff',
              borderRadius: 14,
              padding: 14,
              borderWidth: 1,
              borderColor: '#e2e8f0',
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.1,
              shadowRadius: 4,
              elevation: 3,
            }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                <View style={{
                  width: 32,
                  height: 32,
                  borderRadius: 8,
                  backgroundColor: '#fef3c7',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: 8,
                }}>
                  <MaterialIcons name="person-add" size={18} color="#f59e0b" />
                </View>
                <Text style={{ fontSize: 11, color: '#64748b', fontWeight: '600', textAlign: isRTL ? 'right' : 'left' }}>
                  {t('admin.dashboard.newThisMonth')}
                </Text>
              </View>
              <Text style={{ fontSize: 28, fontWeight: '800', color: '#1e293b' }}>
                {dashboardData.user_metrics.new_users_this_month}
              </Text>
            </View>

            <View style={{
              flex: 1,
              minWidth: '45%',
              backgroundColor: '#ffffff',
              borderRadius: 14,
              padding: 14,
              borderWidth: 1,
              borderColor: '#e2e8f0',
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.1,
              shadowRadius: 4,
              elevation: 3,
            }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                <View style={{
                  width: 32,
                  height: 32,
                  borderRadius: 8,
                  backgroundColor: '#fee2e2',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: 8,
                }}>
                  <MaterialIcons name="block" size={18} color="#ef4444" />
                </View>
                <Text style={{ fontSize: 11, color: '#64748b', fontWeight: '600', textAlign: isRTL ? 'right' : 'left' }}>
                  {t('admin.dashboard.suspended')}
                </Text>
              </View>
              <Text style={{ fontSize: 28, fontWeight: '800', color: '#ef4444' }}>
                {dashboardData.user_metrics.suspended_users}
              </Text>
            </View>
          </View>
        </View>

        {/* User Metrics Chart */}
        <View style={{ marginBottom: 16 }}>
          <View style={{
            backgroundColor: '#ffffff',
            borderRadius: 16,
            padding: 14,
            borderWidth: 1,
            borderColor: '#e2e8f0',
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.1,
            shadowRadius: 4,
            elevation: 3,
          }}>
            <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', marginBottom: 10 }}>
              <MaterialIcons name="bar-chart" size={20} color="#6366f1" />
              <Text style={{ fontSize: 16, fontWeight: '700', color: '#1e293b', marginLeft: isRTL ? 0 : 10, marginRight: isRTL ? 10 : 0, textAlign: isRTL ? 'right' : 'left' }}>
                {t('admin.analytics.userMetricsOverview')}
              </Text>
            </View>
            {Math.max(...userMetricsValues) > 0 ? (
              <BarChart
                data={userMetricsData}
                width={chartWidth}
                height={220}
                chartConfig={chartConfig}
                verticalLabelRotation={0}
                showValuesOnTopOfBars={true}
                fromZero={true}
                style={{
                  marginVertical: 8,
                  borderRadius: 16,
                }}
              />
            ) : (
              <View style={{ height: 220, justifyContent: 'center', alignItems: 'center' }}>
                <MaterialIcons name="bar-chart" size={48} color="#cbd5e1" />
              <Text style={{ color: '#94a3b8', marginTop: 12, fontSize: 14 }}>
                {t('admin.analytics.noDataAvailable')}
              </Text>
              </View>
            )}
          </View>
        </View>

        {/* Feature Usage Chart */}
        <View style={{ marginBottom: 16 }}>
          <View style={{
            backgroundColor: '#ffffff',
            borderRadius: 16,
            padding: 14,
            borderWidth: 1,
            borderColor: '#e2e8f0',
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.1,
            shadowRadius: 4,
            elevation: 3,
          }}>
            <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', marginBottom: 10 }}>
              <MaterialIcons name="apps" size={20} color="#10b981" />
              <Text style={{ fontSize: 16, fontWeight: '700', color: '#1e293b', marginLeft: isRTL ? 0 : 10, marginRight: isRTL ? 10 : 0, textAlign: isRTL ? 'right' : 'left' }}>
                {t('admin.analytics.featureUsage')}
              </Text>
            </View>
            {Math.max(...featureUsageValues) > 0 ? (
              <BarChart
                data={featureUsageChartData}
                width={chartWidth}
                height={220}
                chartConfig={{
                  ...chartConfig,
                  color: (opacity = 1) => `rgba(16, 185, 129, ${opacity})`,
                }}
                verticalLabelRotation={0}
                showValuesOnTopOfBars={true}
                fromZero={true}
                style={{
                  marginVertical: 8,
                  borderRadius: 16,
                }}
              />
            ) : (
              <View style={{ height: 220, justifyContent: 'center', alignItems: 'center' }}>
                <MaterialIcons name="apps" size={48} color="#cbd5e1" />
                <Text style={{ color: '#94a3b8', marginTop: 12, fontSize: 14 }}>
                  {t('admin.analytics.noFeatureUsageData')}
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* Health Insights */}
        {dashboardData.health_insights && (
          <View style={{ marginBottom: 16 }}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: '#1e293b', marginBottom: 10, textAlign: isRTL ? 'right' : 'left' }}>
              {t('admin.analytics.healthInsights')}
            </Text>
            <View style={{
              backgroundColor: '#ffffff',
              borderRadius: 16,
              padding: 14,
              borderWidth: 1,
              borderColor: '#e2e8f0',
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.1,
              shadowRadius: 4,
              elevation: 3,
            }}>
              <View style={{ marginBottom: 12 }}>
                <Text style={{ fontSize: 11, color: '#64748b', marginBottom: 4, textAlign: isRTL ? 'right' : 'left' }}>{t('admin.analytics.averageAge')}</Text>
                <Text style={{ fontSize: 24, fontWeight: '800', color: '#1e293b', textAlign: isRTL ? 'right' : 'left' }}>
                  {dashboardData.health_insights.average_age || 'N/A'} {t('admin.analytics.years')}
                </Text>
              </View>
              {dashboardData.health_insights.gender_distribution && (
                <View>
                  <Text style={{ fontSize: 11, color: '#64748b', marginBottom: 6, textAlign: isRTL ? 'right' : 'left' }}>{t('admin.analytics.genderDistribution')}</Text>
                  {Object.entries(dashboardData.health_insights.gender_distribution).map(([gender, count]) => {
                    const total = Object.values(dashboardData.health_insights.gender_distribution).reduce((a, b) => a + b, 0);
                    const percentage = total > 0 ? (count / total) * 100 : 0;
                    return (
                      <View key={gender} style={{ marginBottom: 10 }}>
                        <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                          <Text style={{ fontSize: 13, color: '#1e293b', textTransform: 'capitalize', fontWeight: '600', textAlign: isRTL ? 'right' : 'left' }}>
                            {gender}
                          </Text>
                          <Text style={{ fontSize: 13, fontWeight: '700', color: '#1e293b', textAlign: isRTL ? 'left' : 'right' }}>
                            {count} ({percentage.toFixed(1)}%)
                          </Text>
                        </View>
                        <View style={{
                          height: 6,
                          backgroundColor: '#f1f5f9',
                          borderRadius: 3,
                          overflow: 'hidden',
                        }}>
                          <LinearGradient
                            colors={['#6366f1', '#8b5cf6']}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 0 }}
                            style={{
                              height: '100%',
                              width: `${percentage}%`,
                            }}
                          />
                        </View>
                      </View>
                    );
                  })}
                </View>
              )}
            </View>
          </View>
        )}
      </View>
    );
  };

  const renderUserGrowth = () => {
    if (!userGrowthData || userGrowthData.length === 0) {
      return (
        <View style={{ alignItems: 'center', paddingVertical: 40 }}>
          <MaterialIcons name="trending-up" size={48} color="#cbd5e1" />
          <Text style={{ fontSize: 16, color: '#64748b', marginTop: 12 }}>
            {t('admin.analytics.noGrowthData')}
          </Text>
        </View>
      );
    }

    // Prepare chart data
    const labels = userGrowthData.slice(0, 10).map(item => {
      if (item.date) {
        const date = new Date(item.date);
        return `${date.getMonth() + 1}/${date.getDate()}`;
      }
      return `${item.year}-${item.month || item.week}`;
    });
    
    const data = userGrowthData.slice(0, 10).map(item => item.count);

    const growthChartData = {
      labels: labels.length > 0 ? labels : ['No Data'],
      datasets: [{
        data: data.length > 0 ? data : [0],
        color: (opacity = 1) => `rgba(99, 102, 241, ${opacity})`,
        strokeWidth: 3,
      }],
    };

    return (
      <View>
        {/* Period Selector - Compact Design */}
        <View style={{
          backgroundColor: '#ffffff',
          borderRadius: 12,
          padding: 10,
          marginBottom: 14,
          borderWidth: 1,
          borderColor: '#e2e8f0',
        }}>
          <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', gap: 4, alignItems: 'center' }}>
            {['7d', '30d', '90d', '1y'].map((period) => (
              <Pressable
                key={period}
                onPress={() => setGrowthPeriod(period)}
                style={{
                  flex: 1,
                  paddingVertical: 6,
                  paddingHorizontal: 8,
                  borderRadius: 8,
                  backgroundColor: growthPeriod === period ? '#6366f1' : '#f8fafc',
                  borderWidth: growthPeriod === period ? 0 : 1,
                  borderColor: growthPeriod === period ? 'transparent' : '#e2e8f0',
                  alignItems: 'center',
                  justifyContent: 'center',
                  minHeight: 32,
                }}
              >
                <Text style={{
                  color: growthPeriod === period ? '#ffffff' : '#64748b',
                  fontWeight: growthPeriod === period ? '700' : '600',
                  fontSize: 11,
                }}>
                  {period}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Growth Chart */}
        <View style={{
          backgroundColor: '#ffffff',
          borderRadius: 16,
          padding: 16,
          borderWidth: 1,
          borderColor: '#e2e8f0',
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.1,
          shadowRadius: 4,
          elevation: 3,
          marginBottom: 14,
        }}>
          <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', marginBottom: 12 }}>
            <MaterialIcons name="show-chart" size={20} color="#6366f1" />
            <Text style={{ fontSize: 16, fontWeight: '700', color: '#1e293b', marginLeft: isRTL ? 0 : 10, marginRight: isRTL ? 10 : 0, textAlign: isRTL ? 'right' : 'left' }}>
              {t('admin.analytics.userGrowthTrend')}
            </Text>
          </View>
          {growthChartData.datasets[0].data.length > 0 && Math.max(...growthChartData.datasets[0].data) > 0 ? (
            <LineChart
              data={growthChartData}
              width={chartWidth}
              height={260}
              chartConfig={chartConfig}
              bezier
              style={{
                marginVertical: 8,
                borderRadius: 16,
              }}
              withInnerLines={true}
              withOuterLines={true}
              withVerticalLabels={true}
              withHorizontalLabels={true}
              withDots={true}
              withShadow={false}
            />
          ) : (
            <View style={{ height: 260, justifyContent: 'center', alignItems: 'center' }}>
              <MaterialIcons name="show-chart" size={48} color="#cbd5e1" />
              <Text style={{ color: '#94a3b8', marginTop: 12, fontSize: 14 }}>
                {t('admin.analytics.noGrowthData')}
              </Text>
            </View>
          )}
        </View>

        {/* Growth Stats */}
        <View style={{
          backgroundColor: '#ffffff',
          borderRadius: 16,
          padding: 14,
          borderWidth: 1,
          borderColor: '#e2e8f0',
        }}>
          <Text style={{ fontSize: 15, fontWeight: '700', color: '#1e293b', marginBottom: 10, textAlign: isRTL ? 'right' : 'left' }}>
            {t('admin.analytics.recentGrowth')}
          </Text>
          {userGrowthData.slice(0, 5).map((item, index) => (
            <View key={index} style={{
              flexDirection: isRTL ? 'row-reverse' : 'row',
              justifyContent: 'space-between',
              paddingVertical: 12,
              borderBottomWidth: index < Math.min(4, userGrowthData.length - 1) ? 1 : 0,
              borderBottomColor: '#f1f5f9',
            }}>
              <Text style={{ fontSize: 14, color: '#64748b', textAlign: isRTL ? 'right' : 'left' }}>
                {item.date || `${item.year}-${item.month || item.week}`}
              </Text>
              <Text style={{ fontSize: 16, fontWeight: '700', color: '#1e293b', textAlign: isRTL ? 'left' : 'right' }}>
                {item.count} {t('admin.analytics.users')}
              </Text>
            </View>
          ))}
        </View>
      </View>
    );
  };

  const renderFeatureUsage = () => {
    if (!featureUsageData) return null;

    const features = Object.keys(featureUsageData);
    const thisWeekData = features.map(f => featureUsageData[f].this_week || 0);
    const lastWeekData = features.map(f => featureUsageData[f].last_week || 0);

    const featureChartData = {
      labels: features.map(f => f.replace('_', ' ').substring(0, 8)),
      datasets: [
        {
          data: thisWeekData,
          color: (opacity = 1) => `rgba(99, 102, 241, ${opacity})`,
          strokeWidth: 2,
        },
        {
          data: lastWeekData,
          color: (opacity = 1) => `rgba(16, 185, 129, ${opacity})`,
          strokeWidth: 2,
        },
      ],
    };

    return (
      <View>
        {/* Comparison Chart */}
        <View style={{
          backgroundColor: '#ffffff',
          borderRadius: 16,
          padding: 16,
          borderWidth: 1,
          borderColor: '#e2e8f0',
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.1,
          shadowRadius: 4,
          elevation: 3,
          marginBottom: 14,
        }}>
          <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', marginBottom: 12 }}>
            <MaterialIcons name="compare-arrows" size={20} color="#6366f1" />
            <Text style={{ fontSize: 16, fontWeight: '700', color: '#1e293b', marginLeft: isRTL ? 0 : 10, marginRight: isRTL ? 10 : 0, textAlign: isRTL ? 'right' : 'left' }}>
              {t('admin.analytics.weekComparison')}
            </Text>
          </View>
          {Math.max(...thisWeekData, ...lastWeekData) > 0 ? (
            <BarChart
              data={featureChartData}
              width={chartWidth}
              height={260}
              chartConfig={chartConfig}
              verticalLabelRotation={30}
              showValuesOnTopOfBars={true}
              fromZero={true}
              style={{
                marginVertical: 8,
                borderRadius: 16,
              }}
            />
          ) : (
            <View style={{ height: 260, justifyContent: 'center', alignItems: 'center' }}>
              <MaterialIcons name="compare-arrows" size={48} color="#cbd5e1" />
                <Text style={{ color: '#94a3b8', marginTop: 12, fontSize: 14 }}>
                  {t('admin.analytics.noComparisonData')}
                </Text>
            </View>
          )}
          <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', justifyContent: 'center', marginTop: 16, gap: 24 }}>
            <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center' }}>
              <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: '#6366f1', marginRight: isRTL ? 0 : 6, marginLeft: isRTL ? 6 : 0 }} />
              <Text style={{ fontSize: 12, color: '#64748b' }}>{t('admin.analytics.thisWeek')}</Text>
            </View>
            <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center' }}>
              <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: '#10b981', marginRight: isRTL ? 0 : 6, marginLeft: isRTL ? 6 : 0 }} />
              <Text style={{ fontSize: 12, color: '#64748b' }}>{t('admin.analytics.lastWeek')}</Text>
            </View>
          </View>
        </View>

        {/* Feature Details */}
        {Object.entries(featureUsageData).map(([feature, data]) => (
          <View key={feature} style={{
            backgroundColor: '#ffffff',
            borderRadius: 16,
            padding: 16,
            marginBottom: 14,
            borderWidth: 1,
            borderColor: '#e2e8f0',
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.1,
            shadowRadius: 4,
            elevation: 3,
          }}>
            <Text style={{
              fontSize: 16,
              fontWeight: '700',
              color: '#1e293b',
              marginBottom: 12,
              textTransform: 'capitalize',
            }}>
              {feature.replace('_', ' ')}
            </Text>
            
            <View style={{ gap: 12 }}>
              <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', justifyContent: 'space-between' }}>
                <Text style={{ fontSize: 13, color: '#64748b', textAlign: isRTL ? 'right' : 'left' }}>{t('admin.analytics.thisWeek')}</Text>
                <Text style={{ fontSize: 16, fontWeight: '700', color: '#1e293b', textAlign: isRTL ? 'left' : 'right' }}>
                  {data.this_week}
                </Text>
              </View>
              <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', justifyContent: 'space-between' }}>
                <Text style={{ fontSize: 13, color: '#64748b', textAlign: isRTL ? 'right' : 'left' }}>{t('admin.analytics.lastWeek')}</Text>
                <Text style={{ fontSize: 16, fontWeight: '700', color: '#1e293b', textAlign: isRTL ? 'left' : 'right' }}>
                  {data.last_week}
                </Text>
              </View>
              <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', justifyContent: 'space-between' }}>
                <Text style={{ fontSize: 13, color: '#64748b', textAlign: isRTL ? 'right' : 'left' }}>{t('admin.analytics.thisMonth')}</Text>
                <Text style={{ fontSize: 16, fontWeight: '700', color: '#1e293b', textAlign: isRTL ? 'left' : 'right' }}>
                  {data.this_month}
                </Text>
              </View>
              <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', justifyContent: 'space-between' }}>
                <Text style={{ fontSize: 13, color: '#64748b', textAlign: isRTL ? 'right' : 'left' }}>{t('admin.analytics.lastMonth')}</Text>
                <Text style={{ fontSize: 16, fontWeight: '700', color: '#1e293b', textAlign: isRTL ? 'left' : 'right' }}>
                  {data.last_month}
                </Text>
              </View>
              {data.week_change !== undefined && (
                <View style={{
                  marginTop: 8,
                  paddingTop: 12,
                  borderTopWidth: 1,
                  borderTopColor: '#f1f5f9',
                }}>
                  <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                    <Text style={{ fontSize: 13, color: '#64748b', fontWeight: '600', textAlign: isRTL ? 'right' : 'left' }}>
                      {t('admin.analytics.weekChange')}
                    </Text>
                    <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center' }}>
                      <MaterialIcons
                        name={data.week_change >= 0 ? 'trending-up' : 'trending-down'}
                        size={18}
                        color={data.week_change >= 0 ? '#10b981' : '#ef4444'}
                      />
                      <Text style={{
                        fontSize: 16,
                        fontWeight: '700',
                        color: data.week_change >= 0 ? '#10b981' : '#ef4444',
                        marginLeft: isRTL ? 0 : 4,
                        marginRight: isRTL ? 4 : 0,
                      }}>
                        {data.week_change >= 0 ? '+' : ''}{data.week_change}%
                      </Text>
                    </View>
                  </View>
                </View>
              )}
            </View>
          </View>
        ))}
      </View>
    );
  };

  const renderHealthTrends = () => {
    if (!healthTrendsData) return null;

    // Prepare pie chart data for gender distribution
    const genderData = healthTrendsData.gender_distribution
      ? Object.entries(healthTrendsData.gender_distribution).map(([name, count]) => ({
          name: name.charAt(0).toUpperCase() + name.slice(1),
          population: count,
          color: name === 'male' ? '#3b82f6' : name === 'female' ? '#ec4899' : '#8b5cf6',
          legendFontColor: '#1e293b',
          legendFontSize: 12,
        }))
      : [];

    return (
      <View>
        {/* Most Common Conditions */}
        {healthTrendsData.most_common_conditions && healthTrendsData.most_common_conditions.length > 0 && (
          <View style={{ marginBottom: 16 }}>
            <View style={{
              backgroundColor: '#ffffff',
              borderRadius: 16,
              padding: 16,
              borderWidth: 1,
              borderColor: '#e2e8f0',
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.1,
              shadowRadius: 4,
              elevation: 3,
            }}>
              <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', marginBottom: 12 }}>
                <MaterialIcons name="healing" size={20} color="#ef4444" />
                <Text style={{ fontSize: 16, fontWeight: '700', color: '#1e293b', marginLeft: isRTL ? 0 : 10, marginRight: isRTL ? 10 : 0, textAlign: isRTL ? 'right' : 'left' }}>
                  {t('admin.analytics.mostCommonConditions')}
                </Text>
              </View>
              {healthTrendsData.most_common_conditions.map((item, index) => {
                const maxCount = Math.max(...healthTrendsData.most_common_conditions.map(i => i.count));
                const percentage = (item.count / maxCount) * 100;
                return (
                  <View key={index} style={{ marginBottom: 12 }}>
                    <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', justifyContent: 'space-between', marginBottom: 6 }}>
                      <Text style={{ fontSize: 13, color: '#1e293b', flex: 1, fontWeight: '600', textAlign: isRTL ? 'right' : 'left' }}>
                        {item.name}
                      </Text>
                      <Text style={{ fontSize: 13, fontWeight: '700', color: '#1e293b', textAlign: isRTL ? 'left' : 'right' }}>
                        {item.count}
                      </Text>
                    </View>
                    <View style={{
                      height: 8,
                      backgroundColor: '#f1f5f9',
                      borderRadius: 4,
                      overflow: 'hidden',
                    }}>
                      <LinearGradient
                        colors={['#ef4444', '#f87171']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                        style={{
                          height: '100%',
                          width: `${percentage}%`,
                        }}
                      />
                    </View>
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {/* Gender Distribution Pie Chart */}
        {genderData.length > 0 && (
          <View style={{ marginBottom: 16 }}>
            <View style={{
              backgroundColor: '#ffffff',
              borderRadius: 16,
              padding: 16,
              borderWidth: 1,
              borderColor: '#e2e8f0',
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.1,
              shadowRadius: 4,
              elevation: 3,
            }}>
              <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', marginBottom: 12 }}>
                <MaterialIcons name="pie-chart" size={20} color="#6366f1" />
                <Text style={{ fontSize: 16, fontWeight: '700', color: '#1e293b', marginLeft: isRTL ? 0 : 10, marginRight: isRTL ? 10 : 0, textAlign: isRTL ? 'right' : 'left' }}>
                  {t('admin.analytics.genderDistribution')}
                </Text>
              </View>
              {genderData.length > 0 ? (
                <PieChart
                  data={genderData}
                  width={chartWidth}
                  height={220}
                  chartConfig={chartConfig}
                  accessor="population"
                  backgroundColor="transparent"
                  paddingLeft="15"
                  absolute
                />
              ) : (
                <View style={{ height: 220, justifyContent: 'center', alignItems: 'center' }}>
                  <MaterialIcons name="pie-chart" size={48} color="#cbd5e1" />
                  <Text style={{ color: '#94a3b8', marginTop: 12, fontSize: 14 }}>
                    {t('admin.analytics.noDataAvailable')}
                  </Text>
                </View>
              )}
            </View>
          </View>
        )}

        {/* Age Distribution */}
        {healthTrendsData.age_distribution && (
          <View style={{ marginBottom: 16 }}>
            <View style={{
              backgroundColor: '#ffffff',
              borderRadius: 16,
              padding: 16,
              borderWidth: 1,
              borderColor: '#e2e8f0',
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.1,
              shadowRadius: 4,
              elevation: 3,
            }}>
              <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', marginBottom: 12 }}>
                <MaterialIcons name="bar-chart" size={20} color="#f59e0b" />
                <Text style={{ fontSize: 16, fontWeight: '700', color: '#1e293b', marginLeft: isRTL ? 0 : 10, marginRight: isRTL ? 10 : 0, textAlign: isRTL ? 'right' : 'left' }}>
                  {t('admin.analytics.ageDistribution')}
                </Text>
              </View>
              {Object.entries(healthTrendsData.age_distribution).map(([range, count]) => {
                const total = Object.values(healthTrendsData.age_distribution).reduce((a, b) => a + b, 0);
                const percentage = total > 0 ? (count / total) * 100 : 0;
                return (
                  <View key={range} style={{ marginBottom: 12 }}>
                    <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', justifyContent: 'space-between', marginBottom: 6 }}>
                      <Text style={{ fontSize: 14, color: '#1e293b', fontWeight: '600', textAlign: isRTL ? 'right' : 'left' }}>
                        {range} {t('admin.analytics.years')}
                      </Text>
                      <Text style={{ fontSize: 14, fontWeight: '700', color: '#1e293b', textAlign: isRTL ? 'left' : 'right' }}>
                        {count} ({percentage.toFixed(1)}%)
                      </Text>
                    </View>
                    <View style={{
                      height: 10,
                      backgroundColor: '#f1f5f9',
                      borderRadius: 5,
                      overflow: 'hidden',
                    }}>
                      <LinearGradient
                        colors={['#f59e0b', '#fbbf24']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                        style={{
                          height: '100%',
                          width: `${percentage}%`,
                        }}
                      />
                    </View>
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {/* Most Common Medications */}
        {healthTrendsData.most_common_medications && healthTrendsData.most_common_medications.length > 0 && (
          <View style={{ marginBottom: 16 }}>
            <View style={{
              backgroundColor: '#ffffff',
              borderRadius: 16,
              padding: 16,
              borderWidth: 1,
              borderColor: '#e2e8f0',
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.1,
              shadowRadius: 4,
              elevation: 3,
            }}>
              <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', marginBottom: 12 }}>
                <MaterialIcons name="medication" size={20} color="#10b981" />
                <Text style={{ fontSize: 16, fontWeight: '700', color: '#1e293b', marginLeft: isRTL ? 0 : 10, marginRight: isRTL ? 10 : 0, textAlign: isRTL ? 'right' : 'left' }}>
                  {t('admin.analytics.mostCommonMedications')}
                </Text>
              </View>
              {healthTrendsData.most_common_medications.map((item, index) => (
                <View key={index} style={{
                  flexDirection: isRTL ? 'row-reverse' : 'row',
                  justifyContent: 'space-between',
                  paddingVertical: 12,
                  borderBottomWidth: index < healthTrendsData.most_common_medications.length - 1 ? 1 : 0,
                  borderBottomColor: '#f1f5f9',
                }}>
                  <Text style={{ fontSize: 14, color: '#1e293b', flex: 1, fontWeight: '600', textAlign: isRTL ? 'right' : 'left' }}>
                    {item.name}
                  </Text>
                  <Text style={{ fontSize: 14, fontWeight: '700', color: '#1e293b', textAlign: isRTL ? 'left' : 'right' }}>
                    {item.count}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}
      </View>
    );
  };

  const renderSystemMetrics = () => {
    if (!systemMetricsData) return null;

    const metrics = [
      { label: t('admin.analytics.apiErrors24h'), value: `${systemMetricsData.api_errors_last_24h || 0}`, color: '#ef4444' },
      { label: t('admin.analytics.avgResponseTime'), value: `${systemMetricsData.average_response_time_ms || 0}${t('admin.analytics.ms')}`, color: '#f59e0b' },
      { label: t('admin.analytics.storageUsed'), value: `${systemMetricsData.storage_used_mb || 0} ${t('admin.analytics.mb')}`, color: '#3b82f6' },
      { label: t('admin.analytics.databaseSize'), value: `${systemMetricsData.database_size_mb || 0} ${t('admin.analytics.mb')}`, color: '#10b981' },
    ];

    // Progress chart data
    const progressData = {
      labels: ['Performance'],
      data: [0.85], // 85% performance (placeholder)
    };

    return (
      <View>
        {/* System Health Cards */}
        <View style={{ marginBottom: 20 }}>
          <Text style={{ fontSize: 18, fontWeight: '700', color: '#1e293b', marginBottom: 12, textAlign: isRTL ? 'right' : 'left' }}>
            {t('admin.analytics.systemHealth')}
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            {metrics.map((metric, index) => (
              <View key={index} style={{
                flex: 1,
                minWidth: '45%',
                backgroundColor: '#ffffff',
                borderRadius: 14,
                padding: 14,
                borderWidth: 1,
                borderColor: '#e2e8f0',
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.1,
                shadowRadius: 4,
                elevation: 3,
              }}>
                <Text style={{ fontSize: 11, color: '#64748b', marginBottom: 6, fontWeight: '600', textAlign: isRTL ? 'right' : 'left' }}>
                  {metric.label}
                </Text>
                <Text style={{ fontSize: 22, fontWeight: '800', color: metric.color }}>
                  {metric.value}
                </Text>
              </View>
            ))}
          </View>
        </View>

        {/* Performance Progress */}
        <View style={{
          backgroundColor: '#ffffff',
          borderRadius: 16,
          padding: 16,
          borderWidth: 1,
          borderColor: '#e2e8f0',
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.1,
          shadowRadius: 4,
          elevation: 3,
        }}>
          <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', marginBottom: 12 }}>
            <MaterialIcons name="speed" size={20} color="#10b981" />
            <Text style={{ fontSize: 16, fontWeight: '700', color: '#1e293b', marginLeft: isRTL ? 0 : 10, marginRight: isRTL ? 10 : 0, textAlign: isRTL ? 'right' : 'left' }}>
              {t('admin.analytics.systemPerformance')}
            </Text>
          </View>
          {progressData.data[0] > 0 ? (
            <ProgressChart
              data={progressData}
              width={chartWidth}
              height={180}
              strokeWidth={16}
              radius={32}
              chartConfig={{
                backgroundColor: '#ffffff',
                backgroundGradientFrom: '#ffffff',
                backgroundGradientTo: '#ffffff',
                color: (opacity = 1) => `rgba(16, 185, 129, ${opacity})`,
              }}
              hideLegend={false}
              style={{
                marginVertical: 8,
                borderRadius: 16,
              }}
            />
          ) : (
            <View style={{ height: 180, justifyContent: 'center', alignItems: 'center' }}>
              <MaterialIcons name="speed" size={48} color="#cbd5e1" />
                <Text style={{ color: '#94a3b8', marginTop: 12, fontSize: 14 }}>
                  {t('admin.analytics.noPerformanceData')}
                </Text>
            </View>
          )}
        </View>
      </View>
    );
  };

  const renderAIUsage = () => {
    if (!aiUsageData) return null;

    const aiMetrics = [
      { label: t('admin.analytics.totalAIConversations'), value: aiUsageData.total_ai_conversations || 0, icon: 'chat', color: '#6366f1' },
      { label: t('admin.analytics.labReportAnalyses'), value: aiUsageData.total_lab_report_analyses || 0, icon: 'science', color: '#10b981' },
      { label: t('admin.analytics.avgConversationLength'), value: `${aiUsageData.average_conversation_length || 0}`, icon: 'timeline', color: '#f59e0b' },
    ];

    return (
      <View>
        {/* AI Metrics Cards */}
        <View style={{ marginBottom: 20 }}>
          <Text style={{ fontSize: 18, fontWeight: '700', color: '#1e293b', marginBottom: 12, textAlign: isRTL ? 'right' : 'left' }}>
            {t('admin.analytics.aiUsageMetrics')}
          </Text>
          <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', flexWrap: 'wrap', gap: 10 }}>
            {aiMetrics.map((metric, index) => (
              <View key={index} style={{
                flex: 1,
                minWidth: '45%',
                backgroundColor: '#ffffff',
                borderRadius: 14,
                padding: 14,
                borderWidth: 1,
                borderColor: '#e2e8f0',
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.1,
                shadowRadius: 4,
                elevation: 3,
              }}>
                <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', marginBottom: 8 }}>
                  <View style={{
                    width: 32,
                    height: 32,
                    borderRadius: 8,
                    backgroundColor: metric.color + '20',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginRight: isRTL ? 0 : 8,
                    marginLeft: isRTL ? 8 : 0,
                  }}>
                    <MaterialIcons name={metric.icon} size={18} color={metric.color} />
                  </View>
                  <Text style={{ fontSize: 11, color: '#64748b', fontWeight: '600', flex: 1, textAlign: isRTL ? 'right' : 'left' }}>
                    {metric.label}
                  </Text>
                </View>
                <Text style={{ fontSize: 24, fontWeight: '800', color: '#1e293b' }}>
                  {metric.value}
                </Text>
              </View>
            ))}
          </View>
        </View>

        {/* Most Active AI Users */}
        {aiUsageData.most_active_ai_users && aiUsageData.most_active_ai_users.length > 0 && (
          <View style={{
            backgroundColor: '#ffffff',
            borderRadius: 16,
            padding: 16,
            borderWidth: 1,
            borderColor: '#e2e8f0',
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.1,
            shadowRadius: 4,
            elevation: 3,
          }}>
            <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', marginBottom: 12 }}>
              <MaterialIcons name="star" size={20} color="#f59e0b" />
              <Text style={{ fontSize: 16, fontWeight: '700', color: '#1e293b', marginLeft: isRTL ? 0 : 10, marginRight: isRTL ? 10 : 0, textAlign: isRTL ? 'right' : 'left' }}>
                {t('admin.analytics.mostActiveAIUsers')}
              </Text>
            </View>
            {aiUsageData.most_active_ai_users.map((user, index) => {
              const maxSessions = Math.max(...aiUsageData.most_active_ai_users.map(u => u.session_count));
              const percentage = (user.session_count / maxSessions) * 100;
              return (
                <View key={index} style={{ marginBottom: 12 }}>
                  <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', justifyContent: 'space-between', marginBottom: 6 }}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 13, fontWeight: '600', color: '#1e293b', textAlign: isRTL ? 'right' : 'left' }}>
                        {user.user_name}
                      </Text>
                      {user.user_email && (
                        <Text style={{ fontSize: 11, color: '#64748b', textAlign: isRTL ? 'right' : 'left' }}>{user.user_email}</Text>
                      )}
                    </View>
                    <Text style={{ fontSize: 14, fontWeight: '700', color: '#1e293b', textAlign: isRTL ? 'left' : 'right' }}>
                      {user.session_count} {t('admin.analytics.sessions')}
                    </Text>
                  </View>
                  <View style={{
                    height: 6,
                    backgroundColor: '#f1f5f9',
                    borderRadius: 3,
                    overflow: 'hidden',
                  }}>
                    <LinearGradient
                      colors={['#f59e0b', '#fbbf24']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={{
                        height: '100%',
                        width: `${percentage}%`,
                      }}
                    />
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </View>
    );
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return renderDashboard();
      case 'growth':
        return renderUserGrowth();
      case 'features':
        return renderFeatureUsage();
      case 'health':
        return renderHealthTrends();
      case 'system':
        return renderSystemMetrics();
      case 'ai':
        return renderAIUsage();
      default:
        return null;
    }
  };

  // Web Layout - Modern Analytics Dashboard
  if (isWeb) {
    return (
      <View style={{ flex: 1, flexDirection: 'row', backgroundColor: '#f8fafc' }}>
        {/* Sidebar Navigation */}
        <View style={{
          width: 280,
          backgroundColor: '#ffffff',
          borderRightWidth: 1,
          borderRightColor: '#e2e8f0',
          paddingTop: 24,
          paddingBottom: 24,
          shadowColor: '#000',
          shadowOffset: { width: 2, height: 0 },
          shadowOpacity: 0.05,
          shadowRadius: 8,
          elevation: 3,
        }}>
          <View style={{ paddingHorizontal: 24, marginBottom: 32 }}>
            <Text style={{ fontSize: 24, fontWeight: '800', color: '#1e293b', marginBottom: 4 }}>
              Admin Panel
            </Text>
            <Text style={{ fontSize: 13, color: '#64748b' }}>
              System Management
            </Text>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            <Pressable
              onPress={() => router.push('/(admin)/dashboard')}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                paddingVertical: 14,
                paddingHorizontal: 24,
                marginHorizontal: 12,
                borderRadius: 12,
                marginBottom: 8,
                backgroundColor: pressed ? '#f1f5f9' : 'transparent',
                opacity: pressed ? 0.8 : 1,
              })}
            >
              <MaterialIcons name="dashboard" size={20} color="#64748b" />
              <Text style={{ fontSize: 15, fontWeight: '600', color: '#1e293b', marginLeft: 12 }}>
                Dashboard
              </Text>
            </Pressable>

            <Pressable
              onPress={() => router.push('/(admin)/user-management')}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                paddingVertical: 14,
                paddingHorizontal: 24,
                marginHorizontal: 12,
                borderRadius: 12,
                marginBottom: 8,
                backgroundColor: pressed ? '#f1f5f9' : 'transparent',
                opacity: pressed ? 0.8 : 1,
              })}
            >
              <MaterialIcons name="people" size={20} color="#64748b" />
              <Text style={{ fontSize: 15, fontWeight: '600', color: '#1e293b', marginLeft: 12 }}>
                User Management
              </Text>
            </Pressable>

            <Pressable
              onPress={() => router.push('/(admin)/analytics')}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                paddingVertical: 14,
                paddingHorizontal: 24,
                backgroundColor: '#6366f1',
                marginHorizontal: 12,
                borderRadius: 12,
                marginBottom: 8,
                opacity: pressed ? 0.8 : 1,
              })}
            >
              <MaterialIcons name="analytics" size={20} color="#ffffff" />
              <Text style={{ fontSize: 15, fontWeight: '600', color: '#ffffff', marginLeft: 12 }}>
                Analytics
              </Text>
            </Pressable>
          </ScrollView>

          <View style={{ paddingHorizontal: 24, paddingTop: 24, borderTopWidth: 1, borderTopColor: '#e2e8f0', marginTop: 'auto' }}>
            <Pressable
              onPress={() => router.push('/(tabs)/home')}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                paddingVertical: 12,
                paddingHorizontal: 16,
                borderRadius: 10,
                backgroundColor: pressed ? '#f1f5f9' : 'transparent',
                marginBottom: 8,
              })}
            >
              <MaterialIcons name="home" size={18} color="#64748b" />
              <Text style={{ fontSize: 14, fontWeight: '600', color: '#64748b', marginLeft: 10 }}>
                Back to App
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Main Content Area */}
        <View style={{ flex: 1, flexDirection: 'column' }}>
          {/* Header */}
          <View style={{
            backgroundColor: '#ffffff',
            borderBottomWidth: 1,
            borderBottomColor: '#e2e8f0',
            padding: 24,
          }}>
            <Text style={{ fontSize: 28, fontWeight: '800', color: '#1e293b', marginBottom: 4 }}>
              {t('admin.analytics.title')}
            </Text>
            <Text style={{ fontSize: 14, color: '#64748b' }}>
              {t('admin.analytics.subtitle')}
            </Text>
          </View>

          {/* Tabs */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{
              backgroundColor: '#ffffff',
              borderBottomWidth: 1,
              borderBottomColor: '#e2e8f0',
            }}
            contentContainerStyle={{ paddingHorizontal: 24, paddingVertical: 12 }}
          >
            {tabs.map((tab) => (
              <Pressable
                key={tab.id}
                onPress={() => setActiveTab(tab.id)}
                style={{
                  paddingHorizontal: 20,
                  paddingVertical: 10,
                  borderRadius: 8,
                  backgroundColor: activeTab === tab.id ? '#6366f1' : 'transparent',
                  marginRight: 8,
                  flexDirection: 'row',
                  alignItems: 'center',
                }}
              >
                <MaterialIcons
                  name={tab.icon}
                  size={16}
                  color={activeTab === tab.id ? '#ffffff' : '#64748b'}
                  style={{ marginRight: 8 }}
                />
                <Text style={{
                  fontSize: 14,
                  fontWeight: '600',
                  color: activeTab === tab.id ? '#ffffff' : '#64748b',
                }}>
                  {tab.label}
                </Text>
              </Pressable>
            ))}
          </ScrollView>

          {/* Content */}
          {loading && !refreshing ? (
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
              <ActivityIndicator size="large" color="#6366f1" />
            </View>
          ) : (
            <ScrollView
              style={{ flex: 1 }}
              contentContainerStyle={{ padding: 32 }}
              refreshControl={
                <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
              }
              showsVerticalScrollIndicator={true}
            >
              {renderContent()}
            </ScrollView>
          )}
        </View>
      </View>
    );
  }

  // Mobile Layout - Keep Original
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#ffffff' }}>
      {/* Background */}
      <View style={{ position: 'absolute', inset: 0 }}>
        <LinearGradient
          colors={['#f0f9ff', '#e0e7ff']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{ flex: 1 }}
        />
      </View>

      {/* Header */}
      <View style={{
        paddingHorizontal: 20,
        paddingTop: Math.max(insets.top, 12),
        paddingBottom: 12,
        flexDirection: isRTL ? 'row-reverse' : 'row',
        alignItems: 'center',
        backgroundColor: '#ffffff',
        borderBottomWidth: 1,
        borderBottomColor: '#e2e8f0',
      }}>
        <Pressable
          onPress={() => router.back()}
          style={{
            width: 36,
            height: 36,
            borderRadius: 8,
            backgroundColor: '#f1f5f9',
            alignItems: 'center',
            justifyContent: 'center',
            marginRight: isRTL ? 0 : 10,
            marginLeft: isRTL ? 10 : 0,
          }}
        >
          <MaterialIcons name={isRTL ? "arrow-forward" : "arrow-back"} size={20} color="#1e293b" />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 20, fontWeight: '800', color: '#1e293b', textAlign: isRTL ? 'right' : 'left' }}>
            {t('admin.analytics.title')}
          </Text>
          <Text style={{ fontSize: 11, color: '#64748b', textAlign: isRTL ? 'right' : 'left' }}>
            {t('admin.analytics.subtitle')}
          </Text>
        </View>
        <Pressable
          onPress={() => router.push('/(tabs)/home')}
          style={{
            width: 36,
            height: 36,
            borderRadius: 8,
            backgroundColor: '#f1f5f9',
            alignItems: 'center',
            justifyContent: 'center',
            marginLeft: isRTL ? 0 : 8,
            marginRight: isRTL ? 8 : 0,
          }}
        >
          <MaterialIcons name="home" size={20} color="#6366f1" />
        </Pressable>
      </View>

      {/* Tabs */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{
          backgroundColor: '#ffffff',
          borderBottomWidth: 1,
          borderBottomColor: '#e2e8f0',
        }}
        contentContainerStyle={{ paddingHorizontal: 10, paddingVertical: 5 }}
      >
        {tabs.map((tab) => (
          <Pressable
            key={tab.id}
            onPress={() => setActiveTab(tab.id)}
            style={{
              paddingHorizontal: 10,
              paddingVertical: 6,
              borderRadius: 8,
              backgroundColor: activeTab === tab.id ? '#6366f1' : 'transparent',
              marginRight: isRTL ? 0 : 5,
              marginLeft: isRTL ? 5 : 0,
              flexDirection: isRTL ? 'row-reverse' : 'row',
              alignItems: 'center',
              minHeight: 32,
            }}
          >
            <MaterialIcons
              name={tab.icon}
              size={14}
              color={activeTab === tab.id ? '#ffffff' : '#64748b'}
              style={{ marginRight: isRTL ? 0 : 4, marginLeft: isRTL ? 4 : 0 }}
            />
            <Text style={{
              fontSize: 11,
              fontWeight: '600',
              color: activeTab === tab.id ? '#ffffff' : '#64748b',
            }}>
              {tab.label}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      {/* Content */}
      {loading && !refreshing ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color="#6366f1" />
        </View>
      ) : (
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 20, paddingTop: 16 }}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          showsVerticalScrollIndicator={true}
        >
          {renderContent()}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}
