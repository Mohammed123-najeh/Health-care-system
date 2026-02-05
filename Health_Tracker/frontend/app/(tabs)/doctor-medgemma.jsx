import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  SafeAreaView,
  Pressable,
  Alert,
  ActivityIndicator,
  Platform,
  FlatList,
  TextInput,
  Image,
  Modal,
  Dimensions,
  Keyboard,
  KeyboardAvoidingView,
  ScrollView,
  ActionSheetIOS,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { useTranslation } from 'react-i18next';
import medicalChatService from '../services/medicalChatService';
import doctorPatientDataService from '../services/doctorPatientDataService';

const { width } = Dimensions.get('window');

const PRIMARY = '#0d9488';
const PRIMARY_DARK = '#0f766e';
const PRIMARY_LIGHT = '#5eead4';
const CARD_BG = '#f0fdfa';
const TEXT_DARK = '#0f172a';
const TEXT_MUTED = '#64748b';

const QUICK_PROMPTS = [
  { id: 'differentials', icon: 'format-list-bulleted', promptKey: 'medgemma.differentials' },
  { id: 'workup', icon: 'science', promptKey: 'medgemma.workup' },
  { id: 'redflags', icon: 'warning', promptKey: 'medgemma.redFlags' },
  { id: 'treatment', icon: 'medication', promptKey: 'medgemma.treatmentOptions' },
  { id: 'interactions', icon: 'merge-type', promptKey: 'medgemma.drugInteractions' },
];

function buildPatientContext(patient, profile, summary) {
  const parts = [];
  if (patient) {
    parts.push(`Patient: ${patient.first_name || ''} ${patient.last_name || ''}`);
  }
  if (profile) {
    if (profile.age) parts.push(`Age: ${profile.age}`);
    if (profile.gender) parts.push(`Sex: ${profile.gender}`);
    if (profile.blood_type) parts.push(`Blood: ${profile.blood_type}`);
    if (profile.allergies) parts.push(`Allergies: ${profile.allergies}`);
    if (profile.medical_conditions) parts.push(`Conditions: ${profile.medical_conditions}`);
    if (profile.family_history) parts.push(`Family Hx: ${profile.family_history}`);
  }
  if (summary?.current_medications?.length) {
    const meds = summary.current_medications.map((m) => `${m.name} ${m.dose || ''} ${m.unit || ''}`).join('; ');
    parts.push(`Current meds: ${meds}`);
  }
  if (summary?.recent_lab_reports?.length) {
    const labs = summary.recent_lab_reports.slice(0, 3).map((r) => r.document_type || 'Lab').join(', ');
    parts.push(`Recent labs: ${labs}`);
  }
  if (summary?.recent_visits?.length) {
    const last = summary.recent_visits[0];
    if (last?.summary) parts.push(`Last visit: ${String(last.summary).slice(0, 120)}...`);
  }
  return parts.join('\n');
}

function buildComprehensivePatientContext(patient, profile, summary, allReports, allMedications, allVisits) {
  const parts = [];
  
  // Patient Basic Info
  if (patient) {
    parts.push(`=== PATIENT INFORMATION ===`);
    parts.push(`Name: ${patient.first_name || ''} ${patient.last_name || ''}`);
    if (patient.email) parts.push(`Email: ${patient.email}`);
    if (patient.phone_number) parts.push(`Phone: ${patient.phone_number}`);
  }
  
  // Profile Details
  if (profile) {
    parts.push(`\n=== DEMOGRAPHICS ===`);
    if (profile.age) parts.push(`Age: ${profile.age} years`);
    if (profile.gender) parts.push(`Gender: ${profile.gender}`);
    if (profile.blood_type) parts.push(`Blood Type: ${profile.blood_type}`);
    if (profile.height) parts.push(`Height: ${profile.height} cm`);
    if (profile.weight) parts.push(`Weight: ${profile.weight} kg`);
    if (profile.allergies) parts.push(`Allergies: ${profile.allergies}`);
    if (profile.medical_conditions) parts.push(`Medical Conditions: ${profile.medical_conditions}`);
    if (profile.family_history) parts.push(`Family History: ${profile.family_history}`);
  }
  
  // All Medications
  if (allMedications && allMedications.length > 0) {
    parts.push(`\n=== CURRENT MEDICATIONS (${allMedications.length}) ===`);
    allMedications.forEach((med, idx) => {
      parts.push(`${idx + 1}. ${med.name || 'Unknown'}`);
      if (med.dose) parts.push(`   Dose: ${med.dose} ${med.unit || ''}`);
      if (med.purpose) parts.push(`   Purpose: ${med.purpose}`);
      if (med.times_per_day && med.times_per_day.length > 0) {
        parts.push(`   Times: ${med.times_per_day.join(', ')}`);
      }
      if (med.start_date) parts.push(`   Started: ${new Date(med.start_date).toLocaleDateString()}`);
    });
  }
  
  // ALL Lab Reports with Full Analysis
  if (allReports && allReports.length > 0) {
    parts.push(`\n=== LAB REPORTS & MEDICAL DOCUMENTS (${allReports.length} total) ===`);
    allReports.forEach((report, idx) => {
      parts.push(`\n--- Report ${idx + 1}: ${report.document_type || 'Lab Report'} ---`);
      if (report.report_date) {
        parts.push(`Date: ${new Date(report.report_date).toLocaleDateString()}`);
      } else if (report.created_at) {
        parts.push(`Date: ${new Date(report.created_at).toLocaleDateString()}`);
      }
      
      // Include full analysis if available
      if (report.structured_analysis) {
        const analysis = typeof report.structured_analysis === 'string' 
          ? JSON.parse(report.structured_analysis) 
          : report.structured_analysis;
        
        if (analysis.lab_values && Array.isArray(analysis.lab_values)) {
          parts.push(`Lab Values:`);
          analysis.lab_values.forEach((lv) => {
            parts.push(`  - ${lv.name || 'Unknown'}: ${lv.value || 'N/A'} ${lv.unit || ''} ${lv.status ? `(${lv.status})` : ''}`);
          });
        }
        
        if (analysis.summary) {
          parts.push(`Summary: ${analysis.summary}`);
        }
        
        if (analysis.findings && Array.isArray(analysis.findings)) {
          parts.push(`Findings:`);
          analysis.findings.forEach((f) => {
            parts.push(`  - ${f}`);
          });
        }
        
        if (analysis.recommendations && Array.isArray(analysis.recommendations)) {
          parts.push(`Recommendations:`);
          analysis.recommendations.forEach((r) => {
            parts.push(`  - ${r}`);
          });
        }
      }
      
      // Include simplified summary if available
      if (report.simplified_summary) {
        parts.push(`Simplified Summary: ${report.simplified_summary}`);
      }
      
      // Include patient-friendly summary if available
      if (report.patient_friendly_summary) {
        parts.push(`Patient Summary: ${report.patient_friendly_summary}`);
      }
      
      // Include doctor notes if available
      if (report.doctor_notes && Array.isArray(report.doctor_notes) && report.doctor_notes.length > 0) {
        parts.push(`Doctor Notes:`);
        report.doctor_notes.forEach((note) => {
          const noteText = typeof note === 'string' ? note : (note.note || note.text || '');
          if (noteText) parts.push(`  - ${noteText}`);
        });
      }
    });
  }
  
  // Visit History
  if (allVisits && allVisits.length > 0) {
    parts.push(`\n=== VISIT HISTORY (${allVisits.length} visits) ===`);
    allVisits.slice(0, 10).forEach((visit, idx) => { // Limit to last 10 visits
      parts.push(`\nVisit ${idx + 1}: ${visit.visit_date ? new Date(visit.visit_date).toLocaleDateString() : 'Date unknown'}`);
      if (visit.summary) parts.push(`Summary: ${visit.summary}`);
      if (visit.diagnosis) parts.push(`Diagnosis: ${visit.diagnosis}`);
      if (visit.treatment_plan) parts.push(`Treatment: ${visit.treatment_plan}`);
    });
  }
  
  // Health Summary Metrics
  if (summary) {
    parts.push(`\n=== HEALTH METRICS SUMMARY ===`);
    if (summary.health_metrics) {
      parts.push(`Total Lab Reports: ${summary.health_metrics.total_reports || 0}`);
      parts.push(`Total Medications: ${summary.health_metrics.total_medications || 0}`);
      parts.push(`Total Visits: ${summary.health_metrics.total_visits || 0}`);
    }
  }
  
  return parts.join('\n');
}

export default function DoctorMedgemma() {
  const { t } = useTranslation();
  const { patientId } = useLocalSearchParams();
  const insets = useSafeAreaInsets();
  const flatListRef = useRef(null);
  const inputRef = useRef(null);

  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [sendingMessage, setSendingMessage] = useState(false);
  const [sessionStarted, setSessionStarted] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [lastSuggestedActions, setLastSuggestedActions] = useState([]);
  const [showImageModal, setShowImageModal] = useState(false);
  const [modalImage, setModalImage] = useState(null);

  const [patientContext, setPatientContext] = useState('');
  const [patientName, setPatientName] = useState('');
  const [loadingContext, setLoadingContext] = useState(!!patientId);
  const [contextPanelOpen, setContextPanelOpen] = useState(!!patientId);
  
  // Store raw patient data for better UI display
  const [patientData, setPatientData] = useState({
    patient: null,
    profile: null,
    reports: [],
    medications: [],
    visits: [],
    summary: null,
  });
  const [activeDataTab, setActiveDataTab] = useState('summary'); // 'summary', 'reports', 'medications', 'visits'
  const [showDetailedView, setShowDetailedView] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null); // For analyzing specific items

  useEffect(() => {
    if (patientId) {
      loadPatientContext();
    }
  }, [patientId]);

  const loadPatientContext = async () => {
    if (!patientId) return;
    try {
      setLoadingContext(true);
      // Load all patient data including ALL lab reports
      const [profileRes, summaryRes, reportsRes, medicationsRes, visitsRes] = await Promise.all([
        doctorPatientDataService.getPatientProfile(patientId),
        doctorPatientDataService.getPatientSummary(patientId),
        doctorPatientDataService.getPatientLabReports(patientId, { per_page: 100 }), // Get all reports
        doctorPatientDataService.getPatientMedications(patientId),
        doctorPatientDataService.getPatientDoctorVisits(patientId),
      ]);
      const patient = profileRes?.data?.patient || profileRes?.data?.profile?.user;
      const profile = profileRes?.data?.profile || profileRes?.data?.patient?.profile;
      const summary = summaryRes?.data;
      const allReports = reportsRes?.data?.reports || [];
      const allMedications = medicationsRes?.data || [];
      const allVisits = visitsRes?.data || [];
      
      // Store raw data for UI display
      setPatientData({
        patient,
        profile,
        reports: allReports,
        medications: allMedications,
        visits: allVisits,
        summary,
      });
      
      // Build comprehensive patient context with ALL reports (for AI)
      const ctx = buildComprehensivePatientContext(patient, profile, summary, allReports, allMedications, allVisits);
      setPatientContext(ctx);
      if (patient) setPatientName(`${patient.first_name || ''} ${patient.last_name || ''}`.trim());
    } catch (e) {
      console.warn('Could not load patient context:', e?.message || e);
    } finally {
      setLoadingContext(false);
    }
  };

  useEffect(() => {
    if (!sessionStarted) startSession();
  }, []);

  useEffect(() => {
    if (chatMessages.length > 0) {
      setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 200);
    }
  }, [chatMessages]);

  const startSession = async () => {
    try {
      setSendingMessage(true);
      // If we have patient context, include it in the session start
      const options = { 
        audience: 'clinician',
      };
      if (patientContext) {
        options.patientContext = patientContext;
      }
      const response = await medicalChatService.startSession(options);
      if (response.status === 'success') {
        const { doctor_reply, suggested_actions } = response.data;
        setChatMessages([{
          role: 'assistant',
          content: doctor_reply || t('medgemma.clinicianGreeting'),
          suggestedActions: suggested_actions || [],
          timestamp: new Date().toISOString(),
        }]);
        setLastSuggestedActions(suggested_actions || []);
        setSessionStarted(true);
      } else throw new Error(response.message || 'Failed to start');
    } catch (e) {
      console.error('Start session error:', e);
      Alert.alert(t('common.error'), t('medgemma.startFailed'));
    } finally {
      setSendingMessage(false);
    }
  };

  const sendMessage = async (message, imageUri = null) => {
    const text = (message || '').trim();
    if (!text && !imageUri) return;

    const userMessage = text || (imageUri ? t('medgemma.analyzeImage') : '');
    setChatInput('');
    if (imageUri) setSelectedImage(null);
    Keyboard.dismiss();
    setSendingMessage(true);
    setUploadingImage(!!imageUri);
    setLastSuggestedActions([]);

    const newUser = { role: 'user', content: userMessage, imageUri: imageUri || null, timestamp: new Date().toISOString() };
    const history = chatMessages.map((m) => ({ role: m.role === 'user' ? 'user' : 'assistant', content: m.content || '' })).filter((m) => (m.content || '').trim());
    setChatMessages((p) => [...p, newUser]);

    try {
      // Always include patient context if available (for doctor-patient analysis)
      const options = {
        audience: 'clinician',
      };
      if (patientContext) {
        options.patientContext = patientContext;
      }
      const res = await medicalChatService.sendMessage(userMessage, history, imageUri, options);
      if (res.status === 'success') {
        const { doctor_reply, suggested_actions } = res.data || {};
        setChatMessages((p) => [...p, {
          role: 'assistant',
          content: doctor_reply || t('medgemma.replyError'),
          suggestedActions: suggested_actions || [],
          timestamp: new Date().toISOString(),
        }]);
        setLastSuggestedActions(suggested_actions || []);
      } else throw new Error(res.message || 'Send failed');
    } catch (e) {
      console.error('Send error:', e);
      Alert.alert(t('common.error'), t('medgemma.sendFailed'));
      setChatMessages((p) => p.slice(0, -1));
    } finally {
      setSendingMessage(false);
      setUploadingImage(false);
    }
  };

  const handleQuickPrompt = (item) => {
    const prompt = t(item.promptKey);
    if (prompt && prompt !== item.promptKey) setChatInput((p) => (p ? `${p}\n\n${prompt}` : prompt));
  };

  const handleAnalyzeSpecificItem = async (type, item) => {
    try {
      setSelectedItem({ type, item });
      let analysisPrompt = '';
      
      if (type === 'report') {
        const analysis = typeof item.structured_analysis === 'string' 
          ? JSON.parse(item.structured_analysis || '{}') 
          : (item.structured_analysis || {});
        analysisPrompt = `Please analyze this specific lab report in detail:\n\n`;
        analysisPrompt += `Report Type: ${item.document_type || 'Lab Report'}\n`;
        analysisPrompt += `Date: ${item.report_date || item.created_at}\n\n`;
        if (analysis.lab_values && analysis.lab_values.length > 0) {
          analysisPrompt += `Lab Values:\n`;
          analysis.lab_values.forEach((lv) => {
            analysisPrompt += `- ${lv.name}: ${lv.value} ${lv.unit || ''} (${lv.status || 'N/A'})\n`;
          });
        }
        if (analysis.summary) {
          analysisPrompt += `\nSummary: ${analysis.summary}\n`;
        }
        if (analysis.findings && analysis.findings.length > 0) {
          analysisPrompt += `\nFindings:\n${analysis.findings.map(f => `- ${f}`).join('\n')}\n`;
        }
        analysisPrompt += `\nPlease provide a detailed clinical analysis of this report, identify any abnormalities, and suggest follow-up actions if needed.`;
      } else if (type === 'medication') {
        analysisPrompt = `Please analyze this medication for the patient:\n\n`;
        analysisPrompt += `Medication: ${item.name}\n`;
        if (item.dose) analysisPrompt += `Dose: ${item.dose} ${item.unit || ''}\n`;
        if (item.purpose) analysisPrompt += `Purpose: ${item.purpose}\n`;
        if (item.times_per_day && item.times_per_day.length > 0) {
          analysisPrompt += `Schedule: ${item.times_per_day.join(', ')}\n`;
        }
        if (item.start_date) analysisPrompt += `Started: ${new Date(item.start_date).toLocaleDateString()}\n`;
        analysisPrompt += `\nPlease analyze this medication, check for potential interactions with other medications, assess appropriateness, and provide recommendations.`;
      } else if (type === 'visit') {
        analysisPrompt = `Please analyze this patient visit:\n\n`;
        analysisPrompt += `Visit Date: ${item.visit_date || item.created_at}\n`;
        if (item.summary) analysisPrompt += `Summary: ${item.summary}\n`;
        if (item.diagnosis) analysisPrompt += `Diagnosis: ${item.diagnosis}\n`;
        if (item.treatment_plan) analysisPrompt += `Treatment Plan: ${item.treatment_plan}\n`;
        analysisPrompt += `\nPlease provide a clinical analysis of this visit, assess the diagnosis and treatment plan, and suggest any improvements or follow-up actions.`;
      } else if (type === 'summary') {
        analysisPrompt = `Please provide a comprehensive summary of this patient's overall health status based on all available data including demographics, medical history, current medications, and recent lab reports.`;
      }
      
      // Send the analysis request to MedGemma
      // Clear input first, then send
      setChatInput('');
      // Auto-send the analysis request
      await sendMessage(analysisPrompt);
      
      // Scroll to bottom to show the response
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 500);
    } catch (error) {
      console.error('Failed to analyze item:', error);
      Alert.alert(t('common.error'), t('medgemma.analysisFailed'));
    }
  };

  const handleSummarizeAll = async () => {
    try {
      const { patient, profile, reports, medications, visits, summary } = patientData;
      
      let comprehensivePrompt = `Please provide a comprehensive medical summary and analysis of this patient by analyzing ALL available data and identifying relationships between different aspects:\n\n`;
      comprehensivePrompt += `PATIENT OVERVIEW:\n`;
      comprehensivePrompt += `- Name: ${patient?.first_name} ${patient?.last_name}\n`;
      if (profile?.age) comprehensivePrompt += `- Age: ${profile.age} years\n`;
      if (profile?.gender) comprehensivePrompt += `- Gender: ${profile.gender}\n`;
      if (profile?.blood_type) comprehensivePrompt += `- Blood Type: ${profile.blood_type}\n`;
      if (profile?.allergies) comprehensivePrompt += `- Allergies: ${profile.allergies}\n`;
      if (profile?.medical_conditions) comprehensivePrompt += `- Medical Conditions: ${profile.medical_conditions}\n`;
      
      comprehensivePrompt += `\nCURRENT MEDICATIONS (${medications.length}):\n`;
      medications.forEach((med, idx) => {
        comprehensivePrompt += `${idx + 1}. ${med.name} - ${med.dose || ''} ${med.unit || ''} (${med.purpose || 'N/A'})\n`;
      });
      
      comprehensivePrompt += `\nLAB REPORTS (${reports.length} total):\n`;
      reports.forEach((report, idx) => {
        comprehensivePrompt += `\nReport ${idx + 1}: ${report.document_type || 'Lab Report'} - ${report.report_date || report.created_at}\n`;
        const analysis = typeof report.structured_analysis === 'string' 
          ? JSON.parse(report.structured_analysis || '{}') 
          : (report.structured_analysis || {});
        if (analysis.lab_values && analysis.lab_values.length > 0) {
          const abnormal = analysis.lab_values.filter((lv) => lv.status && lv.status !== 'normal');
          if (abnormal.length > 0) {
            comprehensivePrompt += `  Abnormal Values: ${abnormal.map(lv => `${lv.name}: ${lv.value} ${lv.unit || ''} (${lv.status})`).join(', ')}\n`;
          }
        }
        if (analysis.summary) {
          comprehensivePrompt += `  Summary: ${analysis.summary}\n`;
        }
      });
      
      comprehensivePrompt += `\nVISIT HISTORY (${visits.length} visits):\n`;
      visits.slice(0, 5).forEach((visit, idx) => {
        comprehensivePrompt += `${idx + 1}. ${visit.visit_date || visit.created_at}: ${visit.diagnosis || visit.summary || 'N/A'}\n`;
      });
      
      comprehensivePrompt += `\n\nPlease provide:\n`;
      comprehensivePrompt += `1. A comprehensive health summary\n`;
      comprehensivePrompt += `2. Key findings and patterns across all data\n`;
      comprehensivePrompt += `3. Relationships between medications, lab results, and diagnoses\n`;
      comprehensivePrompt += `4. Potential concerns or red flags\n`;
      comprehensivePrompt += `5. Recommendations for treatment and follow-up\n`;
      comprehensivePrompt += `6. Medication interactions or conflicts\n`;
      
      // Send to MedGemma
      // Clear input first, then send
      setChatInput('');
      // Auto-send the comprehensive analysis request
      await sendMessage(comprehensivePrompt);
      
      // Scroll to bottom to show the response
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 500);
    } catch (error) {
      console.error('Failed to summarize all:', error);
      Alert.alert(t('common.error'), t('medgemma.summarizeFailed'));
    }
  };

  const handleImagePicker = () => {
    if (Platform.OS === 'web') {
      pickFromGallery();
      return;
    }
    if (Platform.OS === 'ios' && typeof ActionSheetIOS !== 'undefined') {
      try {
        ActionSheetIOS.showActionSheetWithOptions(
          { options: [t('common.cancel'), t('medgemma.takePhoto'), t('medgemma.chooseGallery')], cancelButtonIndex: 0 },
          (i) => { if (i === 1) takePhoto(); else if (i === 2) pickFromGallery(); }
        );
      } catch {
        Alert.alert(t('medgemma.chooseImage'), null, [
          { text: t('common.cancel'), style: 'cancel' },
          { text: t('medgemma.takePhoto'), onPress: takePhoto },
          { text: t('medgemma.chooseGallery'), onPress: pickFromGallery },
        ]);
      }
      return;
    }
    Alert.alert(t('medgemma.chooseImage'), null, [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('medgemma.takePhoto'), onPress: takePhoto },
      { text: t('medgemma.chooseGallery'), onPress: pickFromGallery },
    ]);
  };

  const takePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert(t('common.error'), t('medgemma.cameraPermission'));
      return;
    }
    try {
      const r = await ImagePicker.launchCameraAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, allowsEditing: false, quality: 0.9 });
      if (!r.canceled && r.assets[0]) setSelectedImage(r.assets[0].uri);
    } catch (e) {
      Alert.alert(t('common.error'), t('medgemma.cameraError'));
    }
  };

  const pickFromGallery = async () => {
    try {
      const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, allowsEditing: false, quality: 0.9 });
      if (!r.canceled && r.assets[0]) setSelectedImage(r.assets[0].uri);
    } catch (e) {
      Alert.alert(t('common.error'), t('medgemma.galleryError'));
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const renderPatientSummary = () => {
    const { patient, profile, summary } = patientData;
    return (
      <View style={{ gap: 12 }}>
        {/* Patient Info */}
        <View style={{ backgroundColor: '#f8fafc', borderRadius: 12, padding: 12 }}>
          <Text style={{ fontSize: 14, fontWeight: '800', color: TEXT_DARK, marginBottom: 8 }}>
            {t('doctor.patientInfo')}
          </Text>
          <View style={{ gap: 6 }}>
            {profile?.age && (
              <Text style={{ fontSize: 13, color: TEXT_MUTED }}>
                {t('doctor.age')}: <Text style={{ fontWeight: '700', color: TEXT_DARK }}>{profile.age} {t('doctor.years')}</Text>
              </Text>
            )}
            {profile?.gender && (
              <Text style={{ fontSize: 13, color: TEXT_MUTED }}>
                {t('doctor.gender')}: <Text style={{ fontWeight: '700', color: TEXT_DARK }}>{profile.gender}</Text>
              </Text>
            )}
            {profile?.blood_type && (
              <Text style={{ fontSize: 13, color: TEXT_MUTED }}>
                {t('doctor.bloodType')}: <Text style={{ fontWeight: '700', color: TEXT_DARK }}>{profile.blood_type}</Text>
              </Text>
            )}
          </View>
        </View>

        {/* Quick Stats */}
        {summary?.health_metrics && (
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1, backgroundColor: '#e0e7ff', borderRadius: 12, padding: 12, alignItems: 'center' }}>
              <Text style={{ fontSize: 20, fontWeight: '800', color: '#6366f1' }}>
                {summary.health_metrics.total_reports || 0}
              </Text>
              <Text style={{ fontSize: 11, color: '#64748b', marginTop: 4 }}>{t('doctor.reports')}</Text>
            </View>
            <View style={{ flex: 1, backgroundColor: '#d1fae5', borderRadius: 12, padding: 12, alignItems: 'center' }}>
              <Text style={{ fontSize: 20, fontWeight: '800', color: '#10b981' }}>
                {summary.health_metrics.total_medications || 0}
              </Text>
              <Text style={{ fontSize: 11, color: '#64748b', marginTop: 4 }}>{t('doctor.medications')}</Text>
            </View>
            <View style={{ flex: 1, backgroundColor: '#fef3c7', borderRadius: 12, padding: 12, alignItems: 'center' }}>
              <Text style={{ fontSize: 20, fontWeight: '800', color: '#f59e0b' }}>
                {summary.health_metrics.total_visits || 0}
              </Text>
              <Text style={{ fontSize: 11, color: '#64748b', marginTop: 4 }}>{t('doctor.visits')}</Text>
            </View>
          </View>
        )}

        {/* Allergies & Conditions */}
        {(profile?.allergies || profile?.medical_conditions) && (
          <View style={{ backgroundColor: '#fff7ed', borderRadius: 12, padding: 12, borderLeftWidth: 3, borderLeftColor: '#f59e0b' }}>
            {profile?.allergies && (
              <View style={{ marginBottom: 8 }}>
                <Text style={{ fontSize: 12, fontWeight: '700', color: '#92400e', marginBottom: 4 }}>
                  {t('doctor.allergies')}:
                </Text>
                <Text style={{ fontSize: 13, color: '#78350f' }}>{profile.allergies}</Text>
              </View>
            )}
            {profile?.medical_conditions && (
              <View>
                <Text style={{ fontSize: 12, fontWeight: '700', color: '#92400e', marginBottom: 4 }}>
                  {t('doctor.medicalConditions')}:
                </Text>
                <Text style={{ fontSize: 13, color: '#78350f' }}>{profile.medical_conditions}</Text>
              </View>
            )}
          </View>
        )}

        {/* Analyze Summary Button - Premium */}
        <Pressable
          onPress={() => handleAnalyzeSpecificItem('summary', null)}
          style={({ pressed }) => ({
            marginTop: 12,
            overflow: 'hidden',
            borderRadius: 14,
            opacity: pressed ? 0.9 : 1,
            transform: [{ scale: pressed ? 0.98 : 1 }],
          })}
        >
          <LinearGradient
            colors={['#6366f1', '#4f46e5']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={{
              paddingVertical: 14,
              paddingHorizontal: 20,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 10,
            }}
          >
            <MaterialIcons name="auto-awesome" size={20} color="#fff" />
            <Text style={{ fontSize: 14, fontWeight: '800', color: '#fff', letterSpacing: 0.3 }}>
              {t('doctor.analyzeSummary') || 'Analyze Patient Summary'}
            </Text>
          </LinearGradient>
        </Pressable>
      </View>
    );
  };

  const renderReportsList = () => {
    const { reports } = patientData;
    if (reports.length === 0) {
      return (
        <View style={{ alignItems: 'center', paddingVertical: 20 }}>
          <MaterialIcons name="assignment" size={48} color="#cbd5e1" />
          <Text style={{ fontSize: 14, color: TEXT_MUTED, marginTop: 12 }}>
            {t('doctor.noLabReports')}
          </Text>
        </View>
      );
    }

    return (
      <View style={{ gap: 10 }}>
        {reports.map((report, idx) => {
          const analysis = typeof report.structured_analysis === 'string' 
            ? JSON.parse(report.structured_analysis || '{}') 
            : (report.structured_analysis || {});
          const labValues = analysis.lab_values || [];
          const abnormalCount = labValues.filter((lv) => lv.status && lv.status !== 'normal').length;
          
          return (
            <View
              key={report.id || idx}
              style={{
                backgroundColor: '#f8fafc',
                borderRadius: 12,
                padding: 12,
                borderWidth: 1,
                borderColor: '#e2e8f0',
              }}
            >
              <Pressable
                onPress={() => router.push(`/(tabs)/report-detail?id=${report.id}&patientId=${patientId}`)}
                style={{ marginBottom: 8 }}
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 14, fontWeight: '700', color: TEXT_DARK }}>
                      {report.document_type || t('doctor.labReport')}
                    </Text>
                    <Text style={{ fontSize: 12, color: TEXT_MUTED, marginTop: 2 }}>
                      {formatDate(report.report_date || report.created_at)}
                    </Text>
                  </View>
                  {abnormalCount > 0 && (
                    <View style={{ backgroundColor: '#fee2e2', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 }}>
                      <Text style={{ fontSize: 11, fontWeight: '700', color: '#dc2626' }}>
                        {abnormalCount} {t('doctor.abnormal')}
                      </Text>
                    </View>
                  )}
                </View>
                {report.simplified_summary && (
                  <Text style={{ fontSize: 12, color: TEXT_MUTED, marginTop: 4 }} numberOfLines={2}>
                    {report.simplified_summary}
                  </Text>
                )}
              </Pressable>
              
              {/* Analyze Button - Premium */}
              <Pressable
                onPress={() => handleAnalyzeSpecificItem('report', report)}
                style={({ pressed }) => ({
                  marginTop: 10,
                  overflow: 'hidden',
                  borderRadius: 12,
                  opacity: pressed ? 0.9 : 1,
                  transform: [{ scale: pressed ? 0.98 : 1 }],
                })}
              >
                <LinearGradient
                  colors={[PRIMARY, PRIMARY_DARK]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={{
                    paddingVertical: 12,
                    paddingHorizontal: 16,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                  }}
                >
                  <MaterialIcons name="auto-awesome" size={18} color="#fff" />
                  <Text style={{ fontSize: 13, fontWeight: '700', color: '#fff', letterSpacing: 0.2 }}>
                    {t('doctor.analyzeReport') || 'Analyze Report'}
                  </Text>
                </LinearGradient>
              </Pressable>
            </View>
          );
        })}
      </View>
    );
  };

  const renderMedicationsList = () => {
    const { medications } = patientData;
    if (medications.length === 0) {
      return (
        <View style={{ alignItems: 'center', paddingVertical: 20 }}>
          <MaterialIcons name="medication" size={48} color="#cbd5e1" />
          <Text style={{ fontSize: 14, color: TEXT_MUTED, marginTop: 12 }}>
            {t('doctor.noMedications')}
          </Text>
        </View>
      );
    }

    return (
      <View style={{ gap: 10 }}>
        {medications.map((med, idx) => (
          <View
            key={med.id || idx}
            style={{
              backgroundColor: '#f8fafc',
              borderRadius: 12,
              padding: 12,
              borderWidth: 1,
              borderColor: '#e2e8f0',
            }}
          >
            <Text style={{ fontSize: 14, fontWeight: '700', color: TEXT_DARK, marginBottom: 4 }}>
              {med.name}
            </Text>
            <View style={{ gap: 4, marginBottom: 8 }}>
              {med.dose && (
                <Text style={{ fontSize: 12, color: TEXT_MUTED }}>
                  {t('doctor.dose')}: <Text style={{ fontWeight: '600', color: TEXT_DARK }}>{med.dose} {med.unit || ''}</Text>
                </Text>
              )}
              {med.purpose && (
                <Text style={{ fontSize: 12, color: TEXT_MUTED }}>
                  {t('doctor.purpose')}: <Text style={{ fontWeight: '600', color: TEXT_DARK }}>{med.purpose}</Text>
                </Text>
              )}
              {med.times_per_day && med.times_per_day.length > 0 && (
                <Text style={{ fontSize: 12, color: TEXT_MUTED }}>
                  {t('doctor.times')}: <Text style={{ fontWeight: '600', color: TEXT_DARK }}>{med.times_per_day.join(', ')}</Text>
                </Text>
              )}
            </View>
            
            {/* Analyze Button - Premium */}
            <Pressable
              onPress={() => handleAnalyzeSpecificItem('medication', med)}
              style={({ pressed }) => ({
                overflow: 'hidden',
                borderRadius: 12,
                opacity: pressed ? 0.9 : 1,
                transform: [{ scale: pressed ? 0.98 : 1 }],
              })}
            >
              <LinearGradient
                colors={['#8b5cf6', '#7c3aed']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={{
                  paddingVertical: 12,
                  paddingHorizontal: 16,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                }}
              >
                <MaterialIcons name="auto-awesome" size={18} color="#fff" />
                <Text style={{ fontSize: 13, fontWeight: '700', color: '#fff', letterSpacing: 0.2 }}>
                  {t('doctor.checkInteractions') || 'Check Interactions'}
                </Text>
              </LinearGradient>
            </Pressable>
          </View>
        ))}
      </View>
    );
  };

  const renderVisitsList = () => {
    const { visits } = patientData;
    if (visits.length === 0) {
      return (
        <View style={{ alignItems: 'center', paddingVertical: 20 }}>
          <MaterialIcons name="event" size={48} color="#cbd5e1" />
          <Text style={{ fontSize: 14, color: TEXT_MUTED, marginTop: 12 }}>
            {t('doctor.noVisits')}
          </Text>
        </View>
      );
    }

    return (
      <View style={{ gap: 10 }}>
        {visits.slice(0, 10).map((visit, idx) => (
          <View
            key={visit.id || idx}
            style={{
              backgroundColor: '#f8fafc',
              borderRadius: 12,
              padding: 12,
              borderWidth: 1,
              borderColor: '#e2e8f0',
            }}
          >
            <Text style={{ fontSize: 14, fontWeight: '700', color: TEXT_DARK, marginBottom: 4 }}>
              {formatDate(visit.visit_date || visit.created_at)}
            </Text>
            {visit.summary && (
              <Text style={{ fontSize: 12, color: TEXT_MUTED, marginBottom: 4 }} numberOfLines={2}>
                {visit.summary}
              </Text>
            )}
            {visit.diagnosis && (
              <View style={{ marginBottom: 8, paddingTop: 6, borderTopWidth: 1, borderTopColor: '#e2e8f0' }}>
                <Text style={{ fontSize: 11, fontWeight: '700', color: PRIMARY }}>
                  {t('doctor.diagnosis')}: {visit.diagnosis}
                </Text>
              </View>
            )}
            
            {/* Analyze Button - Premium */}
            <Pressable
              onPress={() => handleAnalyzeSpecificItem('visit', visit)}
              style={({ pressed }) => ({
                overflow: 'hidden',
                borderRadius: 12,
                opacity: pressed ? 0.9 : 1,
                transform: [{ scale: pressed ? 0.98 : 1 }],
              })}
            >
              <LinearGradient
                colors={['#f59e0b', '#d97706']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={{
                  paddingVertical: 12,
                  paddingHorizontal: 16,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                }}
              >
                <MaterialIcons name="auto-awesome" size={18} color="#fff" />
                <Text style={{ fontSize: 13, fontWeight: '700', color: '#fff', letterSpacing: 0.2 }}>
                  {t('doctor.analyzeVisit') || 'Analyze Visit'}
                </Text>
              </LinearGradient>
            </Pressable>
          </View>
        ))}
      </View>
    );
  };

  const renderMessage = ({ item: msg, index }) => {
    const isUser = msg.role === 'user';
    const showChips = !isUser && index === chatMessages.length - 1 && lastSuggestedActions.length > 0;

    return (
      <View style={{ marginBottom: 16 }}>
        <View style={{ flexDirection: 'row', alignSelf: isUser ? 'flex-end' : 'flex-start', maxWidth: '88%', alignItems: 'flex-end' }}>
          {!isUser && (
            <LinearGradient colors={[PRIMARY, PRIMARY_DARK]} style={{ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', marginRight: 8, marginBottom: 4 }}>
              <MaterialIcons name="medical-services" size={20} color="#fff" />
            </LinearGradient>
          )}
          <View style={{ flex: 1 }}>
            <View style={{
              backgroundColor: isUser ? PRIMARY : '#fff',
              paddingHorizontal: 16,
              paddingVertical: 12,
              borderRadius: 16,
              borderTopRightRadius: isUser ? 4 : 16,
              borderTopLeftRadius: isUser ? 16 : 4,
              shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 6, elevation: 2,
            }}>
              {msg.imageUri && (
                <Pressable onPress={() => { setModalImage(msg.imageUri); setShowImageModal(true); }} style={{ marginBottom: 10, borderRadius: 10, overflow: 'hidden', backgroundColor: '#f1f5f9' }}>
                  <Image source={{ uri: msg.imageUri }} style={{ width: Math.min(width * 0.55, 220), height: Math.min(width * 0.55 * 0.75, 165), resizeMode: 'cover' }} />
                </Pressable>
              )}
              <Text style={{ fontSize: 15, color: isUser ? '#fff' : TEXT_DARK, lineHeight: 22, textAlign: isUser ? 'left' : 'left' }}>{msg.content}</Text>
            </View>
            {showChips && (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 10, gap: 8 }}>
                {lastSuggestedActions.map((a, i) => (
                  <Pressable key={i} onPress={() => sendMessage(a)} style={{ backgroundColor: CARD_BG, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 14, borderWidth: 1, borderColor: PRIMARY }}>
                    <Text style={{ fontSize: 13, color: PRIMARY_DARK, fontWeight: '600' }}>{a}</Text>
                  </Pressable>
                ))}
              </View>
            )}
          </View>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#f8fafc' }} edges={['left', 'right', 'bottom']}>
      <StatusBar style="light" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={0}>
        <LinearGradient colors={[PRIMARY, PRIMARY_DARK]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ paddingTop: insets.top || 0, paddingHorizontal: 20, paddingBottom: 14 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Pressable onPress={() => router.back()} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' }}>
              <MaterialIcons name="arrow-back" size={24} color="#fff" />
            </Pressable>
            <View style={{ flex: 1, marginHorizontal: 12, alignItems: 'center' }}>
              <Text style={{ fontSize: 20, fontWeight: '800', color: '#fff' }}>{t('doctor.medgemma')}</Text>
              <Text style={{ fontSize: 12, color: 'rgba(255,255,255,0.9)', marginTop: 2 }}>{t('doctor.diagnosisAssistant')}</Text>
            </View>
            <View style={{ width: 44 }} />
          </View>
        </LinearGradient>

        {/* Patient Data Panel - Advanced UI */}
        {(patientId || patientContext) && (
          <View style={{ backgroundColor: '#ffffff' }}>
            {/* Compact Patient Header */}
            <Pressable 
              onPress={() => setContextPanelOpen((o) => !o)} 
              style={({ pressed }) => ({ 
                backgroundColor: pressed ? '#f8fafc' : '#ffffff',
                borderBottomWidth: 1, 
                borderBottomColor: '#e2e8f0', 
                paddingHorizontal: 16, 
                paddingVertical: 14, 
              })}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                {/* Patient Avatar */}
                <LinearGradient
                  colors={[PRIMARY, PRIMARY_DARK]}
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: 24,
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginRight: 14,
                  }}
                >
                  <MaterialIcons name="person" size={26} color="#fff" />
                </LinearGradient>
                
                {/* Patient Info */}
                <View style={{ flex: 1 }}>
                  {loadingContext ? (
                    <ActivityIndicator size="small" color={PRIMARY} />
                  ) : (
                    <>
                      <Text style={{ fontSize: 16, fontWeight: '800', color: TEXT_DARK, marginBottom: 4 }} numberOfLines={1}>
                        {patientName || t('doctor.patientContext')}
                      </Text>
                      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                        {patientData.reports.length > 0 && (
                          <View style={{ 
                            backgroundColor: '#f0fdfa', 
                            paddingHorizontal: 8, 
                            paddingVertical: 3, 
                            borderRadius: 6,
                            borderWidth: 1,
                            borderColor: 'rgba(13,148,136,0.2)',
                          }}>
                            <Text style={{ fontSize: 11, fontWeight: '700', color: PRIMARY }}>
                              {patientData.reports.length} {t('doctor.reports')}
                            </Text>
                          </View>
                        )}
                        {patientData.medications.length > 0 && (
                          <View style={{ 
                            backgroundColor: '#f5f3ff', 
                            paddingHorizontal: 8, 
                            paddingVertical: 3, 
                            borderRadius: 6,
                            borderWidth: 1,
                            borderColor: 'rgba(139,92,246,0.2)',
                          }}>
                            <Text style={{ fontSize: 11, fontWeight: '700', color: '#8b5cf6' }}>
                              {patientData.medications.length} {t('doctor.meds')}
                            </Text>
                          </View>
                        )}
                        {patientData.visits.length > 0 && (
                          <View style={{ 
                            backgroundColor: '#fffbeb', 
                            paddingHorizontal: 8, 
                            paddingVertical: 3, 
                            borderRadius: 6,
                            borderWidth: 1,
                            borderColor: 'rgba(245,158,11,0.2)',
                          }}>
                            <Text style={{ fontSize: 11, fontWeight: '700', color: '#f59e0b' }}>
                              {patientData.visits.length} {t('doctor.visits')}
                            </Text>
                          </View>
                        )}
                      </View>
                    </>
                  )}
                </View>
                
                {/* Expand/Collapse Icon */}
                <View style={{
                  width: 36,
                  height: 36,
                  borderRadius: 18,
                  backgroundColor: '#f1f5f9',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                  <MaterialIcons 
                    name={contextPanelOpen ? 'keyboard-arrow-up' : 'keyboard-arrow-down'} 
                    size={22} 
                    color={TEXT_MUTED} 
                  />
                </View>
              </View>
            </Pressable>
            
            {/* Expanded Panel */}
            {contextPanelOpen && !loadingContext && patientData.patient && (
              <View style={{ backgroundColor: '#f8fafc', paddingBottom: 16 }}>
                
                {/* AI Analysis Button - Compact */}
                <View style={{ paddingHorizontal: 16, paddingTop: 12, paddingBottom: 10 }}>
                  <Pressable
                    onPress={handleSummarizeAll}
                    style={({ pressed }) => ({
                      overflow: 'hidden',
                      borderRadius: 14,
                      opacity: pressed ? 0.95 : 1,
                      transform: [{ scale: pressed ? 0.98 : 1 }],
                      ...Platform.select({
                        ios: {
                          shadowColor: PRIMARY,
                          shadowOffset: { width: 0, height: 4 },
                          shadowOpacity: 0.25,
                          shadowRadius: 8,
                        },
                        android: { elevation: 6 },
                      }),
                    })}
                  >
                    <LinearGradient
                      colors={[PRIMARY, PRIMARY_DARK]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={{
                        paddingVertical: 14,
                        paddingHorizontal: 16,
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 12,
                      }}
                    >
                      <View style={{
                        width: 38,
                        height: 38,
                        borderRadius: 19,
                        backgroundColor: 'rgba(255,255,255,0.2)',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}>
                        <MaterialIcons name="auto-awesome" size={20} color="#fff" />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 14, fontWeight: '800', color: '#fff', letterSpacing: 0.2 }}>
                          {t('doctor.aiCompleteAnalysis') || 'AI Complete Analysis'}
                        </Text>
                      </View>
                      <MaterialIcons name="arrow-forward" size={18} color="rgba(255,255,255,0.8)" />
                    </LinearGradient>
                  </Pressable>
                </View>
                
                {/* Section Title */}
                <View style={{ paddingHorizontal: 16, marginBottom: 12 }}>
                  <Text style={{ fontSize: 13, fontWeight: '700', color: TEXT_MUTED, textTransform: 'uppercase', letterSpacing: 0.8 }}>
                    {t('doctor.viewPatientData') || 'View Patient Data'}
                  </Text>
                </View>
                
                {/* Data Category Buttons - Clean Grid */}
                <View style={{ paddingHorizontal: 16 }}>
                  <View style={{ flexDirection: 'row', gap: 12, marginBottom: 12 }}>
                    {/* Summary Button */}
                    <Pressable
                      onPress={() => {
                        setActiveDataTab('summary');
                        setTimeout(() => setShowDetailedView(true), 50);
                      }}
                      style={({ pressed }) => ({
                        flex: 1,
                        backgroundColor: '#ffffff',
                        borderRadius: 16,
                        padding: 16,
                        borderWidth: 2,
                        borderColor: '#eef2ff',
                        opacity: pressed ? 0.9 : 1,
                        transform: [{ scale: pressed ? 0.98 : 1 }],
                        ...Platform.select({
                          ios: { shadowColor: '#6366f1', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 8 },
                          android: { elevation: 3 },
                        }),
                      })}
                    >
                      <View style={{
                        width: 48,
                        height: 48,
                        borderRadius: 14,
                        backgroundColor: '#6366f1',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginBottom: 12,
                      }}>
                        <MaterialIcons name="dashboard" size={26} color="#fff" />
                      </View>
                      <Text style={{ fontSize: 15, fontWeight: '800', color: '#1e293b', marginBottom: 4 }}>
                        {t('doctor.summary') || 'Summary'}
                      </Text>
                      <Text style={{ fontSize: 12, color: TEXT_MUTED }}>
                        {t('doctor.overviewData') || 'Patient overview'}
                      </Text>
                    </Pressable>
                    
                    {/* Reports Button */}
                    <Pressable
                      onPress={() => {
                        setActiveDataTab('reports');
                        setTimeout(() => setShowDetailedView(true), 50);
                      }}
                      style={({ pressed }) => ({
                        flex: 1,
                        backgroundColor: '#ffffff',
                        borderRadius: 16,
                        padding: 16,
                        borderWidth: 2,
                        borderColor: '#f0fdfa',
                        opacity: pressed ? 0.9 : 1,
                        transform: [{ scale: pressed ? 0.98 : 1 }],
                        ...Platform.select({
                          ios: { shadowColor: PRIMARY, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 8 },
                          android: { elevation: 3 },
                        }),
                      })}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                        <View style={{
                          width: 48,
                          height: 48,
                          borderRadius: 14,
                          backgroundColor: PRIMARY,
                          alignItems: 'center',
                          justifyContent: 'center',
                          marginBottom: 12,
                        }}>
                          <MaterialIcons name="assignment" size={26} color="#fff" />
                        </View>
                        {patientData.reports.length > 0 && (
                          <View style={{
                            backgroundColor: PRIMARY,
                            paddingHorizontal: 10,
                            paddingVertical: 4,
                            borderRadius: 10,
                          }}>
                            <Text style={{ fontSize: 13, fontWeight: '900', color: '#fff' }}>
                              {patientData.reports.length}
                            </Text>
                          </View>
                        )}
                      </View>
                      <Text style={{ fontSize: 15, fontWeight: '800', color: '#1e293b', marginBottom: 4 }}>
                        {t('doctor.labReports') || 'Lab Reports'}
                      </Text>
                      <Text style={{ fontSize: 12, color: TEXT_MUTED }}>
                        {t('doctor.viewAnalyze') || 'View & analyze'}
                      </Text>
                    </Pressable>
                  </View>
                  
                  <View style={{ flexDirection: 'row', gap: 12 }}>
                    {/* Medications Button */}
                    <Pressable
                      onPress={() => {
                        setActiveDataTab('medications');
                        setTimeout(() => setShowDetailedView(true), 50);
                      }}
                      style={({ pressed }) => ({
                        flex: 1,
                        backgroundColor: '#ffffff',
                        borderRadius: 16,
                        padding: 16,
                        borderWidth: 2,
                        borderColor: '#f5f3ff',
                        opacity: pressed ? 0.9 : 1,
                        transform: [{ scale: pressed ? 0.98 : 1 }],
                        ...Platform.select({
                          ios: { shadowColor: '#8b5cf6', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 8 },
                          android: { elevation: 3 },
                        }),
                      })}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                        <View style={{
                          width: 48,
                          height: 48,
                          borderRadius: 14,
                          backgroundColor: '#8b5cf6',
                          alignItems: 'center',
                          justifyContent: 'center',
                          marginBottom: 12,
                        }}>
                          <MaterialIcons name="medication" size={26} color="#fff" />
                        </View>
                        {patientData.medications.length > 0 && (
                          <View style={{
                            backgroundColor: '#8b5cf6',
                            paddingHorizontal: 10,
                            paddingVertical: 4,
                            borderRadius: 10,
                          }}>
                            <Text style={{ fontSize: 13, fontWeight: '900', color: '#fff' }}>
                              {patientData.medications.length}
                            </Text>
                          </View>
                        )}
                      </View>
                      <Text style={{ fontSize: 15, fontWeight: '800', color: '#1e293b', marginBottom: 4 }}>
                        {t('doctor.medications') || 'Medications'}
                      </Text>
                      <Text style={{ fontSize: 12, color: TEXT_MUTED }}>
                        {t('doctor.checkDrugs') || 'Check interactions'}
                      </Text>
                    </Pressable>
                    
                    {/* Visits Button */}
                    <Pressable
                      onPress={() => {
                        setActiveDataTab('visits');
                        setTimeout(() => setShowDetailedView(true), 50);
                      }}
                      style={({ pressed }) => ({
                        flex: 1,
                        backgroundColor: '#ffffff',
                        borderRadius: 16,
                        padding: 16,
                        borderWidth: 2,
                        borderColor: '#fffbeb',
                        opacity: pressed ? 0.9 : 1,
                        transform: [{ scale: pressed ? 0.98 : 1 }],
                        ...Platform.select({
                          ios: { shadowColor: '#f59e0b', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 8 },
                          android: { elevation: 3 },
                        }),
                      })}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                        <View style={{
                          width: 48,
                          height: 48,
                          borderRadius: 14,
                          backgroundColor: '#f59e0b',
                          alignItems: 'center',
                          justifyContent: 'center',
                          marginBottom: 12,
                        }}>
                          <MaterialIcons name="event-note" size={26} color="#fff" />
                        </View>
                        {patientData.visits.length > 0 && (
                          <View style={{
                            backgroundColor: '#f59e0b',
                            paddingHorizontal: 10,
                            paddingVertical: 4,
                            borderRadius: 10,
                          }}>
                            <Text style={{ fontSize: 13, fontWeight: '900', color: '#fff' }}>
                              {patientData.visits.length}
                            </Text>
                          </View>
                        )}
                      </View>
                      <Text style={{ fontSize: 15, fontWeight: '800', color: '#1e293b', marginBottom: 4 }}>
                        {t('doctor.visitHistory') || 'Visit History'}
                      </Text>
                      <Text style={{ fontSize: 12, color: TEXT_MUTED }}>
                        {t('doctor.pastVisits') || 'Past consultations'}
                      </Text>
                    </Pressable>
                  </View>
                </View>
              </View>
            )}
          </View>
        )}

        {/* Quick prompts */}
        <View style={{ backgroundColor: '#fff', paddingVertical: 14, paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: '#e2e8f0' }}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
            {QUICK_PROMPTS.map((q) => (
              <Pressable key={q.id} onPress={() => handleQuickPrompt(q)} style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: CARD_BG, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 14, borderWidth: 1, borderColor: '#ccfbf1' }}>
                <MaterialIcons name={q.icon} size={18} color={PRIMARY} style={{ marginRight: 8 }} />
                <Text style={{ fontSize: 13, fontWeight: '600', color: PRIMARY_DARK }}>{t(q.promptKey)}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>

        {/* Chat */}
        {!sessionStarted && sendingMessage ? (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 60 }}>
            <ActivityIndicator size="large" color={PRIMARY} />
            <Text style={{ marginTop: 16, color: TEXT_MUTED, fontSize: 15 }}>{t('medgemma.starting')}</Text>
          </View>
        ) : (
          <FlatList
            ref={flatListRef}
            data={chatMessages}
            renderItem={renderMessage}
            keyExtractor={(_, i) => `msg-${i}`}
            contentContainerStyle={{ padding: 16, paddingBottom: 24 }}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            ListFooterComponent={sendingMessage ? <View style={{ alignSelf: 'flex-start', backgroundColor: '#fff', paddingHorizontal: 16, paddingVertical: 12, borderRadius: 16, marginBottom: 16, flexDirection: 'row', gap: 6 }}><View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: PRIMARY }} /><View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: PRIMARY }} /><View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: PRIMARY }} /></View> : null}
          />
        )}

        {/* Input */}
        <View style={{ backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#e2e8f0', paddingTop: 12, paddingBottom: Math.max(insets.bottom, 12) + 12, paddingHorizontal: 16 }}>
          {selectedImage && (
            <View style={{ marginBottom: 10, borderRadius: 12, overflow: 'hidden', backgroundColor: '#f1f5f9', position: 'relative', borderWidth: 2, borderColor: PRIMARY }}>
              <Image source={{ uri: selectedImage }} style={{ width: '100%', height: 120, resizeMode: 'cover' }} />
              <Pressable onPress={() => setSelectedImage(null)} style={{ position: 'absolute', top: 8, right: 8, width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center' }}>
                <MaterialIcons name="close" size={18} color="#fff" />
              </Pressable>
            </View>
          )}
          <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
            <Pressable onPress={handleImagePicker} disabled={uploadingImage || sendingMessage || !sessionStarted} style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: '#f1f5f9', alignItems: 'center', justifyContent: 'center', marginRight: 10 }}>
              {uploadingImage ? <ActivityIndicator size="small" color={PRIMARY} /> : <MaterialIcons name="attach-file" size={22} color={PRIMARY} />}
            </Pressable>
            <View style={{ flex: 1, backgroundColor: '#f8fafc', borderRadius: 24, paddingHorizontal: 18, borderWidth: 1.5, borderColor: chatInput.trim() ? PRIMARY : '#e2e8f0', minHeight: 46, justifyContent: 'center' }}>
              <TextInput
                ref={inputRef}
                value={chatInput}
                onChangeText={setChatInput}
                placeholder={t('medgemma.caseSummaryPlaceholder')}
                placeholderTextColor={TEXT_MUTED}
                style={{ fontSize: 15, color: TEXT_DARK, paddingVertical: 12, maxHeight: 100 }}
                multiline
                onSubmitEditing={() => { if (chatInput.trim() && !sendingMessage) sendMessage(chatInput); }}
                editable={sessionStarted && !sendingMessage && !uploadingImage}
                blurOnSubmit={false}
              />
            </View>
            <Pressable
              onPress={() => sendMessage(chatInput.trim() || (selectedImage ? t('medgemma.analyzeImage') : ''), selectedImage || null)}
              disabled={sendingMessage || (!chatInput.trim() && !selectedImage) || !sessionStarted || uploadingImage}
              style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: (chatInput.trim() || selectedImage) && sessionStarted && !uploadingImage ? PRIMARY : '#e2e8f0', alignItems: 'center', justifyContent: 'center', marginLeft: 10 }}
            >
              {sendingMessage || uploadingImage ? <ActivityIndicator size="small" color="#fff" /> : <MaterialIcons name="send" size={22} color="#fff" />}
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>

      <Modal visible={showImageModal} transparent animationType="fade" onRequestClose={() => setShowImageModal(false)}>
        <Pressable onPress={() => setShowImageModal(false)} style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.9)', justifyContent: 'center', alignItems: 'center' }}>
          {modalImage && <Image source={{ uri: modalImage }} style={{ width: width - 40, height: width - 40, resizeMode: 'contain', borderRadius: 12 }} />}
        </Pressable>
      </Modal>

      {/* Detailed View Modal for Patient Data */}
      <Modal
        visible={showDetailedView}
        animationType="slide"
        transparent={false}
        presentationStyle={Platform.OS === 'ios' ? 'pageSheet' : 'fullScreen'}
        onRequestClose={() => {
          setShowDetailedView(false);
        }}
      >
        <StatusBar style="light" />
        <SafeAreaView style={{ flex: 1, backgroundColor: '#f8fafc' }} edges={['top', 'bottom']}>
          {/* Header */}
          <View style={{ 
            backgroundColor: PRIMARY, 
            paddingTop: Platform.OS === 'ios' ? (insets.top || 0) : 20, 
            paddingHorizontal: 20, 
            paddingBottom: 16,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 20, fontWeight: '800', color: '#fff' }}>
                {activeDataTab === 'summary' && (t('doctor.summary') || 'Patient Summary')}
                {activeDataTab === 'reports' && (t('doctor.reports') || 'Lab Reports')}
                {activeDataTab === 'medications' && (t('doctor.medications') || 'Medications')}
                {activeDataTab === 'visits' && (t('doctor.visits') || 'Visit History')}
              </Text>
              <Text style={{ fontSize: 12, color: 'rgba(255,255,255,0.8)', marginTop: 4 }}>
                {patientName || t('doctor.patientData')}
              </Text>
            </View>
            <Pressable
              onPress={() => setShowDetailedView(false)}
              style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                backgroundColor: 'rgba(255,255,255,0.2)',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <MaterialIcons name="close" size={24} color="#fff" />
            </Pressable>
          </View>

          {/* AI Complete Analysis Button in Modal - Premium */}
          <View style={{ paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8 }}>
            <Pressable
              onPress={async () => {
                setShowDetailedView(false);
                await handleSummarizeAll();
              }}
              style={({ pressed }) => ({
                overflow: 'hidden',
                borderRadius: 16,
                opacity: pressed ? 0.95 : 1,
                transform: [{ scale: pressed ? 0.98 : 1 }],
              })}
            >
              <LinearGradient
                colors={[PRIMARY, PRIMARY_DARK, '#065f46']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={{
                  paddingVertical: 18,
                  paddingHorizontal: 24,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 12,
                }}
              >
                <View style={{
                  width: 44,
                  height: 44,
                  borderRadius: 22,
                  backgroundColor: 'rgba(255,255,255,0.2)',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                  <MaterialIcons name="auto-awesome" size={24} color="#fff" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 16, fontWeight: '800', color: '#fff', letterSpacing: 0.3 }}>
                    {t('doctor.aiCompleteAnalysis') || 'AI Complete Analysis'}
                  </Text>
                  <Text style={{ fontSize: 12, color: 'rgba(255,255,255,0.8)', marginTop: 3 }}>
                    {t('doctor.findRelationships') || 'Find patterns & relationships in all data'}
                  </Text>
                </View>
                <MaterialIcons name="arrow-forward" size={22} color="rgba(255,255,255,0.8)" />
              </LinearGradient>
            </Pressable>
          </View>

          {/* Content */}
          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={{ padding: 20, paddingBottom: Math.max(insets.bottom, 20) + 40 }}
            showsVerticalScrollIndicator={true}
          >
            {activeDataTab === 'summary' && renderPatientSummary()}
            {activeDataTab === 'reports' && renderReportsList()}
            {activeDataTab === 'medications' && renderMedicationsList()}
            {activeDataTab === 'visits' && renderVisitsList()}
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}
