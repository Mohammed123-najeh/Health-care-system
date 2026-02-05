import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  SafeAreaView,
  Pressable,
  Alert,
  ActivityIndicator,
  FlatList,
  RefreshControl,
  ScrollView,
  Modal,
  Share,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import conversationReportService from '../services/conversationReportService';
import Sidebar from '../components/Sidebar';

const PRIMARY_COLOR = '#009688';
const PRIMARY_DARK = '#00796B';
const BACKGROUND_COLOR = '#F8F9FA';

export default function ConversationReports() {
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedReport, setSelectedReport] = useState(null);
  const [showReportModal, setShowReportModal] = useState(false);
  const [deletingReportId, setDeletingReportId] = useState(null);

  useEffect(() => {
    loadReports();
  }, []);

  const loadReports = async () => {
    try {
      setLoading(true);
      const response = await conversationReportService.getReports({ per_page: 50 });
      
      if (response.status === 'success') {
        setReports(response.data.reports || []);
      } else {
        throw new Error(response.message || 'Failed to load reports');
      }
    } catch (error) {
      console.error('Failed to load reports:', error);
      Alert.alert('خطأ', 'فشل في تحميل التقارير. يرجى المحاولة مرة أخرى.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadReports();
  };

  const handleDeleteReport = (reportId) => {
    Alert.alert(
      'حذف التقرير',
      'هل أنت متأكد من حذف هذا التقرير؟ لا يمكن التراجع عن هذا الإجراء.',
      [
        { text: 'إلغاء', style: 'cancel' },
        {
          text: 'حذف',
          style: 'destructive',
          onPress: async () => {
            try {
              setDeletingReportId(reportId);
              await conversationReportService.deleteReport(reportId);
              setReports(prev => prev.filter(r => r.id !== reportId));
              Alert.alert('نجح!', 'تم حذف التقرير بنجاح.');
            } catch (error) {
              console.error('Failed to delete report:', error);
              Alert.alert('خطأ', 'فشل في حذف التقرير. يرجى المحاولة مرة أخرى.');
            } finally {
              setDeletingReportId(null);
            }
          },
        },
      ]
    );
  };

  const handleViewReport = (report) => {
    setSelectedReport(report);
    setShowReportModal(true);
  };

  const handleShareReport = async (report) => {
    try {
      const reportText = report.human_readable_report || 'No report content available';
      await Share.share({
        message: reportText,
        title: 'Medical Conversation Report',
      });
    } catch (error) {
      console.error('Failed to share report:', error);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'غير متاح';
    const date = new Date(dateString);
    return date.toLocaleDateString('ar-SA', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const renderReportCard = ({ item: report }) => {
    const isDeleting = deletingReportId === report.id;
    const messageCount = Array.isArray(report.conversation_data) 
      ? report.conversation_data.length 
      : 0;

    return (
      <Pressable
        onPress={() => handleViewReport(report)}
        disabled={isDeleting}
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: 16,
          padding: 20,
          marginBottom: 16,
          marginHorizontal: 20,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.1,
          shadowRadius: 8,
          elevation: 4,
          borderWidth: 1,
          borderColor: '#E5E7EB',
          opacity: isDeleting ? 0.5 : 1,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 12 }}>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
              <View style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                backgroundColor: `${PRIMARY_COLOR}15`,
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: 12,
              }}>
                <MaterialIcons name="description" size={20} color={PRIMARY_COLOR} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 16, fontWeight: '700', color: '#1F2937', marginBottom: 4 }}>
                  تقرير المحادثة الطبية
                </Text>
                <Text style={{ fontSize: 12, color: '#6B7280' }}>
                  {formatDate(report.generated_at || report.created_at)}
                </Text>
              </View>
            </View>

            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 }}>
              <MaterialIcons name="chat" size={16} color="#6B7280" style={{ marginRight: 6 }} />
              <Text style={{ fontSize: 13, color: '#6B7280' }}>
                {messageCount} رسالة
              </Text>
              <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: '#6B7280', marginHorizontal: 8 }} />
              <MaterialIcons name="check-circle" size={16} color="#10B981" style={{ marginRight: 6 }} />
              <Text style={{ fontSize: 13, color: '#10B981', fontWeight: '600' }}>
                {report.status === 'completed' ? 'مكتمل' : report.status}
              </Text>
            </View>
          </View>
        </View>

        <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
          <Pressable
            onPress={() => handleViewReport(report)}
            style={{
              flex: 1,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: `${PRIMARY_COLOR}15`,
              paddingVertical: 10,
              paddingHorizontal: 16,
              borderRadius: 12,
            }}
          >
            <MaterialIcons name="visibility" size={18} color={PRIMARY_COLOR} style={{ marginRight: 6 }} />
            <Text style={{ color: PRIMARY_COLOR, fontSize: 14, fontWeight: '600' }}>عرض</Text>
          </Pressable>

          <Pressable
            onPress={() => handleShareReport(report)}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: '#F3F4F6',
              paddingVertical: 10,
              paddingHorizontal: 16,
              borderRadius: 12,
            }}
          >
            <MaterialIcons name="share" size={18} color="#6B7280" style={{ marginRight: 6 }} />
            <Text style={{ color: '#6B7280', fontSize: 14, fontWeight: '600' }}>مشاركة</Text>
          </Pressable>

          <Pressable
            onPress={() => handleDeleteReport(report.id)}
            disabled={isDeleting}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: '#FEE2E2',
              paddingVertical: 10,
              paddingHorizontal: 16,
              borderRadius: 12,
            }}
          >
            {isDeleting ? (
              <ActivityIndicator size="small" color="#EF4444" />
            ) : (
              <>
                <MaterialIcons name="delete" size={18} color="#EF4444" style={{ marginRight: 6 }} />
                <Text style={{ color: '#EF4444', fontSize: 14, fontWeight: '600' }}>حذف</Text>
              </>
            )}
          </Pressable>
        </View>
      </Pressable>
    );
  };

  const renderEmptyState = () => (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 80 }}>
      <View style={{
        width: 100,
        height: 100,
        borderRadius: 50,
        backgroundColor: `${PRIMARY_COLOR}15`,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 24,
      }}>
        <MaterialIcons name="description" size={48} color={PRIMARY_COLOR} />
      </View>
      <Text style={{ fontSize: 20, fontWeight: '700', color: '#1F2937', marginBottom: 8, textAlign: 'center' }}>
        لا توجد تقارير بعد
      </Text>
      <Text style={{ fontSize: 15, color: '#6B7280', textAlign: 'center', marginBottom: 24, paddingHorizontal: 40 }}>
        قم بإنشاء تقرير من محادثة مع د. ميدجما لعرضه هنا
      </Text>
      <Pressable
        onPress={() => router.push('/(tabs)/dr-gemini')}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: PRIMARY_COLOR,
          paddingVertical: 14,
          paddingHorizontal: 24,
          borderRadius: 16,
          shadowColor: PRIMARY_COLOR,
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.3,
          shadowRadius: 8,
          elevation: 5,
        }}
      >
        <MaterialIcons name="chat" size={20} color="#FFFFFF" style={{ marginRight: 8 }} />
        <Text style={{ color: '#FFFFFF', fontSize: 16, fontWeight: '700' }}>
          ابدأ محادثة جديدة
        </Text>
      </Pressable>
    </View>
  );

  const toggleSidebar = () => {
    setSidebarVisible(!sidebarVisible);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: BACKGROUND_COLOR }}>
      {/* Header */}
      <View style={{
        backgroundColor: '#FFFFFF',
        paddingHorizontal: 20,
        paddingVertical: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#E5E7EB',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 2,
      }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Pressable
            onPress={toggleSidebar}
            style={{
              width: 44,
              height: 44,
              borderRadius: 22,
              backgroundColor: '#F3F4F6',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <MaterialIcons name="menu" size={24} color="#1F2937" />
          </Pressable>

          <View style={{ flex: 1, marginHorizontal: 16, alignItems: 'center' }}>
            <Text style={{ fontSize: 22, fontWeight: '800', color: '#1F2937' }}>
              تقارير المحادثات
            </Text>
            <Text style={{ fontSize: 12, color: '#6B7280', marginTop: 4 }}>
              {reports.length} تقرير
            </Text>
          </View>

          <View style={{ width: 44 }} />
        </View>
      </View>

      {/* Reports List */}
      {loading ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator size="large" color={PRIMARY_COLOR} />
          <Text style={{ marginTop: 16, color: '#6B7280', fontSize: 15 }}>
            جاري التحميل...
          </Text>
        </View>
      ) : reports.length === 0 ? (
        renderEmptyState()
      ) : (
        <FlatList
          data={reports}
          renderItem={renderReportCard}
          keyExtractor={(item) => `report-${item.id}`}
          contentContainerStyle={{ paddingVertical: 20 }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[PRIMARY_COLOR]}
            />
          }
        />
      )}

      {/* Report Detail Modal */}
      <Modal
        visible={showReportModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowReportModal(false)}
      >
        <SafeAreaView style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
          <View style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: 20,
            paddingVertical: 16,
            borderBottomWidth: 1,
            borderBottomColor: '#E5E7EB',
          }}>
            <Text style={{ fontSize: 20, fontWeight: '700', color: '#1F2937' }}>
              تفاصيل التقرير
            </Text>
            <Pressable
              onPress={() => setShowReportModal(false)}
              style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                backgroundColor: '#F3F4F6',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <MaterialIcons name="close" size={24} color="#1F2937" />
            </Pressable>
          </View>

          {selectedReport && (
            <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 20 }}>
              {/* Report Info */}
              <View style={{
                backgroundColor: `${PRIMARY_COLOR}10`,
                borderRadius: 12,
                padding: 16,
                marginBottom: 20,
              }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                  <MaterialIcons name="calendar-today" size={18} color={PRIMARY_COLOR} style={{ marginRight: 8 }} />
                  <Text style={{ fontSize: 14, color: '#6B7280' }}>
                    {formatDate(selectedReport.generated_at || selectedReport.created_at)}
                  </Text>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <MaterialIcons name="chat" size={18} color={PRIMARY_COLOR} style={{ marginRight: 8 }} />
                  <Text style={{ fontSize: 14, color: '#6B7280' }}>
                    {Array.isArray(selectedReport.conversation_data) 
                      ? `${selectedReport.conversation_data.length} رسالة`
                      : 'غير متاح'}
                  </Text>
                </View>
              </View>

              {/* Human Readable Report */}
              <View style={{ marginBottom: 20 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
                  <MaterialIcons name="description" size={20} color={PRIMARY_COLOR} style={{ marginRight: 8 }} />
                  <Text style={{ fontSize: 18, fontWeight: '700', color: '#1F2937' }}>
                    التقرير الطبي
                  </Text>
                </View>
                <View style={{
                  backgroundColor: '#F9FAFB',
                  borderRadius: 12,
                  padding: 16,
                  borderWidth: 1,
                  borderColor: '#E5E7EB',
                }}>
                  <Text style={{
                    fontSize: 15,
                    color: '#374151',
                    lineHeight: 24,
                    textAlign: 'right',
                  }}>
                    {selectedReport.human_readable_report || 'لا يوجد محتوى متاح'}
                  </Text>
                </View>
              </View>

              {/* Actions */}
              <View style={{ flexDirection: 'row', gap: 12 }}>
                <Pressable
                  onPress={() => handleShareReport(selectedReport)}
                  style={{
                    flex: 1,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: PRIMARY_COLOR,
                    paddingVertical: 14,
                    borderRadius: 12,
                  }}
                >
                  <MaterialIcons name="share" size={20} color="#FFFFFF" style={{ marginRight: 8 }} />
                  <Text style={{ color: '#FFFFFF', fontSize: 15, fontWeight: '600' }}>مشاركة</Text>
                </Pressable>
              </View>
            </ScrollView>
          )}
        </SafeAreaView>
      </Modal>

      <Sidebar visible={sidebarVisible} onClose={toggleSidebar} currentScreen="/(tabs)/conversation-reports" />
    </SafeAreaView>
  );
}

