import React, { useEffect, useState, useRef } from 'react';
import { 
  View, 
  Text, 
  ScrollView, 
  Pressable, 
  Alert,
  ActivityIndicator,
  Image,
  TouchableOpacity,
  RefreshControl,
  FlatList,
  Linking,
  Share,
  Platform
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Sharing from 'expo-sharing';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import i18n from '../i18n/i18n.config';
import labReportService from '../services/labReportService';
import doctorPatientDataService from '../services/doctorPatientDataService';
import Sidebar from '../components/Sidebar';
import LabValueCard from '../components/LabValueCard';
import VitalsCard from '../components/VitalsCard';
import TrendComparisonCard from '../components/TrendComparisonCard';
import KeyFindingsCard from '../components/KeyFindingsCard';
import HealthTrendChart from '../components/HealthTrendChart';
import ReportChatBot from '../components/ReportChatBot';
import LabValueActionSheet from '../components/LabValueActionSheet';
import TranslationModal from '../components/TranslationModal';
import translationService from '../services/translationService';

// Heuristic: text likely already in Arabic
const looksLikeArabic = (s) => s && /[\u0600-\u06FF]/.test(s);
const isArabicLang = () => (i18n.language === 'ar' || (i18n.language || '').startsWith('ar-'));

export default function ReportDetail() {
  const { t } = useTranslation();
  const { id, patientId } = useLocalSearchParams();
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [activeTab, setActiveTab] = useState('original');
  const [expandedLab, setExpandedLab] = useState(null);
  const [labValuesPage, setLabValuesPage] = useState(1);
  const [labValuesLoading, setLabValuesLoading] = useState(false);
  const [allLabValues, setAllLabValues] = useState([]);
  const [hasMoreLabValues, setHasMoreLabValues] = useState(true);
  const [signedFileUrl, setSignedFileUrl] = useState(null);
  const [labValuesFilter, setLabValuesFilter] = useState('all'); // 'all', 'normal', 'abnormal'
  const [chatBotLabContext, setChatBotLabContext] = useState(null); // Context for chatbot when opened from lab value
  const [actionSheetVisible, setActionSheetVisible] = useState(false);
  const [selectedLab, setSelectedLab] = useState(null);
  const [translationModalVisible, setTranslationModalVisible] = useState(false);
  const [translationTargetLanguage, setTranslationTargetLanguage] = useState('arabic');
  const [summaryAr, setSummaryAr] = useState(null); // Arabic translation of summary when lang=ar (for existing EN reports)
  const [translatedExplanations, setTranslatedExplanations] = useState({}); // { [labKey]: ar } for simple_explanation
  const summaryTranslateAttempted = useRef(false);
  const LAB_VALUES_PER_PAGE = 6;

  // Check if this is a doctor viewing a patient's report
  const isDoctorView = !!patientId;

  useEffect(() => {
    if (id) {
      loadReportDetails();
    }
  }, [id, patientId]);

  // Auto-poll for analysis completion when status is analyzing or pending
  useEffect(() => {
    // Only poll if report is analyzing or pending
    if (!report || !id || (report.status !== 'analyzing' && report.status !== 'pending')) {
      return;
    }

    console.log('🔄 Starting auto-poll for report analysis...', { reportId: id, status: report.status });

    let pollInterval;
    let timeoutId;
    let isMounted = true;
    let pollCount = 0;
    const MAX_POLL_ATTEMPTS = 100; // 100 attempts * 3 seconds = 5 minutes max

    // Poll every 3 seconds
    const startPolling = () => {
      pollInterval = setInterval(async () => {
        if (!isMounted) return;
        
        pollCount++;
        
        // Stop polling after max attempts
        if (pollCount > MAX_POLL_ATTEMPTS) {
          console.warn('⚠️ Max poll attempts reached, stopping polling');
          if (pollInterval) clearInterval(pollInterval);
          if (timeoutId) clearTimeout(timeoutId);
          return;
        }
        
        try {
          console.log('🔄 Polling for analysis status...', { attempt: pollCount });
          let response;
          
          if (isDoctorView && patientId) {
            response = await doctorPatientDataService.getPatientLabReport(patientId, id);
            if (response.status === 'success' && response.data) {
              const reportData = response.data.report || response.data;
              
              // If status changed to completed or failed, stop polling
              if (reportData.status === 'completed' || reportData.status === 'failed') {
                console.log('✅ Analysis complete! Status:', reportData.status);
                if (pollInterval) clearInterval(pollInterval);
                if (timeoutId) clearTimeout(timeoutId);
                
                if (isMounted) {
                  setReport(reportData);
                  // Reload full details to get all data
                  await loadReportDetails();
                }
                return;
              }
              
              // Update report if status is still analyzing/pending
              if (isMounted && (reportData.status === 'analyzing' || reportData.status === 'pending')) {
                setReport(reportData);
              }
            }
          } else {
            response = await labReportService.getReportDetails(id);
            if (response.status === 'success' && response.data) {
              // If status changed to completed or failed, stop polling
              if (response.data.status === 'completed' || response.data.status === 'failed') {
                console.log('✅ Analysis complete! Status:', response.data.status);
                if (pollInterval) clearInterval(pollInterval);
                if (timeoutId) clearTimeout(timeoutId);
                
                if (isMounted) {
                  setReport(response.data);
                  // Reload full details to get all data
                  await loadReportDetails();
                }
                return;
              }
              
              // Update report if status is still analyzing/pending
              if (isMounted && (response.data.status === 'analyzing' || response.data.status === 'pending')) {
                setReport(response.data);
              }
            } else if (response.status === 'error') {
              console.error('❌ Error response from API:', response.message);
              // Don't stop polling, but log the error
            }
          }
        } catch (error) {
          console.error('❌ Error polling for analysis status:', error);
          // Don't stop polling on error, just log it
        }
      }, 3000); // Poll every 3 seconds
    };

    startPolling();

    // Cleanup interval on unmount or when status changes
    return () => {
      isMounted = false;
      if (pollInterval) {
        console.log('🛑 Stopping auto-poll');
        clearInterval(pollInterval);
      }
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
    };
  }, [report?.status, report?.id, id, patientId, isDoctorView]);

  // Reset Arabic summary state when report changes
  useEffect(() => {
    setSummaryAr(null);
    summaryTranslateAttempted.current = false;
  }, [report?.id]);

  // When app language is Arabic, translate summary from English (for reports analyzed before ar support)
  useEffect(() => {
    const main = report?.structured_analysis?.patient_friendly_summary || report?.patient_friendly_summary || report?.simplified_summary;
    if (!isArabicLang() || !main || looksLikeArabic(main) || summaryTranslateAttempted.current) return;
    summaryTranslateAttempted.current = true;
    translationService.translate(main, 'english', 'arabic')
      .then((txt) => { if (txt && txt !== main) setSummaryAr(txt); })
      .catch(() => { summaryTranslateAttempted.current = false; });
  }, [report?.structured_analysis?.patient_friendly_summary, report?.patient_friendly_summary, report?.simplified_summary, i18n.language, report?.id]);

  const loadReportDetails = async () => {
    try {
      setLoading(true);
      let response;
      
      // Use doctor endpoint if patientId is provided (doctor viewing patient's report)
      if (isDoctorView) {
        console.log('👨‍⚕️ Loading report via doctor endpoint:', { reportId: id, patientId });
        response = await doctorPatientDataService.getPatientLabReport(patientId, id);
        // The doctor endpoint returns data in a different structure: { report: {...}, signed_url: "...", doctor_notes: [...] }
        if (response.status === 'success' && response.data) {
          // Extract the report from the nested structure
          const reportData = response.data.report || response.data;
          setReport(reportData);
          
          // Get signed URL from doctor endpoint response
          if (response.data.signed_url) {
            setSignedFileUrl(response.data.signed_url);
            console.log('✅ Signed URL loaded from doctor endpoint');
          }
          
          // Initialize lab values pagination
          if (reportData?.structured_analysis?.extracted_labs) {
            const allLabs = reportData.structured_analysis.extracted_labs;
            setAllLabValues(allLabs);
            setHasMoreLabValues(allLabs.length > LAB_VALUES_PER_PAGE);
            setLabValuesPage(1);
          }
          
          // Don't call loadSignedUrl since we already have it
          return;
        }
      } else {
        // Regular patient endpoint
        response = await labReportService.getReportDetails(id);
      }
      
      console.log('📊 Full API Response:', JSON.stringify(response, null, 2));
      
      if (response.status === 'success') {
        console.log('📄 Report Data:', JSON.stringify(response.data, null, 2));
        console.log('🔍 Structured Analysis:', response.data?.structured_analysis);
        setReport(response.data);
        
        // Initialize lab values pagination
        if (response.data?.structured_analysis?.extracted_labs) {
          const allLabs = response.data.structured_analysis.extracted_labs;
          setAllLabValues(allLabs);
          setHasMoreLabValues(allLabs.length > LAB_VALUES_PER_PAGE);
          setLabValuesPage(1);
        }

        // Fetch signed URL for viewing the original file
        loadSignedUrl();
      } else {
        console.error('❌ API returned error status:', response);
        Alert.alert(t('reportDetail.error'), response.message || t('reportDetail.failedToLoadReportDetails'));
      }
    } catch (error) {
      console.error('Failed to load report details:', error);
      // Don't show alert if report exists (might just be a refresh error)
      if (!report) {
        Alert.alert('Error', error.message || 'Failed to load report details');
      }
    } finally {
      setLoading(false);
    }
  };

  const loadSignedUrl = async () => {
    try {
      let response;
      
      // Use doctor endpoint if patientId is provided
      if (isDoctorView) {
        // The signed URL should already be included in the report response
        // But if not, we can try to get it from the report data
        const reportResponse = await doctorPatientDataService.getPatientLabReport(patientId, id);
        if (reportResponse.status === 'success' && reportResponse.data?.signed_url) {
          setSignedFileUrl(reportResponse.data.signed_url);
          console.log('✅ Signed URL loaded from doctor endpoint');
          return;
        }
      } else {
        response = await labReportService.getSignedUrl(id);
        if (response.status === 'success') {
          setSignedFileUrl(response.data.signed_url);
          console.log('✅ Signed URL loaded');
        }
      }
    } catch (error) {
      console.error('Failed to load signed URL:', error);
      // Don't show alert, just log the error
      // User can still see analysis even if file viewing fails
    }
  };

  // Handle share lab value
  const handleShareLabValue = async () => {
    if (!selectedLab) return;

    try {
      const labName = selectedLab.simple_name || selectedLab.name || selectedLab.analyte || 'Unknown';
      const labValue = selectedLab.value || 'N/A';
      const labUnit = selectedLab.unit || '';
      const labRange = selectedLab.reference_range || 'N/A';
      const labStatus = selectedLab.flag || 'Unknown';
      const labExplanation = selectedLab.simple_explanation || '';
      
      const labInfo = `🔬 Lab Value Information

📋 Name: ${labName}
🔢 Value: ${labValue} ${labUnit}
📊 Reference Range: ${labRange}
✅ Status: ${labStatus}${labExplanation ? `\n\n💡 Explanation:\n${labExplanation}` : ''}

📱 From Health Tracker App`.trim();

      if (Platform.OS === 'web') {
        // For web, copy to clipboard
        if (navigator.clipboard) {
          await navigator.clipboard.writeText(labInfo);
          Alert.alert('✅ ' + t('reportDetail.copied'), t('reportDetail.labValueInfoCopied'));
        } else {
          // Fallback: show in alert
          Alert.alert('Lab Value Information', labInfo);
        }
      } else {
        // For mobile, use native share
        try {
          const isAvailable = await Sharing.isAvailableAsync();
          if (isAvailable) {
            const result = await Sharing.shareAsync({
              message: labInfo,
              title: `Lab Value: ${labName}`,
            });
            
            if (result.action === Sharing.SharingAction.shared) {
              console.log('Lab value shared successfully');
            }
          } else {
            // Fallback: use React Native Share API
            const shareResult = await Share.share({
              message: labInfo,
              title: `Lab Value: ${labName}`,
            });
            
            if (shareResult.action === Share.sharedAction) {
              console.log('Lab value shared successfully');
            }
          }
        } catch (shareError) {
          console.error('Share error:', shareError);
          // Final fallback: show in alert
          Alert.alert('Lab Value Information', labInfo);
        }
      }
    } catch (error) {
      console.error('Failed to share lab value:', error);
      Alert.alert('Error', `Failed to share lab value: ${error.message || 'Unknown error'}`);
    }
  };

  // Handle ask MedGemma
  const handleAskMedGemma = () => {
    if (selectedLab) {
      setChatBotLabContext(selectedLab);
      setActionSheetVisible(false);
    }
  };

  // Handle translate lab value
  const handleTranslateLabValue = () => {
    if (!selectedLab) return;

    // Close action sheet first
    setActionSheetVisible(false);

    // Show language selection
    const labName = selectedLab.simple_name || selectedLab.name || selectedLab.analyte || 'Lab Value';
    Alert.alert(
      t('reportDetail.translateLabValue'),
      t('reportDetail.translateLabValueTo', { labName }),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('reportDetail.arabic'),
          onPress: () => {
            setTranslationTargetLanguage('arabic');
            setTranslationModalVisible(true);
          },
        },
        {
          text: t('reportDetail.spanish'),
          onPress: () => {
            setTranslationTargetLanguage('spanish');
            setTranslationModalVisible(true);
          },
        },
        {
          text: t('reportDetail.french'),
          onPress: () => {
            setTranslationTargetLanguage('french');
            setTranslationModalVisible(true);
          },
        },
      ]
    );
  };

  const handleDownload = async () => {
    if (!signedFileUrl || !report) {
      Alert.alert(t('reportDetail.error'), t('reportDetail.fileUrlNotAvailable'));
      return;
    }

    try {
      const fileExtension = report.file_type;
      const fileName = `lab_report_${id}.${fileExtension}`;

      // Check if sharing is available
      const canShare = await Sharing.isAvailableAsync();
      
      if (!canShare) {
        Alert.alert('Error', 'Sharing is not available on this device');
        return;
      }

      Alert.alert(t('reportDetail.downloading'), t('reportDetail.pleaseWaitDownload'));

      // For Android, we'll download and then share (which saves to device)
      const FileSystemLegacy = require('expo-file-system/legacy');
      const fileUri = FileSystemLegacy.documentDirectory + fileName;
      const downloadResult = await FileSystemLegacy.downloadAsync(signedFileUrl, fileUri);

      if (downloadResult.status === 200) {
        Alert.alert(
          'Download Complete',
          `File ready to save: ${fileName}`,
          [
            {
              text: 'Save to Device',
              onPress: async () => {
                await Sharing.shareAsync(downloadResult.uri, {
                  UTI: fileExtension === 'pdf' ? 'com.adobe.pdf' : `image/${fileExtension}`,
                  mimeType: fileExtension === 'pdf' ? 'application/pdf' : `image/${fileExtension}`,
                });
              }
            },
            { text: t('common.cancel'), style: 'cancel' }
          ]
        );
      } else {
        Alert.alert(t('reportDetail.error'), t('reportDetail.failedToDownload'));
      }
    } catch (error) {
      console.error('Download error:', error);
      Alert.alert(t('reportDetail.error'), t('reportDetail.failedToDownload') + ': ' + error.message);
    }
  };

  const handleShare = async () => {
    if (!signedFileUrl || !report) {
      Alert.alert(t('reportDetail.error'), t('reportDetail.fileUrlNotAvailable'));
      return;
    }

    try {
      // Check if sharing is available
      const isAvailable = await Sharing.isAvailableAsync();
      
      if (!isAvailable) {
        Alert.alert('Error', 'Sharing is not available on this device');
        return;
      }

      const FileSystemLegacy = require('expo-file-system/legacy');
      
      // For images, we can share directly
      if (['jpg', 'jpeg', 'png'].includes(report.file_type.toLowerCase())) {
        const fileExtension = report.file_type;
        const fileName = `lab_report_${id}.${fileExtension}`;
        const fileUri = FileSystemLegacy.cacheDirectory + fileName;

        // Download to cache first
        const downloadResult = await FileSystemLegacy.downloadAsync(signedFileUrl, fileUri);

        if (downloadResult.status === 200) {
          await Sharing.shareAsync(downloadResult.uri, {
            dialogTitle: 'Share Lab Report',
            mimeType: `image/${fileExtension}`,
          });
        } else {
          throw new Error('Failed to download file for sharing');
        }
      } else {
        // For PDFs, download and share
        const fileExtension = report.file_type;
        const fileName = `lab_report_${id}.${fileExtension}`;
        const fileUri = FileSystemLegacy.cacheDirectory + fileName;

        const downloadResult = await FileSystemLegacy.downloadAsync(signedFileUrl, fileUri);

        if (downloadResult.status === 200) {
          await Sharing.shareAsync(downloadResult.uri, {
            dialogTitle: 'Share Lab Report',
            mimeType: 'application/pdf',
            UTI: 'com.adobe.pdf',
          });
        } else {
          throw new Error('Failed to download file for sharing');
        }
      }
    } catch (error) {
      console.error('Share error:', error);
      Alert.alert('Error', 'Failed to share file: ' + error.message);
    }
  };

  const loadMoreLabValues = () => {
    if (labValuesLoading || !hasMoreLabValues) return;
    
    setLabValuesLoading(true);
    
    // Simulate loading delay for better UX
    setTimeout(() => {
      const nextPage = labValuesPage + 1;
      const startIndex = (nextPage - 1) * LAB_VALUES_PER_PAGE;
      const endIndex = startIndex + LAB_VALUES_PER_PAGE;
      
      const remainingLabs = allLabValues.slice(startIndex, endIndex);
      const hasMore = endIndex < allLabValues.length;
      
      setLabValuesPage(nextPage);
      setHasMoreLabValues(hasMore);
      setLabValuesLoading(false);
    }, 500);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadReportDetails();
    setRefreshing(false);
  };

  const toggleSidebar = () => {
    setSidebarVisible(!sidebarVisible);
  };

  const handleDeleteReport = () => {
    if (!report) return;

    Alert.alert(
      t('reportDetail.deleteReport'),
      t('reportDetail.deleteReportConfirm') + ' ' + t('reportDetail.deleteReportConfirmDesc'),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('common.delete'),
          style: 'destructive',
          onPress: async () => {
            try {
              await labReportService.deleteReport(report.id);
              Alert.alert(t('common.success'), t('reportDetail.reportDeleted'), [
                { text: t('common.ok'), onPress: () => router.replace('/(tabs)/reports') }
              ]);
            } catch (error) {
              Alert.alert(t('reportDetail.error'), t('reportDetail.failedToDeleteReport'));
            }
          }
        }
      ]
    );
  };

  const handleAnalyzeReport = async () => {
    if (!report) return;

    // Check current status before attempting analysis
    if (report.status === 'analyzing') {
      Alert.alert(
        t('reportDetail.analysisInProgress'),
        t('reportDetail.analysisInProgressDesc') || 'The report is currently being analyzed. Please wait for it to complete.',
        [{ text: t('common.ok') }]
      );
      return;
    }

    if (report.status === 'completed') {
      Alert.alert(
        t('reportDetail.alreadyAnalyzed'),
        t('reportDetail.alreadyAnalyzedDesc') || 'This report has already been analyzed. Scroll down to view the results.',
        [{ text: t('common.ok') }]
      );
      return;
    }

    try {
      Alert.alert(
        t('reportDetail.startAnalysis'),
        t('reportDetail.analysisStartedDesc'),
        [
          { text: t('common.cancel'), style: 'cancel' },
          {
            text: t('reportDetail.startAnalysis'),
            onPress: async () => {
              try {
                const response = await labReportService.analyzeReport(report.id, i18n.language || 'en');
                
                // Handle different response statuses
                if (response.status === 'processing') {
                  Alert.alert(
                    t('common.success'),
                    t('reportDetail.analysisStarted') || 'Analysis started! The report is being processed in the background. Please wait a few moments and refresh to see results.',
                    [{ text: t('common.ok') }]
                  );
                  // Reload report details to show updated status
                  await loadReportDetails();
                } else if (response.status === 'success') {
                  // Already completed
                  Alert.alert(
                    t('common.success'),
                    t('reportDetail.alreadyAnalyzed') || 'Report has already been analyzed.',
                    [{ text: t('common.ok') }]
                  );
                  await loadReportDetails();
                } else {
                  Alert.alert(t('common.success'), t('reportDetail.analysisStarted'));
                  await loadReportDetails();
                }
              } catch (error) {
                console.error('Analysis error:', error);
                const errorMessage = error.message || error.response?.data?.message || t('reportDetail.failedToStartAnalysis');
                Alert.alert(t('reportDetail.error'), errorMessage);
              }
            }
          }
        ]
      );
    } catch (error) {
      Alert.alert(t('reportDetail.error'), t('reportDetail.failedToStartAnalysis'));
    }
  };

  const getStatusColor = (status) => {
    return labReportService.getStatusColor(status);
  };

  const getStatusText = (status) => {
    return labReportService.getStatusText(status);
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const renderLoadingState = () => (
    <View className="flex-1 items-center justify-center">
      <ActivityIndicator size="large" color="#3b82f6" />
      <Text className="text-gray-600 mt-4">{t('reportDetail.loadingReportDetails')}</Text>
    </View>
  );

  const renderPatientSummary = () => {
    const summary = report?.patient_friendly_summary || report?.simplified_summary;
    if (!summary) return null;
    const displaySummary = summaryAr ?? summary;

    return (
      <View style={{
        backgroundColor: '#ffffff',
        borderRadius: 16,
        padding: 20,
        marginVertical: 8,
        marginHorizontal: 16,
        shadowColor: '#10b981',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 12,
        elevation: 8,
        borderWidth: 1,
        borderColor: '#10b98120',
      }}>
        <LinearGradient
          colors={['#10b981', '#059669']}
          style={{ 
            position: 'absolute', 
            top: 0, 
            left: 0, 
            right: 0, 
            bottom: 0, 
            borderRadius: 16,
            opacity: 0.05,
          }}
        />
        
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
          <View style={{
            width: 48,
            height: 48,
            borderRadius: 24,
            backgroundColor: '#10b98115',
            alignItems: 'center',
            justifyContent: 'center',
            marginRight: 16,
          }}>
            <MaterialIcons name="lightbulb" size={24} color="#10b981" />
          </View>
          <Text style={{ fontSize: 20, fontWeight: '800', color: '#0f172a', flex: 1 }}>
            {t('reportDetail.patientFriendlySummary')}
          </Text>
          <View style={{
            paddingHorizontal: 12,
            paddingVertical: 6,
            borderRadius: 20,
            backgroundColor: '#10b98115',
          }}>
            <Text style={{ color: '#10b981', fontSize: 12, fontWeight: '700' }}>
              {t('reportDetail.aiPoweredAnalysis')}
            </Text>
          </View>
        </View>

        <Text style={{ 
          fontSize: 16, 
          color: '#374151', 
          lineHeight: 24,
          fontWeight: '500',
        }}>
          {displaySummary}
        </Text>
      </View>
    );
  };

  const renderNextSteps = () => {
    const nextSteps = report?.next_to_discuss || report?.recommendations;
    if (!nextSteps || !Array.isArray(nextSteps)) return null;

    return (
      <View style={{
        backgroundColor: '#ffffff',
        borderRadius: 16,
        padding: 20,
        marginVertical: 8,
        marginHorizontal: 16,
        shadowColor: '#3b82f6',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 12,
        elevation: 8,
        borderWidth: 1,
        borderColor: '#3b82f620',
      }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
          <View style={{
            width: 48,
            height: 48,
            borderRadius: 24,
            backgroundColor: '#3b82f615',
            alignItems: 'center',
            justifyContent: 'center',
            marginRight: 16,
          }}>
            <MaterialIcons name="assignment" size={24} color="#3b82f6" />
          </View>
          <Text style={{ fontSize: 20, fontWeight: '800', color: '#0f172a', flex: 1 }}>
            {t('reportDetail.nextStepsToDiscuss')}
          </Text>
        </View>

        {nextSteps.map((step, index) => (
          <View key={index} style={{ 
            marginBottom: 12, 
            paddingHorizontal: 16,
            paddingVertical: 12,
            backgroundColor: '#f8fafc',
            borderRadius: 12,
            borderLeftWidth: 4,
            borderLeftColor: '#3b82f6',
          }}>
            <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
              <MaterialIcons 
                name="check-circle-outline" 
                size={20} 
                color="#3b82f6" 
                style={{ marginRight: 12, marginTop: 2 }}
              />
              <Text style={{ 
                fontSize: 15, 
                color: '#374151', 
                flex: 1,
                lineHeight: 22,
                fontWeight: '500',
              }}>
                {typeof step === 'string' ? step : step.description || step.title}
              </Text>
            </View>
          </View>
        ))}
      </View>
    );
  };

  const renderMedicationsAndDiagnoses = () => {
    const medications = report?.medications || [];
    const diagnoses = report?.diagnoses_mentioned || [];

    if (medications.length === 0 && diagnoses.length === 0) return null;

    return (
      <View style={{ marginVertical: 8 }}>
        {/* Medications */}
        {medications.length > 0 && (
          <View style={{
            backgroundColor: '#ffffff',
            borderRadius: 16,
            padding: 20,
            marginVertical: 8,
            marginHorizontal: 16,
            shadowColor: '#8b5cf6',
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.15,
            shadowRadius: 12,
            elevation: 8,
            borderWidth: 1,
            borderColor: '#8b5cf620',
          }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
              <View style={{
                width: 48,
                height: 48,
                borderRadius: 24,
                backgroundColor: '#8b5cf615',
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: 16,
              }}>
                <MaterialIcons name="medication" size={24} color="#8b5cf6" />
              </View>
              <Text style={{ fontSize: 20, fontWeight: '800', color: '#0f172a', flex: 1 }}>
                {t('reportDetail.medicationsMentioned')}
              </Text>
            </View>

            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {medications.map((med, index) => (
                <View key={index} style={{
                  backgroundColor: '#8b5cf610',
                  borderRadius: 8,
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                  borderWidth: 1,
                  borderColor: '#8b5cf630',
                }}>
                  <Text style={{ fontSize: 14, color: '#8b5cf6', fontWeight: '600' }}>
                    {med}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Diagnoses */}
        {diagnoses.length > 0 && (
          <View style={{
            backgroundColor: '#ffffff',
            borderRadius: 16,
            padding: 20,
            marginVertical: 8,
            marginHorizontal: 16,
            shadowColor: '#f59e0b',
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.15,
            shadowRadius: 12,
            elevation: 8,
            borderWidth: 1,
            borderColor: '#f59e0b20',
          }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
              <View style={{
                width: 48,
                height: 48,
                borderRadius: 24,
                backgroundColor: '#f59e0b15',
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: 16,
              }}>
                <MaterialIcons name="medical-services" size={24} color="#f59e0b" />
              </View>
              <Text style={{ fontSize: 20, fontWeight: '800', color: '#0f172a', flex: 1 }}>
                Diagnoses Mentioned
              </Text>
            </View>

            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {diagnoses.map((diagnosis, index) => (
                <View key={index} style={{
                  backgroundColor: '#f59e0b10',
                  borderRadius: 8,
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                  borderWidth: 1,
                  borderColor: '#f59e0b30',
                }}>
                  <Text style={{ fontSize: 14, color: '#f59e0b', fontWeight: '600' }}>
                    {diagnosis}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}
      </View>
    );
  };

  const renderFindings = () => {
    if (!report?.analysis_result?.findings || !Array.isArray(report.analysis_result.findings)) return null;

    return (
      <View className="bg-white rounded-3xl p-6 mb-6" style={{
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 12,
        elevation: 5,
      }}>
        <View className="flex-row items-center mb-4">
          <View className="w-12 h-12 rounded-full items-center justify-center mr-4" style={{ backgroundColor: '#dbeafe' }}>
            <MaterialIcons name="analytics" size={24} color="#3b82f6" />
          </View>
          <Text className="text-xl font-bold text-gray-800">{t('reportDetail.keyFindings')}</Text>
        </View>

        {report.analysis_result.findings.map((finding, index) => (
          <View key={index} className="mb-3 last:mb-0">
            <View className="flex-row items-center justify-between p-3 bg-gray-50 rounded-lg">
              <View className="flex-1">
                <Text className="text-gray-800 font-medium">{finding.name}</Text>
                <Text className="text-gray-600 text-sm">{finding.value}</Text>
              </View>
              <View 
                className="px-3 py-1 rounded-full"
                style={{ 
                  backgroundColor: `${getStatusColor(finding.status)}20` 
                }}
              >
                <Text 
                  className="text-xs font-medium capitalize"
                  style={{ color: getStatusColor(finding.status) }}
                >
                  {finding.status}
                </Text>
              </View>
            </View>
          </View>
        ))}
      </View>
    );
  };

  const renderPendingAnalysis = () => {
    // Check if analysis has been stuck for too long (more than 5 minutes)
    const reportCreatedAt = report?.created_at ? new Date(report.created_at).getTime() : null;
    const isStuck = report?.status === 'analyzing' && reportCreatedAt && 
      (Date.now() - reportCreatedAt) > 5 * 60 * 1000;

    return (
      <View className="bg-white rounded-3xl p-6 mb-6" style={{
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 12,
        elevation: 5,
      }}>
        <View className="items-center py-8">
          <View className="w-20 h-20 rounded-full bg-blue-100 items-center justify-center mb-4">
            <MaterialIcons name="hourglass-empty" size={40} color="#3b82f6" />
          </View>
          <Text className="text-gray-800 text-lg font-medium mb-2">
            {report.status === 'pending' ? 'Ready for Analysis' : 'Analysis in Progress'}
          </Text>
          <Text className="text-gray-500 text-center mb-6">
            {report.status === 'pending' 
              ? 'Your lab report has been uploaded successfully. Start the AI analysis to get insights and recommendations.'
              : isStuck
                ? 'Analysis is taking longer than expected. This might indicate the queue worker is not running. Please check your backend setup or try refreshing.'
                : 'Our AI is analyzing your lab report. This may take a few minutes. The results will appear automatically when ready - no need to refresh!'
            }
          </Text>
          
          {report.status === 'pending' && (
            <Pressable
              onPress={handleAnalyzeReport}
              className="flex-row items-center px-6 py-3 bg-blue-500 rounded-xl"
            >
              <MaterialIcons name="play-arrow" size={20} color="white" />
              <Text className="text-white font-medium ml-2">{t('reportDetail.startAnalysis')}</Text>
            </Pressable>
          )}

          {report.status === 'analyzing' && (
            <>
              <View style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: '#eff6ff',
                paddingHorizontal: 20,
                paddingVertical: 12,
                borderRadius: 12,
                borderWidth: 1,
                borderColor: '#bfdbfe',
                marginBottom: isStuck ? 12 : 0,
              }}>
                <ActivityIndicator size="small" color="#3b82f6" />
                <Text style={{
                  color: '#3b82f6',
                  fontWeight: '600',
                  marginLeft: 12,
                  fontSize: 15
                }}>
                  {t('reportDetail.analyzingInProgress') || 'Analyzing report... Results will appear automatically when ready.'}
                </Text>
              </View>

              {/* Show retry option if stuck */}
              {isStuck && (
                <View style={{ marginTop: 12, width: '100%', alignItems: 'center' }}>
                  <Pressable
                    onPress={async () => {
                      // Refresh the report status
                      await loadReportDetails();
                      // If still analyzing, try to retry analysis
                      if (report?.status === 'analyzing') {
                        Alert.alert(
                          t('reportDetail.retryAnalysis') || 'Retry Analysis',
                          t('reportDetail.retryAnalysisDesc') || 'The analysis appears to be stuck. Would you like to retry?',
                          [
                            { text: t('common.cancel') || 'Cancel', style: 'cancel' },
                            {
                              text: t('reportDetail.retry') || 'Retry',
                              onPress: async () => {
                                try {
                                  // Reset status to pending and retry
                                  await labReportService.analyzeReport(id, i18n.language || 'en');
                                  Alert.alert(
                                    t('reportDetail.success') || 'Success',
                                    t('reportDetail.retryStarted') || 'Analysis restarted. Please wait...'
                                  );
                                  await loadReportDetails();
                                } catch (error) {
                                  Alert.alert(
                                    t('common.error') || 'Error',
                                    error.message || t('reportDetail.retryFailed') || 'Failed to retry analysis'
                                  );
                                }
                              }
                            }
                          ]
                        );
                      }
                    }}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      backgroundColor: '#fef3c7',
                      paddingHorizontal: 16,
                      paddingVertical: 10,
                      borderRadius: 10,
                      borderWidth: 1,
                      borderColor: '#fbbf24',
                    }}
                  >
                    <MaterialIcons name="refresh" size={18} color="#d97706" />
                    <Text style={{
                      color: '#92400e',
                      fontWeight: '600',
                      marginLeft: 8,
                      fontSize: 14
                    }}>
                      {t('reportDetail.refreshStatus') || 'Refresh Status'}
                    </Text>
                  </Pressable>
                </View>
              )}

              {/* Manual refresh button (always show for analyzing) */}
              <Pressable
                onPress={async () => {
                  setRefreshing(true);
                  try {
                    await loadReportDetails();
                  } catch (error) {
                    console.error('Failed to refresh report:', error);
                    Alert.alert(
                      t('common.error') || 'Error',
                      t('reportDetail.refreshFailed') || 'Failed to refresh report status'
                    );
                  } finally {
                    setRefreshing(false);
                  }
                }}
                disabled={refreshing}
                style={{
                  marginTop: 12,
                  flexDirection: 'row',
                  alignItems: 'center',
                  backgroundColor: refreshing ? '#e0e7ff' : '#f0f9ff',
                  paddingHorizontal: 14,
                  paddingVertical: 8,
                  borderRadius: 8,
                  borderWidth: 1,
                  borderColor: refreshing ? '#c7d2fe' : '#bae6fd',
                  opacity: refreshing ? 0.7 : 1,
                }}
              >
                {refreshing ? (
                  <ActivityIndicator size="small" color="#0284c7" />
                ) : (
                  <MaterialIcons name="sync" size={16} color="#0284c7" />
                )}
                <Text style={{
                  color: '#0369a1',
                  fontWeight: '500',
                  marginLeft: 6,
                  fontSize: 13
                }}>
                  {refreshing ? (t('common.loading') || 'Refreshing...') : (t('reportDetail.manualRefresh') || 'Refresh Status')}
                </Text>
              </Pressable>
            </>
          )}
        </View>
      </View>
    );
  };

  // Enhanced Patient Summary with modern design
  const renderEnhancedPatientSummary = () => {
    console.log('🔍 Checking for patient summary:', {
      hasReport: !!report,
      hasStructuredAnalysis: !!report?.structured_analysis,
      hasPatientFriendlySummary: !!report?.structured_analysis?.patient_friendly_summary,
      structuredAnalysisKeys: report?.structured_analysis ? Object.keys(report.structured_analysis) : 'No structured analysis'
    });
    
    if (!report?.structured_analysis?.patient_friendly_summary) {
      console.log('❌ No patient friendly summary found');
      return null;
    }

    // Make content wider when Summary tab is active
    const isSummaryTab = activeTab === 'summary';
    const horizontalMargin = isSummaryTab ? 4 : 16;

    return (
      <View style={{ marginHorizontal: horizontalMargin, marginBottom: 20 }}>
        {/* Main Summary Card */}
        <LinearGradient
          colors={['#667eea', '#764ba2', '#f093fb']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{
            borderRadius: 24,
            padding: 24,
            shadowColor: '#667eea',
            shadowOffset: { width: 0, height: 12 },
            shadowOpacity: 0.3,
            shadowRadius: 24,
            elevation: 12,
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          {/* Background Pattern */}
          <View style={{
            position: 'absolute',
            top: -20,
            right: -20,
            width: 100,
            height: 100,
            borderRadius: 50,
            backgroundColor: 'rgba(255, 255, 255, 0.1)',
          }} />
          <View style={{
            position: 'absolute',
            bottom: -30,
            left: -30,
            width: 80,
            height: 80,
            borderRadius: 40,
            backgroundColor: 'rgba(255, 255, 255, 0.08)',
          }} />

          {/* Header Section */}
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 30 }}>
            <View style={{
              width: 56,
              height: 56,
              borderRadius: 28,
              backgroundColor: 'rgba(255, 255, 255, 0.25)',
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: 16,
              borderWidth: 2,
              borderColor: 'rgba(255, 255, 255, 0.3)',
            }}>
              <MaterialIcons name="health-and-safety" size={28} color="white" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 24, fontWeight: '900', color: 'white', marginBottom: 4 }}>
                {t('reportDetail.healthSummary')}
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <MaterialIcons name="auto-awesome" size={16} color="rgba(255, 255, 255, 0.9)" />
                <Text style={{ fontSize: 14, color: 'rgba(255, 255, 255, 0.9)', marginLeft: 6, fontWeight: '600' }}>
                  {t('reportDetail.aiPoweredAnalysis')}
                </Text>
              </View>
            </View>
            <View style={{
              paddingHorizontal: 12,
              paddingVertical: 6,
              borderRadius: 20,
              backgroundColor: 'rgba(255, 255, 255, 0.2)',
              borderWidth: 1,
              borderColor: 'rgba(255, 255, 255, 0.3)',
            }}>
              <Text style={{ color: 'white', fontSize: 12, fontWeight: '700' }}>
                {t('reportDetail.complete')}
              </Text>
            </View>
          </View>

          {/* Summary Content */}
          <View style={{
            backgroundColor: 'rgba(255, 255, 255, 0.95)',
            borderRadius: 20,
            padding: 20,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 8 },
            shadowOpacity: 0.15,
            shadowRadius: 16,
            elevation: 8,
            borderWidth: 1,
            borderColor: 'rgba(255, 255, 255, 0.5)',
          }}>
            <View style={{ flexDirection: 'row', alignItems: 'flex-start', marginBottom: 12 }}>
              <MaterialIcons name="psychology" size={20} color="#667eea" style={{ marginRight: 10, marginTop: 2 }} />
              <Text style={{
                fontSize: 14,
                fontWeight: '700',
                color: '#667eea',
                textTransform: 'uppercase',
                letterSpacing: 0.5,
              }}>
                {t('reportDetail.aiAnalysisSummary')}
              </Text>
            </View>
            <Text style={{
              fontSize: 16,
              lineHeight: 26,
              color: '#1f2937',
              fontWeight: '500',
            }}>
              {summaryAr ?? report.structured_analysis.patient_friendly_summary}
            </Text>
          </View>
        </LinearGradient>

        {/* Health Status Indicators */}
        <View style={{
          flexDirection: 'row',
          marginTop: 16,
          gap: 12,
        }}>
          <View style={{
            flex: 1,
            backgroundColor: '#f0f9ff',
            borderRadius: 16,
            padding: 16,
            borderWidth: 2,
            borderColor: '#0ea5e9',
            alignItems: 'center',
          }}>
            <MaterialIcons name="trending-up" size={24} color="#0ea5e9" />
            <Text style={{ fontSize: 12, fontWeight: '700', color: '#0ea5e9', marginTop: 8 }}>
              {t('reportDetail.trending')}
            </Text>
          </View>
          <View style={{
            flex: 1,
            backgroundColor: '#f0fdf4',
            borderRadius: 16,
            padding: 16,
            borderWidth: 2,
            borderColor: '#22c55e',
            alignItems: 'center',
          }}>
            <MaterialIcons name="verified" size={24} color="#22c55e" />
            <Text style={{ fontSize: 12, fontWeight: '700', color: '#22c55e', marginTop: 8 }}>
              VERIFIED
            </Text>
          </View>
          <View style={{
            flex: 1,
            backgroundColor: '#fef3c7',
            borderRadius: 16,
            padding: 16,
            borderWidth: 2,
            borderColor: '#f59e0b',
            alignItems: 'center',
          }}>
            <MaterialIcons name="schedule" size={24} color="#f59e0b" />
            <Text style={{ fontSize: 12, fontWeight: '700', color: '#f59e0b', marginTop: 8 }}>
              RECENT
            </Text>
          </View>
        </View>
      </View>
    );
  };

  // Enhanced Quick Stats Overview with Modern Design
  const renderQuickStats = () => {
    console.log('📊 Checking for quick stats:', {
      hasReport: !!report,
      hasStructuredAnalysis: !!report?.structured_analysis,
      extractedLabs: report?.structured_analysis?.extracted_labs?.length || 0,
      keyFindings: report?.structured_analysis?.key_findings?.length || 0
    });
    
    if (!report?.structured_analysis) {
      console.log('❌ No structured analysis for quick stats');
      return null;
    }

    const labs = report.structured_analysis.extracted_labs || [];
    const abnormalLabs = labs.filter(lab => lab.flag !== 'normal').length;
    const keyFindings = report.structured_analysis.key_findings || [];
    const highPriorityFindings = keyFindings.filter(finding => finding.priority === 'high').length;
    const normalLabs = labs.length - abnormalLabs;
    const criticalLabs = labs.filter(lab => lab.flag === 'critical' || lab.flag === 'high').length;

    return (
      <View style={{ marginHorizontal: 16, marginBottom: 20 }}>
        {/* Header */}
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
          <View style={{
            width: 40,
            height: 40,
            borderRadius: 20,
            backgroundColor: '#ddd6fe',
            alignItems: 'center',
            justifyContent: 'center',
            marginRight: 12
          }}>
            <MaterialIcons name="analytics" size={20} color="#7c3aed" />
          </View>
          <Text style={{ fontSize: 20, fontWeight: '800', color: '#0f172a', flex: 1 }}>
            {t('reportDetail.quickStatsOverview')}
          </Text>
        </View>

        {/* Main Stats Grid */}
        <View style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: 12,
          marginBottom: 16,
        }}>
          {/* Total Lab Tests */}
          <View style={{
            flex: 1,
            minWidth: '45%',
            backgroundColor: 'white',
            borderRadius: 20,
            padding: 20,
            shadowColor: '#f59e0b',
            shadowOffset: { width: 0, height: 8 },
            shadowOpacity: 0.15,
            shadowRadius: 16,
            elevation: 8,
            borderWidth: 2,
            borderColor: '#fef3c7',
            position: 'relative',
            overflow: 'hidden',
          }}>
            <View style={{
              position: 'absolute',
              top: -10,
              right: -10,
              width: 60,
              height: 60,
              borderRadius: 30,
              backgroundColor: '#fef3c7',
              opacity: 0.3,
            }} />
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
              <View style={{
                width: 36,
                height: 36,
                borderRadius: 18,
                backgroundColor: '#fef3c7',
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: 12,
              }}>
                <MaterialIcons name="science" size={20} color="#d97706" />
              </View>
              <Text style={{ fontSize: 12, fontWeight: '700', color: '#d97706', textTransform: 'uppercase' }}>
                {t('reportDetail.totalTests')}
              </Text>
            </View>
            <Text style={{ fontSize: 28, fontWeight: '900', color: '#92400e', marginBottom: 4 }}>
              {labs.length}
            </Text>
            <Text style={{ fontSize: 12, color: '#a16207', fontWeight: '600' }}>
              {t('reportDetail.labResults')}
            </Text>
          </View>

          {/* Normal Labs */}
          <View style={{
            flex: 1,
            minWidth: '45%',
            backgroundColor: 'white',
            borderRadius: 20,
            padding: 20,
            shadowColor: '#22c55e',
            shadowOffset: { width: 0, height: 8 },
            shadowOpacity: 0.15,
            shadowRadius: 16,
            elevation: 8,
            borderWidth: 2,
            borderColor: '#dcfce7',
            position: 'relative',
            overflow: 'hidden',
          }}>
            <View style={{
              position: 'absolute',
              top: -10,
              right: -10,
              width: 60,
              height: 60,
              borderRadius: 30,
              backgroundColor: '#dcfce7',
              opacity: 0.3,
            }} />
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
              <View style={{
                width: 36,
                height: 36,
                borderRadius: 18,
                backgroundColor: '#dcfce7',
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: 12,
              }}>
                <MaterialIcons name="check-circle" size={20} color="#16a34a" />
              </View>
              <Text style={{ fontSize: 12, fontWeight: '700', color: '#16a34a', textTransform: 'uppercase' }}>
                {t('reportDetail.normal')}
              </Text>
            </View>
            <Text style={{ fontSize: 28, fontWeight: '900', color: '#15803d', marginBottom: 4 }}>
              {normalLabs}
            </Text>
            <Text style={{ fontSize: 12, color: '#166534', fontWeight: '600' }}>
              {t('reportDetail.inRange')}
            </Text>
          </View>

          {/* Abnormal Labs */}
          <View style={{
            flex: 1,
            minWidth: '45%',
            backgroundColor: 'white',
            borderRadius: 20,
            padding: 20,
            shadowColor: '#dc2626',
            shadowOffset: { width: 0, height: 8 },
            shadowOpacity: 0.15,
            shadowRadius: 16,
            elevation: 8,
            borderWidth: 2,
            borderColor: '#fecaca',
            position: 'relative',
            overflow: 'hidden',
          }}>
            <View style={{
              position: 'absolute',
              top: -10,
              right: -10,
              width: 60,
              height: 60,
              borderRadius: 30,
              backgroundColor: '#fecaca',
              opacity: 0.3,
            }} />
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
              <View style={{
                width: 36,
                height: 36,
                borderRadius: 18,
                backgroundColor: '#fecaca',
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: 12,
              }}>
                <MaterialIcons name="warning" size={20} color="#dc2626" />
              </View>
              <Text style={{ fontSize: 12, fontWeight: '700', color: '#dc2626', textTransform: 'uppercase' }}>
                {t('reportDetail.abnormal')}
              </Text>
            </View>
            <Text style={{ fontSize: 28, fontWeight: '900', color: '#991b1b', marginBottom: 4 }}>
              {abnormalLabs}
            </Text>
            <Text style={{ fontSize: 12, color: '#7f1d1d', fontWeight: '600' }}>
              {t('reportDetail.needAttention')}
            </Text>
          </View>

          {/* Critical Labs */}
          <View style={{
            flex: 1,
            minWidth: '45%',
            backgroundColor: 'white',
            borderRadius: 20,
            padding: 20,
            shadowColor: '#7c2d12',
            shadowOffset: { width: 0, height: 8 },
            shadowOpacity: 0.15,
            shadowRadius: 16,
            elevation: 8,
            borderWidth: 2,
            borderColor: '#fed7aa',
            position: 'relative',
            overflow: 'hidden',
          }}>
            <View style={{
              position: 'absolute',
              top: -10,
              right: -10,
              width: 60,
              height: 60,
              borderRadius: 30,
              backgroundColor: '#fed7aa',
              opacity: 0.3,
            }} />
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
              <View style={{
                width: 36,
                height: 36,
                borderRadius: 18,
                backgroundColor: '#fed7aa',
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: 12,
              }}>
                <MaterialIcons name="priority-high" size={20} color="#ea580c" />
              </View>
              <Text style={{ fontSize: 12, fontWeight: '700', color: '#ea580c', textTransform: 'uppercase' }}>
                {t('reportDetail.highPriority')}
              </Text>
            </View>
            <Text style={{ fontSize: 28, fontWeight: '900', color: '#c2410c', marginBottom: 4 }}>
              {criticalLabs}
            </Text>
            <Text style={{ fontSize: 12, color: '#9a3412', fontWeight: '600' }}>
              {t('reportDetail.highPriority')}
            </Text>
          </View>
        </View>

        {/* Progress Bar for Overall Health */}
        <View style={{
          backgroundColor: 'white',
          borderRadius: 16,
          padding: 16,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.1,
          shadowRadius: 12,
          elevation: 5,
          borderWidth: 1,
          borderColor: '#e5e7eb',
        }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: '#374151' }}>
              {t('reportDetail.overallHealthStatus')}
            </Text>
            <Text style={{ fontSize: 14, fontWeight: '600', color: normalLabs > abnormalLabs ? '#16a34a' : '#dc2626' }}>
              {normalLabs > abnormalLabs ? t('reportDetail.good') : t('reportDetail.attentionNeeded')}
            </Text>
          </View>
          
          <View style={{
            height: 8,
            backgroundColor: '#f3f4f6',
            borderRadius: 4,
            overflow: 'hidden',
          }}>
            <View style={{
              height: '100%',
              width: `${(normalLabs / labs.length) * 100}%`,
              backgroundColor: normalLabs > abnormalLabs ? '#22c55e' : '#f59e0b',
              borderRadius: 4,
            }} />
          </View>
          
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}>
            <Text style={{ fontSize: 12, color: '#6b7280' }}>
              {normalLabs} {t('reportDetail.normal')}
            </Text>
            <Text style={{ fontSize: 12, color: '#6b7280' }}>
              {abnormalLabs} {t('reportDetail.abnormal')}
            </Text>
          </View>
        </View>
      </View>
    );
  };

  // Enhanced Medications and Diagnoses
  const renderEnhancedMedicationsAndDiagnoses = () => {
    const medications = report?.structured_analysis?.medications_mentioned || [];
    const diagnoses = report?.structured_analysis?.diagnoses_mentioned || [];

    if (medications.length === 0 && diagnoses.length === 0) return null;

    return (
      <View style={{
        backgroundColor: 'white',
        borderRadius: 20,
        marginHorizontal: 16,
        marginBottom: 16,
        padding: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 12,
        elevation: 5,
      }}>
        <Text style={{ fontSize: 20, fontWeight: '800', color: '#0f172a', marginBottom: 16 }}>
          {t('reportDetail.medicalInformation')}
        </Text>

        {medications.length > 0 && (
          <View style={{ marginBottom: medications.length > 0 && diagnoses.length > 0 ? 16 : 0 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
              <MaterialIcons name="medication" size={20} color="#059669" />
              <Text style={{ fontSize: 16, fontWeight: '700', color: '#059669', marginLeft: 8 }}>
                {t('reportDetail.medicationsMentioned')} ({medications.length})
              </Text>
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {medications.map((med, index) => (
                <View key={index} style={{
                  backgroundColor: '#ecfdf5',
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                  borderRadius: 20,
                  borderWidth: 1,
                  borderColor: '#d1fae5'
                }}>
                  <Text style={{ fontSize: 12, fontWeight: '600', color: '#065f46' }}>
                    {med}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {diagnoses.length > 0 && (
          <View>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
              <MaterialIcons name="healing" size={20} color="#dc2626" />
              <Text style={{ fontSize: 16, fontWeight: '700', color: '#dc2626', marginLeft: 8 }}>
                {t('reportDetail.diagnosesMentioned')} ({diagnoses.length})
              </Text>
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {diagnoses.map((diagnosis, index) => (
                <View key={index} style={{
                  backgroundColor: '#fef2f2',
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                  borderRadius: 20,
                  borderWidth: 1,
                  borderColor: '#fecaca'
                }}>
                  <Text style={{ fontSize: 12, fontWeight: '600', color: '#991b1b' }}>
                    {diagnosis}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}
      </View>
    );
  };

  // Enhanced Next Steps
  const renderEnhancedNextSteps = () => {
    const nextSteps = report?.structured_analysis?.next_to_discuss || [];

    if (nextSteps.length === 0) return null;

    return (
      <View style={{
        backgroundColor: 'white',
        borderRadius: 20,
        marginHorizontal: 16,
        marginBottom: 16,
        padding: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 12,
        elevation: 5,
      }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
          <View style={{
            width: 40,
            height: 40,
            borderRadius: 20,
            backgroundColor: '#ddd6fe',
            alignItems: 'center',
            justifyContent: 'center',
            marginRight: 12
          }}>
            <MaterialIcons name="list-alt" size={20} color="#7c3aed" />
          </View>
          <Text style={{ fontSize: 20, fontWeight: '800', color: '#0f172a' }}>
            {t('reportDetail.nextSteps')}
          </Text>
        </View>

        {nextSteps.map((step, index) => (
          <View key={index} style={{
            flexDirection: 'row',
            alignItems: 'flex-start',
            marginBottom: 12,
            padding: 16,
            backgroundColor: '#f8fafc',
            borderRadius: 12,
            borderLeftWidth: 4,
            borderLeftColor: '#7c3aed'
          }}>
            <View style={{
              width: 24,
              height: 24,
              borderRadius: 12,
              backgroundColor: '#7c3aed',
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: 12,
              marginTop: 2
            }}>
              <Text style={{ color: 'white', fontSize: 12, fontWeight: '700' }}>
                {index + 1}
              </Text>
            </View>
            <Text style={{
              flex: 1,
              fontSize: 14,
              lineHeight: 20,
              color: '#374151',
              fontWeight: '500'
            }}>
              {step}
            </Text>
          </View>
        ))}
      </View>
    );
  };

  // Enhanced Data Visualization Section
  const renderEnhancedDataVisualization = () => {
    if (!report?.structured_analysis) return null;

    const labs = report.structured_analysis.extracted_labs || [];
    const vitals = report.structured_analysis.vitals || {};

    // Prepare chart data for key lab values
    const chartData = labs.slice(0, 6).map(lab => ({
      label: lab.analyte,
      value: parseFloat(lab.value) || 0,
      unit: lab.unit,
      reference: lab.reference_range,
      description: lab.clinical_context || ''
    }));

    // Prepare vitals data
    const vitalsData = Object.entries(vitals).map(([key, value]) => ({
      label: key.replace(/_/g, ' ').toUpperCase(),
      value: parseFloat(value) || 0,
      unit: key.includes('pressure') ? 'mmHg' : key.includes('bmi') ? 'kg/m²' : '',
      description: ''
    }));

    return (
      <View style={{ marginBottom: 20 }}>
        {/* Key Lab Values Chart */}
        {chartData.length > 0 && (
          <HealthTrendChart 
            title={t('reportDetail.keyLabValues')} 
            data={chartData}
          />
        )}

        {/* Vitals Chart */}
        {vitalsData.length > 0 && (
          <HealthTrendChart 
            title={t('reportDetail.vitalSigns')} 
            data={vitalsData}
          />
        )}
      </View>
    );
  };

  // Original Report Viewer Component
  const renderOriginalReport = () => {
    if (!report?.original_file_url) {
      return (
        <View style={{ padding: 16 }}>
          <View style={{
            backgroundColor: 'white',
            borderRadius: 16,
            padding: 24,
            alignItems: 'center',
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.1,
            shadowRadius: 8,
            elevation: 3,
          }}>
            <MaterialIcons name="error-outline" size={48} color="#ef4444" />
              <Text style={{ fontSize: 16, fontWeight: '600', color: '#1f2937', marginTop: 12 }}>
              {t('reportDetail.originalFileNotAvailable')}
            </Text>
          </View>
        </View>
      );
    }

    const fileType = report.file_type?.toLowerCase();
    const isImage = ['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(fileType);
    const isPDF = fileType === 'pdf';

    return (
      <View style={{ padding: 16 }}>
        <View style={{
          backgroundColor: 'white',
          borderRadius: 16,
          padding: 16,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.1,
          shadowRadius: 12,
          elevation: 5,
        }}>
          {/* Header */}
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
            <View style={{
              width: 48,
              height: 48,
              borderRadius: 24,
              backgroundColor: '#667eea20',
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: 12,
            }}>
              <MaterialIcons name="insert-drive-file" size={24} color="#667eea" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 18, fontWeight: '700', color: '#1f2937' }}>
                {t('reportDetail.originalUploadedFile')}
              </Text>
              <Text style={{ fontSize: 14, color: '#6b7280', marginTop: 4 }}>
                {fileType?.toUpperCase()} • {report.file_size || 'Unknown size'}
              </Text>
            </View>
          </View>

          {/* Image Display */}
          {isImage && (
            <View style={{ borderRadius: 12, overflow: 'hidden', backgroundColor: '#f9fafb' }}>
              {signedFileUrl ? (
                <Image
                  source={{ uri: signedFileUrl }}
                  style={{
                    width: '100%',
                    height: 500,
                    resizeMode: 'contain',
                  }}
                  onError={(error) => {
                    console.error('Image load error:', error);
                    Alert.alert(t('reportDetail.error'), t('reportDetail.failedToLoadImage'));
                  }}
                />
              ) : (
                <View style={{ height: 500, alignItems: 'center', justifyContent: 'center' }}>
                  <ActivityIndicator size="large" color="#667eea" />
                  <Text style={{ fontSize: 14, color: '#6b7280', marginTop: 12 }}>
                    {t('reportDetail.loadingImage')}
                  </Text>
                </View>
              )}
            </View>
          )}

          {/* PDF Display */}
          {isPDF && (
            <View style={{
              borderRadius: 12,
              backgroundColor: '#f9fafb',
              padding: 32,
              alignItems: 'center',
              borderWidth: 2,
              borderColor: '#e5e7eb',
              borderStyle: 'dashed',
            }}>
              <MaterialIcons name="picture-as-pdf" size={64} color="#ef4444" />
              <Text style={{ fontSize: 16, fontWeight: '600', color: '#1f2937', marginTop: 16 }}>
                {t('reportDetail.pdfDocument')}
              </Text>
              <Text style={{ fontSize: 14, color: '#6b7280', marginTop: 8, textAlign: 'center' }}>
                {report.file_size || t('reportDetail.sizeUnknown')}
              </Text>
              <Pressable
                onPress={() => {
                  // Open PDF in browser or external viewer
                  if (signedFileUrl) {
                    Alert.alert(
                      t('reportDetail.openPdf'),
                      t('reportDetail.wouldYouLikeToOpenPdf'),
                      [
                        { text: t('common.cancel'), style: 'cancel' },
                        {
                          text: t('reportDetail.open'),
                          onPress: () => {
                            // This will be handled by the device's default PDF viewer
                            console.log('Opening PDF:', signedFileUrl);
                            // You can use Linking.openURL(signedFileUrl) here
                          }
                        }
                      ]
                    );
                  } else {
                    Alert.alert('Loading', 'Please wait while the PDF is being loaded...');
                  }
                }}
                disabled={!signedFileUrl}
                style={{
                  marginTop: 16,
                  backgroundColor: signedFileUrl ? '#667eea' : '#9ca3af',
                  paddingHorizontal: 24,
                  paddingVertical: 12,
                  borderRadius: 12,
                  flexDirection: 'row',
                  alignItems: 'center',
                }}
              >
                {signedFileUrl ? (
                  <>
                    <MaterialIcons name="open-in-new" size={20} color="white" />
                    <Text style={{ fontSize: 14, fontWeight: '600', color: 'white', marginLeft: 8 }}>
                      {t('reportDetail.openPdf')}
                    </Text>
                  </>
                ) : (
                  <>
                    <ActivityIndicator size="small" color="white" />
                    <Text style={{ fontSize: 14, fontWeight: '600', color: 'white', marginLeft: 8 }}>
                      {t('common.loading')}
                    </Text>
                  </>
                )}
              </Pressable>
            </View>
          )}

          {/* Download/Share Actions */}
          <View style={{ flexDirection: 'row', marginTop: 16, gap: 12 }}>
            <Pressable
              style={{
                flex: 1,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: signedFileUrl ? '#667eea' : '#9ca3af',
                paddingVertical: 12,
                borderRadius: 12,
              }}
              onPress={handleDownload}
              disabled={!signedFileUrl}
            >
              <MaterialIcons name="file-download" size={20} color="white" />
              <Text style={{ fontSize: 14, fontWeight: '600', color: 'white', marginLeft: 8 }}>
                {t('reportDetail.download')}
              </Text>
            </Pressable>

            <Pressable
              style={{
                flex: 1,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: signedFileUrl ? '#10b981' : '#9ca3af',
                paddingVertical: 12,
                borderRadius: 12,
              }}
              onPress={handleShare}
              disabled={!signedFileUrl}
            >
              <MaterialIcons name="share" size={20} color="white" />
              <Text style={{ fontSize: 14, fontWeight: '600', color: 'white', marginLeft: 8 }}>
                {t('reportDetail.share')}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    );
  };

  // Navigation Tabs Component
  const renderNavigationTabs = () => {
    const tabs = [
      { id: 'original', label: t('reportDetail.originalReport'), icon: 'insert-drive-file' },
      { id: 'summary', label: t('reportDetail.summary'), icon: 'description' },
      { id: 'overview', label: t('reportDetail.overview'), icon: 'analytics' },
      { id: 'lab-values', label: t('reportDetail.labValues'), icon: 'science' },
      { id: 'vitals', label: t('reportDetail.vitals'), icon: 'favorite' },
      { id: 'diagrams', label: t('reportDetail.diagrams'), icon: 'pie-chart' },
    ];

    return (
      <View style={{
        backgroundColor: 'white',
        marginHorizontal: 16,
        marginBottom: 8,
        borderRadius: 12,
        padding: 8,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 8,
        elevation: 3,
        borderWidth: 1,
        borderColor: '#f1f5f9',
      }}>
        {/* First Row - 3 buttons */}
        <View style={{ 
          flexDirection: 'row', 
          justifyContent: 'space-between', 
          marginBottom: 6 
        }}>
          {tabs.slice(0, 3).map((tab) => (
            <Pressable
              key={tab.id}
              onPress={() => setActiveTab(tab.id)}
              style={{
                flex: 1,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                paddingHorizontal: 6,
                paddingVertical: 8,
                marginHorizontal: 3,
                borderRadius: 8,
                backgroundColor: activeTab === tab.id ? '#667eea' : 'transparent',
                minHeight: 36,
              }}
            >
              <MaterialIcons 
                name={tab.icon} 
                size={14} 
                color={activeTab === tab.id ? 'white' : '#64748b'} 
                style={{ marginRight: 3 }}
              />
              <Text style={{
                fontSize: 10,
                fontWeight: activeTab === tab.id ? '700' : '600',
                color: activeTab === tab.id ? 'white' : '#64748b',
                textAlign: 'center',
              }}>
                {tab.label}
              </Text>
            </Pressable>
          ))}
        </View>

        {/* Second Row - 3 buttons */}
        <View style={{ 
          flexDirection: 'row', 
          justifyContent: 'space-between',
        }}>
          {tabs.slice(3, 6).map((tab) => (
            <Pressable
              key={tab.id}
              onPress={() => setActiveTab(tab.id)}
              style={{
                flex: 1,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                paddingHorizontal: 6,
                paddingVertical: 8,
                marginHorizontal: 3,
                borderRadius: 8,
                backgroundColor: activeTab === tab.id ? '#667eea' : 'transparent',
                minHeight: 36,
              }}
            >
              <MaterialIcons 
                name={tab.icon} 
                size={14} 
                color={activeTab === tab.id ? 'white' : '#64748b'} 
                style={{ marginRight: 3 }}
              />
              <Text style={{
                fontSize: 10,
                fontWeight: activeTab === tab.id ? '700' : '600',
                color: activeTab === tab.id ? 'white' : '#64748b',
                textAlign: 'center',
              }}>
                {tab.label}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
    );
  };

  // Enhanced Lab Values Component with Better Design and Pagination
  const renderEnhancedLabValues = () => {
    if (!allLabValues || allLabValues.length === 0) {
      return (
        <View style={{
          backgroundColor: 'white',
          borderRadius: 20,
          marginHorizontal: 16,
          marginBottom: 16,
          padding: 24,
          alignItems: 'center',
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 8 },
          shadowOpacity: 0.15,
          shadowRadius: 16,
          elevation: 8,
        }}>
          <MaterialIcons name="science" size={48} color="#94a3b8" />
          <Text style={{ fontSize: 18, fontWeight: '700', color: '#64748b', marginTop: 12 }}>
            {t('reportDetail.noLabValues')}
          </Text>
          <Text style={{ fontSize: 14, color: '#94a3b8', textAlign: 'center', marginTop: 8 }}>
            {t('reportDetail.noLabValuesDesc')}
          </Text>
        </View>
      );
    }

    // Calculate stats from all lab values
    const abnormalCount = allLabValues.filter(lab => lab.flag !== 'normal').length;
    const normalCount = allLabValues.length - abnormalCount;
    
    // Get current page of lab values to display
    const currentPageLabs = allLabValues.slice(0, labValuesPage * LAB_VALUES_PER_PAGE);

    return (
      <View style={{ marginBottom: 20 }}>
        {/* Header */}
        <View style={{
          backgroundColor: 'white',
          borderRadius: 20,
          marginHorizontal: 16,
          marginBottom: 16,
          padding: 20,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 8 },
          shadowOpacity: 0.15,
          shadowRadius: 16,
          elevation: 8,
        }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
            <View style={{
              width: 48,
              height: 48,
              borderRadius: 24,
              backgroundColor: '#e0f2fe',
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: 16,
            }}>
              <MaterialIcons name="science" size={24} color="#0369a1" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 20, fontWeight: '800', color: '#0f172a', marginBottom: 4 }}>
                {t('reportDetail.labValuesAnalysis')}
              </Text>
              <Text style={{ fontSize: 14, color: '#64748b' }}>
                {allLabValues.length} {t('reportDetail.testResultsAnalyzed')}
              </Text>
            </View>
            <View style={{
              paddingHorizontal: 12,
              paddingVertical: 6,
              borderRadius: 20,
              backgroundColor: abnormalCount > 0 ? '#fef2f2' : '#f0fdf4',
            }}>
              <Text style={{ 
                fontSize: 12, 
                fontWeight: '700', 
                color: abnormalCount > 0 ? '#dc2626' : '#16a34a' 
              }}>
                {abnormalCount > 0 ? `${abnormalCount} ${t('reportDetail.abnormal')}` : t('reportDetail.allNormal')}
              </Text>
            </View>
          </View>

          {/* Filter Buttons */}
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <Pressable 
              onPress={() => setLabValuesFilter('all')}
              style={{ 
                flex: 1, 
                backgroundColor: labValuesFilter === 'all' ? '#667eea' : '#f8fafc', 
                borderRadius: 12, 
                padding: 12,
                borderWidth: 2,
                borderColor: labValuesFilter === 'all' ? '#667eea' : '#e2e8f0',
              }}
            >
              <Text style={{ 
                fontSize: 18, 
                fontWeight: '800', 
                color: labValuesFilter === 'all' ? 'white' : '#64748b' 
              }}>
                {allLabValues.length}
              </Text>
              <Text style={{ 
                fontSize: 12, 
                color: labValuesFilter === 'all' ? 'white' : '#64748b', 
                fontWeight: '600' 
              }}>
{t('reportDetail.allValues')}
              </Text>
            </Pressable>
            
            <Pressable 
              onPress={() => setLabValuesFilter('normal')}
              style={{ 
                flex: 1, 
                backgroundColor: labValuesFilter === 'normal' ? '#16a34a' : '#f0fdf4', 
                borderRadius: 12, 
                padding: 12,
                borderWidth: 2,
                borderColor: labValuesFilter === 'normal' ? '#16a34a' : '#bbf7d0',
              }}
            >
              <Text style={{ 
                fontSize: 18, 
                fontWeight: '800', 
                color: labValuesFilter === 'normal' ? 'white' : '#16a34a' 
              }}>
                {normalCount}
              </Text>
              <Text style={{ 
                fontSize: 12, 
                color: labValuesFilter === 'normal' ? 'white' : '#166534', 
                fontWeight: '600' 
              }}>
                {t('reportDetail.normal')}
              </Text>
            </Pressable>
            
            <Pressable 
              onPress={() => setLabValuesFilter('abnormal')}
              style={{ 
                flex: 1, 
                backgroundColor: labValuesFilter === 'abnormal' ? '#dc2626' : '#fef2f2', 
                borderRadius: 12, 
                padding: 12,
                borderWidth: 2,
                borderColor: labValuesFilter === 'abnormal' ? '#dc2626' : '#fecaca',
              }}
            >
              <Text style={{ 
                fontSize: 18, 
                fontWeight: '800', 
                color: labValuesFilter === 'abnormal' ? 'white' : '#dc2626' 
              }}>
                {abnormalCount}
              </Text>
              <Text style={{ 
                fontSize: 12, 
                color: labValuesFilter === 'abnormal' ? 'white' : '#991b1b', 
                fontWeight: '600' 
              }}>
                {t('reportDetail.abnormal')}
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Lab Values List with Pagination */}
        <View style={{ paddingHorizontal: 16 }}>
          {currentPageLabs.filter(lab => {
            if (labValuesFilter === 'all') return true;
            if (labValuesFilter === 'normal') return lab.flag === 'normal';
            if (labValuesFilter === 'abnormal') return lab.flag !== 'normal';
            return true;
          }).map((lab, filteredIndex) => {
            // Use a unique key based on lab name/value combination
            const labKey = `${lab.name || lab.analyte || 'unknown'}_${lab.value}_${filteredIndex}`;
            const isExpanded = expandedLab === labKey;
              const getStatusColor = (flag) => {
                switch (flag) {
                  case 'normal': return '#16a34a';
                  case 'high': return '#dc2626';
                  case 'low': return '#ea580c';
                  case 'critical': return '#7c2d12';
                  default: return '#64748b';
                }
              };

              const getStatusBg = (flag) => {
                switch (flag) {
                  case 'normal': return '#f0fdf4';
                  case 'high': return '#fef2f2';
                  case 'low': return '#fff7ed';
                  case 'critical': return '#fef3c7';
                  default: return '#f8fafc';
                }
              };

              const getStatusIcon = (flag) => {
                switch (flag) {
                  case 'normal': return 'check-circle';
                  case 'high': return 'arrow-upward';
                  case 'low': return 'arrow-downward';
                  case 'critical': return 'warning';
                  default: return 'help';
                }
              };

              return (
                <View 
                  key={labKey}
                  style={{
                    backgroundColor: 'white',
                    borderRadius: 16,
                    padding: 16,
                    marginBottom: 12,
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: 4 },
                    shadowOpacity: 0.1,
                    shadowRadius: 12,
                    elevation: 5,
                    borderLeftWidth: 4,
                    borderLeftColor: getStatusColor(lab.flag),
                  }}
                >
                  <Pressable
                    onPress={() => {
                      if (isExpanded) {
                        setExpandedLab(null);
                      } else {
                        setExpandedLab(labKey);
                        const text = lab.simple_explanation;
                        if (isArabicLang() && text && !looksLikeArabic(text) && !translatedExplanations[labKey]) {
                          translationService.translate(text, 'english', 'arabic')
                            .then((txt) => { if (txt) setTranslatedExplanations(prev => ({ ...prev, [labKey]: txt })); });
                        }
                      }
                    }}
                    onLongPress={() => {
                      setSelectedLab(lab);
                      setActionSheetVisible(true);
                    }}
                    style={{ flex: 1 }}
                  >
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 16, fontWeight: '700', color: '#0f172a', marginBottom: 4 }}>
                          {lab.name || lab.analyte}
                        </Text>
                        {lab.clinical_context && (
                          <Text style={{ fontSize: 12, color: '#64748b', lineHeight: 16 }}>
                            {lab.clinical_context}
                          </Text>
                        )}
                      </View>
                    <View style={{
                      backgroundColor: getStatusBg(lab.flag),
                      paddingHorizontal: 8,
                      paddingVertical: 4,
                      borderRadius: 12,
                      flexDirection: 'row',
                      alignItems: 'center',
                    }}>
                      <MaterialIcons name={getStatusIcon(lab.flag)} size={14} color={getStatusColor(lab.flag)} />
                      <Text style={{ 
                        fontSize: 12, 
                        fontWeight: '600', 
                        color: getStatusColor(lab.flag),
                        marginLeft: 4,
                        textTransform: 'uppercase'
                      }}>
                        {lab.flag}
                      </Text>
                    </View>
                  </View>

                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <Text style={{ fontSize: 14, color: '#64748b', fontWeight: '600' }}>
                      {t('reportDetail.yourValue')}
                    </Text>
                    <Text style={{ fontSize: 14, color: '#64748b', fontWeight: '600' }}>
                      {t('reportDetail.referenceRange')}
                    </Text>
                  </View>

                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
                      <Text style={{ fontSize: 24, fontWeight: '800', color: getStatusColor(lab.flag) }}>
                        {lab.value}
                      </Text>
                      {lab.unit && (
                        <Text style={{ fontSize: 14, color: '#64748b', marginLeft: 4, fontWeight: '600' }}>
                          {lab.unit}
                        </Text>
                      )}
                    </View>
                    <Text style={{ fontSize: 14, color: '#64748b', fontWeight: '600' }}>
                      {lab.reference_range || 'N/A'}
                    </Text>
                  </View>

                  {/* Progress Bar */}
                  {lab.reference_range && (
                    <View style={{ marginTop: 12 }}>
                      <View style={{
                        height: 6,
                        backgroundColor: '#f1f5f9',
                        borderRadius: 3,
                        overflow: 'hidden',
                      }}>
                        <View style={{
                          height: '100%',
                          width: '70%', // This would be calculated based on actual value vs reference
                          backgroundColor: getStatusColor(lab.flag),
                          borderRadius: 3,
                        }} />
                      </View>
                    </View>
                  )}
                  </Pressable>

                  {/* Expandable Simple Explanation */}
                  {isExpanded && lab.simple_explanation && (
                    <View style={{
                      marginTop: 16,
                      padding: 16,
                      backgroundColor: '#f8fafc',
                      borderRadius: 12,
                      borderLeftWidth: 4,
                      borderLeftColor: '#3b82f6',
                    }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                        <MaterialIcons name="lightbulb" size={20} color="#3b82f6" />
                        <Text style={{ fontSize: 14, fontWeight: '700', color: '#1e40af', marginLeft: 8 }}>
                          {t('reportDetail.simpleExplanation')}
                        </Text>
                      </View>
                      <Text style={{ fontSize: 14, color: '#374151', lineHeight: 20 }}>
                        {translatedExplanations[labKey] || lab.simple_explanation}
                      </Text>
                    </View>
                  )}
                </View>
              );
            })
          }

          {/* Load More Button */}
          {hasMoreLabValues && (
            <View style={{ 
              paddingVertical: 20, 
              alignItems: 'center',
              backgroundColor: 'white',
              borderRadius: 16,
              marginBottom: 12,
              marginTop: 8,
            }}>
              {labValuesLoading ? (
                <>
                  <ActivityIndicator size="small" color="#667eea" />
                  <Text style={{ fontSize: 14, color: '#64748b', marginTop: 8 }}>
                    {t('reportDetail.loadingMoreLabValues')}
                  </Text>
                </>
              ) : (
                <Pressable
                  onPress={loadMoreLabValues}
                  style={{
                    backgroundColor: '#667eea',
                    paddingHorizontal: 24,
                    paddingVertical: 12,
                    borderRadius: 20,
                    flexDirection: 'row',
                    alignItems: 'center',
                  }}
                >
                  <MaterialIcons name="expand-more" size={20} color="white" />
                  <Text style={{ fontSize: 14, fontWeight: '600', color: 'white', marginLeft: 8 }}>
                    {t('reportDetail.loadMore')} ({allLabValues.length - currentPageLabs.length} {t('reportDetail.remaining')})
                  </Text>
                </Pressable>
              )}
            </View>
          )}
        </View>
      </View>
    );
  };

  // Diagrams Section with Pie Charts and Bar Charts
  const renderDiagrams = () => {
    if (!report?.structured_analysis) {
      return (
        <View style={{
          backgroundColor: 'white',
          borderRadius: 20,
          marginHorizontal: 16,
          marginBottom: 16,
          padding: 24,
          alignItems: 'center',
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 8 },
          shadowOpacity: 0.15,
          shadowRadius: 16,
          elevation: 8,
        }}>
          <MaterialIcons name="pie-chart" size={48} color="#94a3b8" />
          <Text style={{ fontSize: 18, fontWeight: '700', color: '#64748b', marginTop: 12 }}>
            No Analysis Data Available
          </Text>
          <Text style={{ fontSize: 14, color: '#94a3b8', textAlign: 'center', marginTop: 8 }}>
            Visual analysis will appear here once the report is analyzed
          </Text>
        </View>
      );
    }

    const labs = report.structured_analysis.extracted_labs || [];
    const vitals = report.structured_analysis.vitals || {};

    // Calculate lab distribution for pie chart
    const normalCount = labs.filter(lab => lab.flag === 'normal').length;
    const abnormalCount = labs.filter(lab => lab.flag !== 'normal').length;
    const totalLabs = labs.length;

    // Prepare bar chart data for key metrics
    const barChartData = [];
    if (labs.length > 0) {
      const criticalLabs = labs.filter(lab => lab.flag === 'critical').length;
      const highLabs = labs.filter(lab => lab.flag === 'high').length;
      const lowLabs = labs.filter(lab => lab.flag === 'low').length;
      
      barChartData.push(
        { name: 'Normal', value: normalCount, color: '#16a34a' },
        { name: 'High', value: highLabs, color: '#dc2626' },
        { name: 'Low', value: lowLabs, color: '#ea580c' },
        { name: 'Critical', value: criticalLabs, color: '#7c2d12' }
      );
    }

    return (
      <View style={{ marginBottom: 20 }}>
        {/* Header */}
        <View style={{
          backgroundColor: 'white',
          borderRadius: 20,
          marginHorizontal: 16,
          marginBottom: 16,
          padding: 20,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 8 },
          shadowOpacity: 0.15,
          shadowRadius: 16,
          elevation: 8,
        }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
            <View style={{
              width: 48,
              height: 48,
              borderRadius: 24,
              backgroundColor: '#f0f9ff',
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: 16,
            }}>
              <MaterialIcons name="pie-chart" size={24} color="#0ea5e9" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 20, fontWeight: '800', color: '#0f172a', marginBottom: 4 }}>
                {t('reportDetail.healthAnalysisCharts')}
              </Text>
              <Text style={{ fontSize: 14, color: '#64748b' }}>
                {t('reportDetail.visualOverview')}
              </Text>
            </View>
          </View>
        </View>

        {/* Pie Chart Section */}
        {totalLabs > 0 && (
          <View style={{
            backgroundColor: 'white',
            borderRadius: 20,
            marginHorizontal: 16,
            marginBottom: 16,
            padding: 20,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 8 },
            shadowOpacity: 0.15,
            shadowRadius: 16,
            elevation: 8,
          }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 20 }}>
              <MaterialIcons name="pie-chart" size={20} color="#0ea5e9" />
              <Text style={{ fontSize: 18, fontWeight: '700', color: '#0f172a', marginLeft: 8 }}>
                {t('reportDetail.labResultsOverview')}
              </Text>
            </View>

            {/* Simple Pie Chart Representation */}
            <View style={{ alignItems: 'center', marginBottom: 20 }}>
              <View style={{
                width: 120,
                height: 120,
                borderRadius: 60,
                backgroundColor: '#f1f5f9',
                justifyContent: 'center',
                alignItems: 'center',
                position: 'relative',
                marginBottom: 16,
              }}>
                {/* Pie chart segments using linear gradients */}
                <View style={{
                  position: 'absolute',
                  width: 120,
                  height: 120,
                  borderRadius: 60,
                  backgroundColor: '#16a34a',
                  opacity: normalCount / totalLabs,
                }} />
                <View style={{
                  position: 'absolute',
                  width: 120,
                  height: 120,
                  borderRadius: 60,
                  backgroundColor: '#dc2626',
                  opacity: abnormalCount / totalLabs,
                  transform: [{ rotate: `${(normalCount / totalLabs) * 360}deg` }],
                }} />
                <Text style={{ fontSize: 24, fontWeight: '800', color: '#0f172a', zIndex: 1 }}>
                  {totalLabs}
                </Text>
                <Text style={{ fontSize: 12, color: '#64748b', zIndex: 1 }}>
                  {t('reportDetail.totalTests')}
                </Text>
              </View>

              {/* Legend */}
              <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 20 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: '#16a34a', marginRight: 6 }} />
                  <Text style={{ fontSize: 14, color: '#64748b', fontWeight: '600' }}>
                    {t('reportDetail.normal')} ({normalCount})
                  </Text>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: '#dc2626', marginRight: 6 }} />
                  <Text style={{ fontSize: 14, color: '#64748b', fontWeight: '600' }}>
                    {t('reportDetail.abnormal')} ({abnormalCount})
                  </Text>
                </View>
              </View>
            </View>
          </View>
        )}

        {/* Bar Chart Section */}
        {barChartData.length > 0 && (
          <View style={{
            backgroundColor: 'white',
            borderRadius: 20,
            marginHorizontal: 16,
            marginBottom: 16,
            padding: 20,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 8 },
            shadowOpacity: 0.15,
            shadowRadius: 16,
            elevation: 8,
          }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 20 }}>
              <MaterialIcons name="bar-chart" size={20} color="#0ea5e9" />
              <Text style={{ fontSize: 18, fontWeight: '700', color: '#0f172a', marginLeft: 8 }}>
                Lab Status Distribution
              </Text>
            </View>

            {/* Simple Bar Chart */}
            <View style={{ marginBottom: 16 }}>
              {barChartData.map((item, index) => {
                const maxValue = Math.max(...barChartData.map((d) => d.value));
                const barWidth = maxValue > 0 ? (item.value / maxValue) * 100 : 0;
                
                return (
                  <View key={index} style={{ marginBottom: 12 }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                      <Text style={{ fontSize: 14, fontWeight: '600', color: '#64748b' }}>
                        {item.name}
                      </Text>
                      <Text style={{ fontSize: 14, fontWeight: '700', color: item.color }}>
                        {item.value}
                      </Text>
                    </View>
                    <View style={{
                      height: 8,
                      backgroundColor: '#f1f5f9',
                      borderRadius: 4,
                      overflow: 'hidden',
                    }}>
                      <View style={{
                        height: '100%',
                        width: `${barWidth}%`,
                        backgroundColor: item.color,
                        borderRadius: 4,
                      }} />
                    </View>
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {/* Vitals Summary */}
        {Object.keys(vitals).length > 0 && (
          <View style={{
            backgroundColor: 'white',
            borderRadius: 20,
            marginHorizontal: 16,
            marginBottom: 16,
            padding: 20,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 8 },
            shadowOpacity: 0.15,
            shadowRadius: 16,
            elevation: 8,
          }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 20 }}>
              <MaterialIcons name="favorite" size={20} color="#0ea5e9" />
              <Text style={{ fontSize: 18, fontWeight: '700', color: '#0f172a', marginLeft: 8 }}>
                {t('reportDetail.vitalSignsSummary')}
              </Text>
            </View>

            <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
              {Object.entries(vitals).map(([key, value], index) => (
                <View key={index} style={{
                  width: '48%',
                  backgroundColor: '#f8fafc',
                  borderRadius: 12,
                  padding: 12,
                  marginBottom: 8,
                  alignItems: 'center',
                }}>
                  <Text style={{ fontSize: 12, color: '#64748b', fontWeight: '600', marginBottom: 4 }}>
                    {key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                  </Text>
                  <Text style={{ fontSize: 18, fontWeight: '800', color: '#0f172a' }}>
                    {value}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}
      </View>
    );
  };

  // Enhanced Vitals Section with BMI
  const renderEnhancedVitals = () => {
    const vitals = report?.structured_analysis?.vitals || {};
    
    if (Object.keys(vitals).length === 0) {
      return (
        <View style={{
          backgroundColor: 'white',
          borderRadius: 20,
          marginHorizontal: 16,
          marginBottom: 16,
          padding: 24,
          alignItems: 'center',
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 8 },
          shadowOpacity: 0.15,
          shadowRadius: 16,
          elevation: 8,
        }}>
          <MaterialIcons name="favorite" size={48} color="#94a3b8" />
          <Text style={{ fontSize: 18, fontWeight: '700', color: '#64748b', marginTop: 12 }}>
            {t('reportDetail.noVitalSignsAvailable')}
          </Text>
          <Text style={{ fontSize: 14, color: '#94a3b8', textAlign: 'center', marginTop: 8 }}>
            {t('reportDetail.vitalSignsWillAppear')}
          </Text>
        </View>
      );
    }

    const vitalsData = Object.entries(vitals).map(([key, value]) => ({
      key,
      value,
      label: key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
      icon: key.includes('pressure') ? 'monitor-heart' : 
            key.includes('bmi') ? 'straighten' : 
            key.includes('heart') ? 'favorite' : 
            'thermostat',
      color: key.includes('bmi') ? '#8b5cf6' : 
             key.includes('pressure') ? '#ef4444' : 
             key.includes('heart') ? '#ec4899' : '#06b6d4',
    }));

    return (
      <View style={{ marginBottom: 20 }}>
        {/* Header */}
        <View style={{
          backgroundColor: 'white',
          borderRadius: 20,
          marginHorizontal: 16,
          marginBottom: 16,
          padding: 20,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 8 },
          shadowOpacity: 0.15,
          shadowRadius: 16,
          elevation: 8,
        }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
            <View style={{
              width: 48,
              height: 48,
              borderRadius: 24,
              backgroundColor: '#fdf2f8',
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: 16,
            }}>
              <MaterialIcons name="favorite" size={24} color="#ec4899" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 20, fontWeight: '800', color: '#0f172a', marginBottom: 4 }}>
                {t('reportDetail.vitals')}
              </Text>
              <Text style={{ fontSize: 14, color: '#64748b' }}>
                {vitalsData.length} {t('reportDetail.vitalMeasurements')}
              </Text>
            </View>
          </View>
        </View>

        {/* Vitals Grid */}
        <View style={{ paddingHorizontal: 16 }}>
          {vitalsData.map((vital, index) => (
            <View key={index} style={{
              backgroundColor: 'white',
              borderRadius: 16,
              padding: 20,
              marginBottom: 12,
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.1,
              shadowRadius: 12,
              elevation: 5,
              borderWidth: 1,
              borderColor: '#f1f5f9',
            }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
                <View style={{
                  width: 48,
                  height: 48,
                  borderRadius: 24,
                  backgroundColor: `${vital.color}15`,
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: 16,
                }}>
                  <MaterialIcons name={vital.icon} size={24} color={vital.color} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 16, fontWeight: '700', color: '#0f172a', marginBottom: 4 }}>
                    {vital.label}
                  </Text>
                  <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
                    <Text style={{ fontSize: 28, fontWeight: '800', color: vital.color }}>
                      {vital.value}
                    </Text>
                    <Text style={{ fontSize: 14, color: '#64748b', marginLeft: 8, fontWeight: '600' }}>
                      {vital.key.includes('pressure') ? 'mmHg' : 
                       vital.key.includes('bmi') ? 'kg/m²' : 
                       vital.key.includes('heart') ? 'bpm' : ''}
                    </Text>
                  </View>
                </View>
              </View>

              {/* Status Indicator */}
              <View style={{
                backgroundColor: '#f8fafc',
                borderRadius: 12,
                padding: 12,
                borderLeftWidth: 4,
                borderLeftColor: vital.color,
              }}>
                <Text style={{ fontSize: 12, color: '#64748b', fontWeight: '600' }}>
                  Current Reading
                </Text>
              </View>
            </View>
          ))}
        </View>
      </View>
    );
  };

  // Enhanced Report Metadata with Modern Design
  const renderReportMetadata = () => {
    if (!report?.structured_analysis) return null;

    const reportDate = report.structured_analysis.report_date;
    const documentType = report.structured_analysis.document_type;

    return (
      <View style={{
        backgroundColor: 'white',
        borderRadius: 20,
        marginHorizontal: 16,
        marginBottom: 16,
        padding: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.15,
        shadowRadius: 16,
        elevation: 8,
        borderWidth: 1,
        borderColor: '#f1f5f9',
      }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
          <View style={{
            width: 40,
            height: 40,
            borderRadius: 20,
            backgroundColor: '#f0f9ff',
            alignItems: 'center',
            justifyContent: 'center',
            marginRight: 12
          }}>
            <MaterialIcons name="info" size={20} color="#0ea5e9" />
          </View>
          <Text style={{ fontSize: 18, fontWeight: '800', color: '#0f172a', flex: 1 }}>
            {t('reportDetail.reportInformation')}
          </Text>
        </View>
        
        <View style={{
          flexDirection: 'row',
          gap: 16,
        }}>
          {reportDate && (
            <View style={{
              flex: 1,
              backgroundColor: '#f8fafc',
              borderRadius: 16,
              padding: 16,
              borderWidth: 2,
              borderColor: '#e2e8f0'
            }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                <MaterialIcons name="calendar-today" size={16} color="#64748b" />
                <Text style={{ fontSize: 12, color: '#64748b', fontWeight: '600', marginLeft: 6 }}>
                  {t('reportDetail.reportDate')}
                </Text>
              </View>
              <Text style={{ fontSize: 16, color: '#1e293b', fontWeight: '700' }}>
                {new Date(reportDate).toLocaleDateString(i18n.language === 'ar' ? 'ar-SA' : 'en-US', {
                  weekday: 'long',
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric'
                })}
              </Text>
            </View>
          )}
          
          {documentType && (
            <View style={{
              flex: 1,
              backgroundColor: '#f8fafc',
              borderRadius: 16,
              padding: 16,
              borderWidth: 2,
              borderColor: '#e2e8f0'
            }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                <MaterialIcons name="description" size={16} color="#64748b" />
                <Text style={{ fontSize: 12, color: '#64748b', fontWeight: '600', marginLeft: 6 }}>
                  {t('reportDetail.documentType')}
                </Text>
              </View>
              <Text style={{ fontSize: 16, color: '#1e293b', fontWeight: '700' }}>
                {documentType.toUpperCase()}
              </Text>
            </View>
          )}
        </View>

        {/* Additional Metadata */}
        <View style={{
          marginTop: 16,
          padding: 16,
          backgroundColor: '#f0f9ff',
          borderRadius: 12,
          borderLeftWidth: 4,
          borderLeftColor: '#0ea5e9',
        }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
            <MaterialIcons name="verified" size={16} color="#0ea5e9" />
            <Text style={{ fontSize: 12, fontWeight: '700', color: '#0ea5e9', marginLeft: 6 }}>
              {t('reportDetail.analysisStatus')}
            </Text>
          </View>
          <Text style={{ fontSize: 14, color: '#1e40af', fontWeight: '600' }}>
            ✅ {t('reportDetail.analysisCompleteVerified')}
          </Text>
        </View>
      </View>
    );
  };

  if (loading) return renderLoadingState();
  
  // If report is null but we have an ID, show error state instead of nothing
  if (!report && id) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: '#ffffff' }}>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 }}>
          <MaterialIcons name="error-outline" size={64} color="#ef4444" />
          <Text style={{ fontSize: 18, fontWeight: '700', color: '#1f2937', marginTop: 16, marginBottom: 8 }}>
            {t('reportDetail.error') || 'Failed to Load Report'}
          </Text>
          <Text style={{ fontSize: 14, color: '#6b7280', textAlign: 'center', marginBottom: 24 }}>
            {t('reportDetail.failedToLoadReportDetails') || 'Could not load report details. Please try again.'}
          </Text>
          <Pressable
            onPress={loadReportDetails}
            style={{
              backgroundColor: '#3b82f6',
              paddingHorizontal: 24,
              paddingVertical: 12,
              borderRadius: 10,
              flexDirection: 'row',
              alignItems: 'center',
            }}
          >
            <MaterialIcons name="refresh" size={20} color="#ffffff" />
            <Text style={{ color: '#ffffff', fontWeight: '600', marginLeft: 8 }}>
              {t('common.retry') || 'Retry'}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => router.replace('/(tabs)/reports')}
            style={{
              marginTop: 12,
              paddingHorizontal: 24,
              paddingVertical: 12,
            }}
          >
            <Text style={{ color: '#3b82f6', fontWeight: '600' }}>
              {t('reportDetail.backToReports') || 'Back to Reports'}
            </Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }
  
  if (!report) return null;

  return (
    <SafeAreaView className="flex-1 bg-white">
      {/* Background */}
      <View className="absolute inset-0">
        <LinearGradient colors={['#EEF2FF', '#3bbaff']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1 }} />
        <LinearGradient colors={['#a78bfa55', '#60a5fa33']} style={{ position: 'absolute', width: 240, height: 240, borderRadius: 9999, top: -40, right: -40 }} />
        <LinearGradient colors={['#3bbaff', '#ef444433']} style={{ position: 'absolute', width: 260, height: 260, borderRadius: 9999, bottom: -60, left: -60 }} />
      </View>

      {/* Header */}
      <View className="px-6 pt-4 pb-6">
        <View className="flex-row items-center justify-between">
          <Pressable
            onPress={toggleSidebar}
            className="w-10 h-10 items-center justify-center rounded-full bg-white/80 mr-4"
            style={{
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.1,
              shadowRadius: 4,
              elevation: 3,
            }}
          >
            <MaterialIcons name="menu" size={20} color="#374151" />
          </Pressable>
          
          <View className="flex-1">
            <Text className="text-xl font-bold text-gray-800">{t('reportDetail.title')}</Text>
          </View>

          <View className="flex-row items-center space-x-2">
            <Pressable
              onPress={() => router.replace('/(tabs)/reports')}
              className="w-10 h-10 items-center justify-center rounded-full bg-white/80 mr-2"
              style={{
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.1,
                shadowRadius: 4,
                elevation: 3,
              }}
            >
              <MaterialIcons name="arrow-back" size={20} color="#374151" />
            </Pressable>

            <Pressable
              onPress={handleDeleteReport}
              className="w-10 h-10 items-center justify-center rounded-full bg-red-50"
              style={{
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.1,
                shadowRadius: 4,
                elevation: 3,
              }}
            >
              <MaterialIcons name="delete" size={20} color="#ef4444" />
            </Pressable>
          </View>
        </View>

      </View>

      {/* Navigation Tabs - Fixed/Sticky */}
      {report.status === 'completed' && renderNavigationTabs()}

      {/* Main Content */}
      <ScrollView 
        className="flex-1 px-6"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Analysis Results */}
        {report.status === 'completed' && (
          <>
            {/* Tab Content */}
            {activeTab === 'original' && (
              <>
                {/* Original Uploaded Report */}
                {renderOriginalReport()}
              </>
            )}

            {activeTab === 'summary' && (
              <>
                {/* Health Summary */}
                {renderEnhancedPatientSummary()}
              </>
            )}

            {activeTab === 'overview' && (
              <>
                {/* Quick Stats Overview */}
                {renderQuickStats()}

                {/* Enhanced Data Visualization */}
                {renderEnhancedDataVisualization()}

                {/* Enhanced Medications and Diagnoses */}
                {renderEnhancedMedicationsAndDiagnoses()}

                {/* Enhanced Next Steps */}
                {renderEnhancedNextSteps()}

                {/* Report Metadata */}
                {renderReportMetadata()}
              </>
            )}

            {activeTab === 'lab-values' && (
              <>
                {renderEnhancedLabValues()}
              </>
            )}

            {activeTab === 'vitals' && (
              <>
                {renderEnhancedVitals()}
              </>
            )}

            {activeTab === 'diagrams' && (
              <>
                {renderDiagrams()}
              </>
            )}

            {/* Fallback to legacy format if structured analysis is not available */}
            {!report.structured_analysis && (
              <>
                {/* Debug Info */}
                <View style={{
                  backgroundColor: '#fef3c7',
                  borderRadius: 16,
                  padding: 16,
                  marginHorizontal: 16,
                  marginBottom: 16,
                  borderWidth: 2,
                  borderColor: '#f59e0b',
                }}>
                  <Text style={{ fontSize: 16, fontWeight: '700', color: '#92400e', marginBottom: 8 }}>
                    🔍 Debug Information
                  </Text>
                  <Text style={{ fontSize: 12, color: '#a16207', marginBottom: 4 }}>
                    Report Status: {report.status}
                  </Text>
                  <Text style={{ fontSize: 12, color: '#a16207', marginBottom: 4 }}>
                    Has Analysis Result: {report.analysis_result ? 'Yes' : 'No'}
                  </Text>
                  <Text style={{ fontSize: 12, color: '#a16207', marginBottom: 4 }}>
                    Has Structured Analysis: {report.structured_analysis ? 'Yes' : 'No'}
                  </Text>
                  {report.analysis_result && (
                    <Text style={{ fontSize: 12, color: '#a16207' }}>
                      Analysis Result Keys: {Object.keys(report.analysis_result).join(', ')}
                    </Text>
                  )}
                </View>

                {renderFindings()}
                {renderPatientSummary()}
                {renderNextSteps()}
                {renderMedicationsAndDiagnoses()}
              </>
            )}
          </>
        )}

        {(report.status === 'pending' || report.status === 'analyzing') && renderPendingAnalysis()}

        {report.status === 'failed' && (
          <View className="bg-white rounded-3xl p-6 mb-6" style={{
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.1,
            shadowRadius: 12,
            elevation: 5,
          }}>
            <View className="items-center py-8">
              <View className="w-20 h-20 rounded-full bg-red-100 items-center justify-center mb-4">
                <MaterialIcons name="error" size={40} color="#ef4444" />
              </View>
              <Text className="text-gray-800 text-lg font-medium mb-2">
                Analysis Failed
              </Text>
              <Text className="text-gray-500 text-center mb-6">
                We encountered an issue while analyzing your report. Please try again or contact support.
              </Text>
              <Pressable
                onPress={handleAnalyzeReport}
                className="flex-row items-center px-6 py-3 bg-blue-500 rounded-xl"
              >
                <MaterialIcons name="refresh" size={20} color="white" />
                <Text className="text-white font-medium ml-2">Retry Analysis</Text>
              </Pressable>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Sidebar */}
      <Sidebar
        visible={sidebarVisible}
        onClose={() => setSidebarVisible(false)}
        currentScreen="/(tabs)/report-detail"
      />

      {/* MedGemma Chatbot */}
      {report && report.status === 'completed' && (
        <ReportChatBot
          reportId={id}
          labContext={chatBotLabContext}
          onClose={() => setChatBotLabContext(null)}
        />
      )}

      {/* Lab Value Action Sheet */}
      <LabValueActionSheet
        visible={actionSheetVisible}
        onClose={() => {
          setActionSheetVisible(false);
          setSelectedLab(null);
        }}
        lab={selectedLab}
        onShare={handleShareLabValue}
        onAskMedGemma={handleAskMedGemma}
        onTranslate={handleTranslateLabValue}
      />

      {/* Translation Modal */}
      <TranslationModal
        visible={translationModalVisible}
        onClose={() => {
          setTranslationModalVisible(false);
          // Don't clear selectedLab here - keep it for potential retry
        }}
        lab={selectedLab}
        sourceLanguage="english"
        targetLanguage={translationTargetLanguage}
      />
    </SafeAreaView>
  );
}