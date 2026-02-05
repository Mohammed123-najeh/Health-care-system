import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  SafeAreaView,
  ScrollView,
  Pressable,
  Alert,
  ActivityIndicator,
  TextInput,
  Animated,
  Easing,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Audio } from 'expo-av';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import doctorVisitService from '../services/doctorVisitService';
import Sidebar from '../components/Sidebar';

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

export default function DoctorVisit() {
  const { t, i18n } = useTranslation();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams();
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [loadingVisit, setLoadingVisit] = useState(false);
  
  // Recording state
  const [recording, setRecording] = useState(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const durationInterval = useRef(null);
  
  // Animation refs for voice assistant button
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const glowAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const rotationAnim = useRef(new Animated.Value(0)).current;
  
  // Visit state
  const [visitId, setVisitId] = useState(null);
  const [status, setStatus] = useState('idle'); // idle, recording, transcribing, transcribed, analyzing, completed, saved
  const [transcript, setTranscript] = useState(null);
  const [diarizedSegments, setDiarizedSegments] = useState([]);
  const [analysis, setAnalysis] = useState(null);
  const [medications, setMedications] = useState([]);
  const [transcriptViewMode, setTranscriptViewMode] = useState('separated'); // 'separated' or 'combined'
  
  // Form state
  const [visitDate, setVisitDate] = useState(new Date().toISOString().split('T')[0]);
  const [doctorName, setDoctorName] = useState('');
  const [clinicName, setClinicName] = useState('');

  // Load visit data if visitId is provided from params
  useEffect(() => {
    if (params.visitId) {
      loadVisitData(params.visitId);
    }
  }, [params.visitId]);

  const loadVisitData = async (id) => {
    try {
      setLoadingVisit(true);
      console.log('Loading visit data for ID:', id);
      
      const response = await doctorVisitService.getVisit(id);
      
      if (response.status === 'success' && response.data) {
        const visit = response.data;
        
        // Set visit ID
        setVisitId(visit.id);
        
        // Set status
        setStatus(visit.status || 'idle');
        
        // Set form fields
        if (visit.visit_date) {
          setVisitDate(visit.visit_date);
        }
        if (visit.doctor_name) {
          setDoctorName(visit.doctor_name);
        }
        if (visit.clinic_name) {
          setClinicName(visit.clinic_name);
        }
        
        // Set transcript
        if (visit.transcript) {
          setTranscript(visit.transcript);
        }
        
        // Set diarized segments if available
        if (visit.transcript_with_diarization && visit.transcript_with_diarization.segments) {
          setDiarizedSegments(visit.transcript_with_diarization.segments);
        }
        
        // Set analysis if available
        if (visit.analysis_result) {
          setAnalysis(visit.analysis_result);
        } else if (visit.summary || visit.diagnosis || visit.treatment) {
          // Build analysis object from separate fields
          setAnalysis({
            summary: visit.summary || null,
            diagnosis: visit.diagnosis || null,
            treatment: visit.treatment || null,
            important_points: visit.important_points || [],
            medications_mentioned: visit.medications_mentioned || [],
          });
        }
        
        // Set medications if available
        if (visit.medications_mentioned && Array.isArray(visit.medications_mentioned)) {
          setMedications(visit.medications_mentioned);
        }
        
        console.log('✅ Visit data loaded successfully');
      } else {
        Alert.alert(t('common.error'), 'Failed to load visit details');
      }
    } catch (error) {
      console.error('❌ Failed to load visit data:', error);
      Alert.alert(t('common.error'), 'Failed to load visit details');
    } finally {
      setLoadingVisit(false);
    }
  };

  useEffect(() => {
    return () => {
      if (durationInterval.current) {
        clearInterval(durationInterval.current);
      }
      stopRecording();
    };
  }, []);

  // Animation effects for recording state
  useEffect(() => {
    if (isRecording) {
      // Start pulsing animation
      const pulseLoop = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.15,
            duration: 1000,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 1000,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ])
      );

      // Start glow animation
      const glowLoop = Animated.loop(
        Animated.sequence([
          Animated.timing(glowAnim, {
            toValue: 1,
            duration: 1500,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(glowAnim, {
            toValue: 0,
            duration: 1500,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ])
      );

      pulseLoop.start();
      glowLoop.start();

      return () => {
        pulseLoop.stop();
        glowLoop.stop();
      };
    } else {
      // Reset animations when stopped
      Animated.parallel([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(glowAnim, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [isRecording]);

  const startRecording = async () => {
    try {
      const permission = await Audio.requestPermissionsAsync();
      if (permission.status !== 'granted') {
        Alert.alert(t('medicationRecognition.permissionRequired'), t('doctorVisit.microphonePermissionRequired'));
        return;
      }

      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      const { recording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );

      setRecording(recording);
      setIsRecording(true);
      setStatus('recording');
      setRecordingDuration(0);

      // Button press animation
      Animated.sequence([
        Animated.timing(scaleAnim, {
          toValue: 0.9,
          duration: 100,
          useNativeDriver: true,
        }),
        Animated.timing(scaleAnim, {
          toValue: 1,
          duration: 200,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
      ]).start();

      // Start duration counter
      durationInterval.current = setInterval(() => {
        setRecordingDuration(prev => prev + 1);
      }, 1000);

    } catch (error) {
      console.error('Failed to start recording:', error);
      Alert.alert(t('common.error'), t('doctorVisit.failedToStartRecording'));
    }
  };

  const stopRecording = async () => {
    if (!isRecording || !recording) return;

    try {
      // Stop animations first
      setIsRecording(false);
      
      // Button release animation
      Animated.sequence([
        Animated.timing(scaleAnim, {
          toValue: 0.95,
          duration: 100,
          useNativeDriver: true,
        }),
        Animated.timing(scaleAnim, {
          toValue: 1,
          duration: 200,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
      ]).start();
      
      if (durationInterval.current) {
        clearInterval(durationInterval.current);
        durationInterval.current = null;
      }

      const currentRecording = recording; // Store reference before clearing state
      setRecording(null); // Clear state first to prevent double-taps
      
      await currentRecording.stopAndUnloadAsync();
      const uri = currentRecording.getURI();

      // Upload audio
      setStatus('uploading');
      const uploadResponse = await doctorVisitService.uploadAudio(uri, {
        visit_date: visitDate,
        doctor_name: doctorName,
        clinic_name: clinicName,
      });

      if (uploadResponse.status === 'success') {
        setVisitId(uploadResponse.data.visit_id);
        
        // Ask user what to do next
        Alert.alert(
          t('doctorVisit.recordingComplete'),
          t('doctorVisit.analyzeOrSaveQuestion'),
          [
            {
              text: t('doctorVisit.saveForLater'),
              style: 'cancel',
              onPress: async () => {
                await doctorVisitService.saveForLater(uploadResponse.data.visit_id);
                setStatus('saved');
                Alert.alert(t('common.success'), t('doctorVisit.visitSavedSuccessfully'));
              },
            },
            {
              text: t('doctorVisit.analyzeNow'),
              onPress: () => startAnalysis(uploadResponse.data.visit_id),
            },
          ]
        );
      }

    } catch (error) {
      console.error('Failed to stop recording:', error);
      Alert.alert(t('common.error'), t('doctorVisit.failedToSave'));
      setStatus('idle');
    }
  };

  const startAnalysis = async (id) => {
    try {
      // Step 1: Transcribe
      setStatus('transcribing');
      const transcribeResponse = await doctorVisitService.transcribeAudio(id);
      
      if (transcribeResponse.status === 'success') {
        setTranscript(transcribeResponse.data.transcript);
        // Store diarized segments for display with speaker labels
        setDiarizedSegments(transcribeResponse.data.diarized_segments || []);
        
        // Step 2: Analyze (use app language so response is in Arabic when settings are Arabic)
        setStatus('analyzing');
        const language = (i18n.language || '').startsWith('ar') ? 'ar' : 'en';
        const analysisResponse = await doctorVisitService.analyzeTranscript(id, language);
        
        if (analysisResponse.status === 'success') {
          setAnalysis(analysisResponse.data);
          setMedications(analysisResponse.data.medications_mentioned || []);
          setStatus('completed');
        }
      }

    } catch (error) {
      const errorMessage = error.message || error.toString() || '';
      const isOllamaError = errorMessage.includes('CUDA') || 
                           errorMessage.includes('unable to allocate') ||
                           errorMessage.includes('llama runner') ||
                           errorMessage.includes('Ollama') ||
                           errorMessage.includes('MedGemma') ||
                           errorMessage.includes('memory constraints');
      
      // Only log unexpected errors to reduce noise
      if (!isOllamaError) {
        console.error('Analysis failed:', error);
      }
      
      let userMessage = error.message || t('doctorVisit.failedToAnalyze');
      if (isOllamaError) {
        userMessage = t('doctorVisit.ollamaError') || 'MedGemma service is temporarily unavailable. Please try again in a moment. If the problem persists, check that Ollama is running and has enough memory.';
      }
      
      Alert.alert(
        t('doctorVisit.analysisFailed'),
        userMessage,
        [
          { text: t('common.cancel'), style: 'cancel' },
          {
            text: t('doctorVisit.retryAnalysis') || 'Retry Analysis',
            onPress: () => {
              if (visitId) {
                startAnalysis(visitId);
              }
            }
          }
        ]
      );
      setStatus('transcribed'); // Allow retry
    }
  };

  const formatDuration = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const addMedication = async (med) => {
    router.push({
      pathname: '/(tabs)/add-medication',
      params: {
        prefilled: 'true',
        name: med.name || '',
        dosage: med.dosage || '',
        frequency: med.frequency || '',
        purpose: med.purpose || '',
      }
    });
  };

  const toggleSidebar = () => {
    setSidebarVisible(!sidebarVisible);
  };

  // Show loading state when loading visit data
  if (loadingVisit) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: '#f8fafc' }}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator size="large" color="#3b82f6" />
          <Text style={{ marginTop: 16, fontSize: 16, color: '#64748b' }}>
            {t('common.loading')}...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#ffffff' }}>
      {/* Header */}
      <View style={{ 
        paddingHorizontal: 24, 
        paddingTop: Math.max(insets.top, 12), 
        paddingBottom: 20,
        backgroundColor: '#ffffff',
        borderBottomWidth: 1,
        borderBottomColor: '#e5e7eb',
      }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Pressable
            onPress={toggleSidebar}
            style={{
              width: 44,
              height: 44,
              borderRadius: 12,
              backgroundColor: '#f1f5f9',
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: 12,
            }}
          >
            <MaterialIcons name="menu" size={24} color="#374151" />
          </Pressable>

          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 24, fontWeight: '800', color: '#1e293b' }}>
              {t('doctorVisit.title')}
            </Text>
            <Text style={{ fontSize: 13, color: '#64748b', marginTop: 2 }}>
              {t('doctorVisit.subtitle')}
            </Text>
          </View>

          <Pressable
            onPress={() => router.push('/(tabs)/doctor-visit-history')}
            style={{
              width: 44,
              height: 44,
              borderRadius: 12,
              backgroundColor: '#f0f9ff',
              alignItems: 'center',
              justifyContent: 'center',
              marginLeft: 12,
            }}
          >
            <MaterialIcons name="history" size={24} color="#3b82f6" />
          </Pressable>
        </View>
      </View>

      <ScrollView 
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 24 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Recording Section */}
        {status === 'idle' || status === 'recording' ? (
          <View>
            {/* Visit Info Form */}
            {!isRecording && (
              <View style={{
                backgroundColor: '#f8fafc',
                borderRadius: 16,
                padding: 20,
                marginBottom: 24,
                borderWidth: 1,
                borderColor: '#e2e8f0',
              }}>
                <Text style={{ fontSize: 16, fontWeight: '700', color: '#1e293b', marginBottom: 16 }}>
                  {t('doctorVisit.visitInformation')}
                </Text>
                
                <View style={{ marginBottom: 12 }}>
                  <Text style={{ fontSize: 13, fontWeight: '600', color: '#64748b', marginBottom: 6 }}>
                    {t('doctorVisit.visitDate')}
                  </Text>
                  <TextInput
                    value={visitDate}
                    onChangeText={setVisitDate}
                    style={{
                      backgroundColor: '#ffffff',
                      borderWidth: 1,
                      borderColor: '#e5e7eb',
                      borderRadius: 8,
                      paddingHorizontal: 12,
                      paddingVertical: 10,
                      fontSize: 14,
                      color: '#1f2937',
                    }}
                    placeholder="YYYY-MM-DD"
                  />
                </View>

                <View style={{ marginBottom: 12 }}>
                  <Text style={{ fontSize: 13, fontWeight: '600', color: '#64748b', marginBottom: 6 }}>
                    {t('doctorVisit.doctorName')}
                  </Text>
                  <TextInput
                    value={doctorName}
                    onChangeText={setDoctorName}
                    style={{
                      backgroundColor: '#ffffff',
                      borderWidth: 1,
                      borderColor: '#e5e7eb',
                      borderRadius: 8,
                      paddingHorizontal: 12,
                      paddingVertical: 10,
                      fontSize: 14,
                      color: '#1f2937',
                    }}
                    placeholder="Dr. John Smith"
                  />
                </View>

                <View style={{ marginBottom: 12 }}>
                  <Text style={{ fontSize: 13, fontWeight: '600', color: '#64748b', marginBottom: 6 }}>
                    {t('doctorVisit.clinicName')}
                  </Text>
                  <TextInput
                    value={clinicName}
                    onChangeText={setClinicName}
                    style={{
                      backgroundColor: '#ffffff',
                      borderWidth: 1,
                      borderColor: '#e5e7eb',
                      borderRadius: 8,
                      paddingHorizontal: 12,
                      paddingVertical: 10,
                      fontSize: 14,
                      color: '#1f2937',
                    }}
                    placeholder="City Hospital"
                  />
                </View>
              </View>
            )}

            {/* Advanced Voice Assistant Button */}
            <View style={{ 
              alignItems: 'center', 
              justifyContent: 'center',
              marginVertical: 40,
              width: '100%',
            }}>
              {/* Outer pulse rings - animated when recording */}
              {isRecording && (
                <>
                  <Animated.View
                    style={{
                      position: 'absolute',
                      width: 150,
                      height: 150,
                      borderRadius: 75,
                      borderWidth: 2,
                      borderColor: '#ef4444',
                      opacity: glowAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0.3, 0],
                      }),
                      transform: [
                        {
                          scale: pulseAnim.interpolate({
                            inputRange: [1, 1.15],
                            outputRange: [1, 1.5],
                          }),
                        },
                      ],
                    }}
                  />
                  <Animated.View
                    style={{
                      position: 'absolute',
                      width: 140,
                      height: 140,
                      borderRadius: 70,
                      borderWidth: 2,
                      borderColor: '#ef4444',
                      opacity: glowAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0.4, 0],
                      }),
                      transform: [
                        {
                          scale: pulseAnim.interpolate({
                            inputRange: [1, 1.15],
                            outputRange: [1, 1.3],
                          }),
                        },
                      ],
                    }}
                  />
                </>
              )}

              {/* Main button */}
              <Pressable
                onPress={() => {
                  if (isRecording && recording) {
                    stopRecording();
                  } else if (!isRecording && status === 'idle') {
                    startRecording();
                  }
                }}
                disabled={status === 'uploading' || status === 'transcribing' || status === 'analyzing'}
                style={{
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Animated.View
                  style={{
                    width: 120,
                    height: 120,
                    borderRadius: 60,
                    alignItems: 'center',
                    justifyContent: 'center',
                    transform: [
                      { scale: Animated.multiply(pulseAnim, scaleAnim) },
                    ],
                    ...shadowStyle(isRecording ? '#ef4444' : '#3b82f6', 16, 0.35, 24, 8),
                  }}
                >
                  {/* Button border with glow */}
                  <Animated.View
                    style={{
                      position: 'absolute',
                      width: '100%',
                      height: '100%',
                      borderRadius: 60,
                      borderWidth: 5,
                      borderColor: isRecording ? '#ef4444' : '#3b82f6',
                      shadowColor: isRecording ? '#ef4444' : '#3b82f6',
                      shadowOffset: { width: 0, height: 0 },
                      shadowOpacity: glowAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0.6, 1],
                      }),
                      shadowRadius: 20,
                      elevation: 10,
                    }}
                  />

                  {/* Button gradient background */}
                  <LinearGradient
                    colors={isRecording ? ['#ef4444', '#dc2626', '#b91c1c'] : ['#3b82f6', '#2563eb', '#1d4ed8']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={{
                      width: '100%',
                      height: '100%',
                      borderRadius: 60,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {/* Icon container */}
                    <Animated.View
                      style={{
                        alignItems: 'center',
                        justifyContent: 'center',
                        transform: [
                          {
                            scale: isRecording
                              ? pulseAnim.interpolate({
                                  inputRange: [1, 1.15],
                                  outputRange: [1, 1.1],
                                })
                              : 1,
                          },
                        ],
                      }}
                    >
                      {isRecording ? (
                        <View style={{
                          width: 32,
                          height: 32,
                          borderRadius: 4,
                          backgroundColor: '#ffffff',
                          shadowColor: '#000',
                          shadowOffset: { width: 0, height: 2 },
                          shadowOpacity: 0.3,
                          shadowRadius: 4,
                          elevation: 4,
                          alignItems: 'center',
                          justifyContent: 'center',
                        }} />
                      ) : (
                        <MaterialIcons 
                          name="mic" 
                          size={48} 
                          color="#ffffff" 
                        />
                      )}
                    </Animated.View>

                    {/* Inner glow dot when recording */}
                    {isRecording && (
                      <Animated.View
                        style={{
                          position: 'absolute',
                          width: 6,
                          height: 6,
                          borderRadius: 3,
                          backgroundColor: '#ffffff',
                          opacity: glowAnim,
                          top: 15,
                          right: 15,
                        }}
                      />
                    )}
                  </LinearGradient>
                </Animated.View>
              </Pressable>

              {/* Status text and duration */}
              <Text style={{ 
                fontSize: 20, 
                fontWeight: '700', 
                color: '#1e293b', 
                marginTop: 32,
                marginBottom: 12,
              }}>
                {isRecording ? t('doctorVisit.recording') : t('doctorVisit.tapToRecord')}
              </Text>

              {isRecording && (
                <Animated.View
                  style={{
                    marginTop: 8,
                    paddingHorizontal: 24,
                    paddingVertical: 12,
                    backgroundColor: '#fef2f2',
                    borderRadius: 24,
                    borderWidth: 2,
                    borderColor: '#fecaca',
                    transform: [
                      {
                        scale: pulseAnim.interpolate({
                          inputRange: [1, 1.15],
                          outputRange: [1, 1.02],
                        }),
                      },
                    ],
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    {/* Recording indicator dot */}
                    <Animated.View
                      style={{
                        width: 12,
                        height: 12,
                        borderRadius: 6,
                        backgroundColor: '#ef4444',
                        marginRight: 10,
                        opacity: glowAnim.interpolate({
                          inputRange: [0, 1],
                          outputRange: [1, 0.3],
                        }),
                      }}
                    />
                    <Text style={{ fontSize: 32, fontWeight: '800', color: '#ef4444' }}>
                      {formatDuration(recordingDuration)}
                    </Text>
                  </View>
                </Animated.View>
              )}

              <Text style={{ 
                fontSize: 13, 
                color: '#64748b', 
                marginTop: 16, 
                textAlign: 'center', 
                paddingHorizontal: 40, 
                lineHeight: 20 
              }}>
                {isRecording 
                  ? t('doctorVisit.tapToStop')
                  : t('doctorVisit.tapButtonToRecord')}
              </Text>
            </View>
          </View>
        ) : null}

        {/* Processing States */}
        {(status === 'uploading' || status === 'transcribing' || status === 'analyzing') && (
          <View style={{ alignItems: 'center', paddingVertical: 48 }}>
            <ActivityIndicator size="large" color="#3b82f6" />
            <Text style={{ fontSize: 16, fontWeight: '600', color: '#1e293b', marginTop: 16 }}>
              {status === 'uploading' && t('doctorVisit.uploadingAudio')}
              {status === 'transcribing' && t('doctorVisit.transcribing')}
              {status === 'analyzing' && t('doctorVisit.analyzing')}
            </Text>
            <Text style={{ fontSize: 13, color: '#64748b', marginTop: 8 }}>
              {t('doctorVisit.thisMayTake')}
            </Text>
          </View>
        )}

        {/* Transcript Display */}
        {transcript && (
          <View style={{
            backgroundColor: '#ffffff',
            borderRadius: 16,
            padding: 20,
            marginBottom: 24,
            borderWidth: 1,
            borderColor: '#e2e8f0',
            ...shadowStyle('#000', 4, 0.08, 12, 2),
          }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                <MaterialIcons name="notes" size={24} color="#3b82f6" />
                <Text style={{ fontSize: 18, fontWeight: '700', color: '#1e293b', marginLeft: 8 }}>
                  {t('doctorVisit.conversationTranscript')}
                </Text>
              </View>

              {/* View Toggle Button - Only show if we have diarized segments */}
              {diarizedSegments && diarizedSegments.length > 0 && (
                <Pressable
                  onPress={() => {
                    setTranscriptViewMode(transcriptViewMode === 'separated' ? 'combined' : 'separated');
                  }}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    paddingHorizontal: 12,
                    paddingVertical: 8,
                    borderRadius: 20,
                    backgroundColor: transcriptViewMode === 'separated' ? '#eff6ff' : '#f1f5f9',
                    borderWidth: 1,
                    borderColor: transcriptViewMode === 'separated' ? '#3b82f6' : '#e2e8f0',
                  }}
                >
                  <MaterialIcons 
                    name={transcriptViewMode === 'separated' ? 'view-list' : 'view-headline'} 
                    size={18} 
                    color={transcriptViewMode === 'separated' ? '#3b82f6' : '#64748b'} 
                  />
                  <Text style={{
                    fontSize: 13,
                    fontWeight: '600',
                    color: transcriptViewMode === 'separated' ? '#3b82f6' : '#64748b',
                    marginLeft: 6,
                  }}>
                    {transcriptViewMode === 'separated' ? 'Separated' : 'One Script'}
                  </Text>
                </Pressable>
              )}
            </View>

            {/* Display based on view mode */}
            {transcriptViewMode === 'combined' || !(diarizedSegments && diarizedSegments.length > 0) ? (
              // Combined/One Script View
              <View style={{
                backgroundColor: '#f8fafc',
                borderRadius: 12,
                padding: 16,
                borderLeftWidth: 4,
                borderLeftColor: '#3b82f6',
              }}>
                <Text style={{ fontSize: 15, color: '#1e293b', lineHeight: 24, fontWeight: '400' }}>
                  {transcript}
                </Text>
              </View>
            ) : (
              // Separated View (Doctor/Patient)
              <View>
                {(() => {
                  // Identify speakers: First speaker is usually patient, second is doctor
                  // Count unique speakers and assign roles intelligently
                  const uniqueSpeakers = [...new Set(diarizedSegments.map(s => s.speaker || 'unknown'))];
                  const speakerRoleMap = {};
                  
                  // If we have 2+ speakers, assign: first = Patient, second = Doctor
                  // If only 1 speaker, check content to determine
                  if (uniqueSpeakers.length >= 2) {
                    speakerRoleMap[uniqueSpeakers[0]] = 'Patient';
                    speakerRoleMap[uniqueSpeakers[1]] = 'Doctor';
                    // Any additional speakers default to Patient
                    for (let i = 2; i < uniqueSpeakers.length; i++) {
                      speakerRoleMap[uniqueSpeakers[i]] = 'Patient';
                    }
                  } else if (uniqueSpeakers.length === 1) {
                    // Single speaker - try to determine from content
                    const firstSegment = diarizedSegments[0];
                    const text = (firstSegment.text || '').toLowerCase();
                    // Medical terms suggest doctor, questions/symptoms suggest patient
                    const hasMedicalTerms = text.includes('diagnosis') || text.includes('prescription') || 
                                          text.includes('treatment') || text.includes('medication') ||
                                          text.includes('symptoms') || text.includes('examination');
                    const hasQuestions = text.includes('?') || text.includes('how') || text.includes('what') ||
                                        text.includes('when') || text.includes('why');
                    
                    // If it has medical terms but no questions, likely doctor
                    // Otherwise, default to patient
                    speakerRoleMap[uniqueSpeakers[0]] = (hasMedicalTerms && !hasQuestions) ? 'Doctor' : 'Patient';
                  }
                  
                  return diarizedSegments.map((segment, index) => {
                    const speaker = segment.speaker || 'unknown';
                    const role = speakerRoleMap[speaker] || (speaker === uniqueSpeakers[0] ? 'Patient' : 'Doctor');
                    const isDoctor = role === 'Doctor';
                    const isPatient = role === 'Patient';
                    const speakerLabel = role;
                    
                    return (
                      <View key={index} style={{ marginBottom: 16 }}>
                        <View style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          marginBottom: 8,
                        }}>
                          <View style={{
                            backgroundColor: isDoctor ? '#dbeafe' : '#f3e8ff',
                            borderRadius: 12,
                            paddingHorizontal: 12,
                            paddingVertical: 6,
                            marginRight: 8,
                          }}>
                            <Text style={{
                              fontSize: 12,
                              fontWeight: '700',
                              color: isDoctor ? '#1e40af' : '#7c3aed',
                              textTransform: 'uppercase',
                            }}>
                              {speakerLabel} ({speaker})
                            </Text>
                          </View>
                          {isDoctor && <MaterialIcons name="medical-services" size={16} color="#1e40af" />}
                          {isPatient && <MaterialIcons name="person" size={16} color="#7c3aed" />}
                        </View>
                        <View style={{
                          backgroundColor: isDoctor ? '#eff6ff' : '#faf5ff',
                          borderRadius: 12,
                          padding: 14,
                          borderLeftWidth: 4,
                          borderLeftColor: isDoctor ? '#3b82f6' : '#8b5cf6',
                        }}>
                          <Text style={{
                            fontSize: 15,
                            color: '#1e293b',
                            lineHeight: 24,
                            fontWeight: '500',
                          }}>
                            {segment.text || segment}
                          </Text>
                        </View>
                      </View>
                    );
                  });
                })()}
              </View>
            )}
          </View>
        )}

        {/* Retry Analysis Button - Show when transcript exists but analysis failed */}
        {transcript && status === 'transcribed' && !analysis && visitId && (
          <View style={{
            backgroundColor: '#ffffff',
            borderRadius: 16,
            padding: 20,
            marginBottom: 24,
            borderWidth: 1,
            borderColor: '#fde68a',
            borderLeftWidth: 5,
            borderLeftColor: '#f59e0b',
            ...shadowStyle('#f59e0b', 4, 0.1, 12, 2),
          }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
              <MaterialIcons name="warning" size={24} color="#f59e0b" />
              <Text style={{ fontSize: 16, fontWeight: '700', color: '#1e293b', marginLeft: 8 }}>
                {t('doctorVisit.analysisNotCompleted') || 'Analysis Not Completed'}
              </Text>
            </View>
            <Text style={{ fontSize: 14, color: '#64748b', marginBottom: 16, lineHeight: 20 }}>
              {t('doctorVisit.retryAnalysisMessage') || 'The analysis failed. You can retry analyzing the transcript without re-recording.'}
            </Text>
            <Pressable
              onPress={() => {
                if (visitId) {
                  startAnalysis(visitId);
                }
              }}
              style={({ pressed }) => [
                {
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  paddingHorizontal: 20,
                  paddingVertical: 12,
                  borderRadius: 12,
                  backgroundColor: '#f59e0b',
                  ...shadowStyle('#f59e0b', 4, 0.2, 8, 2),
                },
                { transform: [{ scale: pressed ? 0.95 : 1 }] },
              ]}
            >
              <MaterialIcons name="refresh" size={20} color="#ffffff" />
              <Text style={{ fontSize: 15, fontWeight: '700', color: '#ffffff', marginLeft: 8 }}>
                {t('doctorVisit.retryAnalysis') || 'Retry Analysis'}
              </Text>
            </Pressable>
          </View>
        )}

        {/* Analysis Results */}
        {analysis && status === 'completed' && (
          <View>
            {/* Summary Section */}
            {analysis.summary && (
              <View style={{
                backgroundColor: '#ffffff',
                borderRadius: 16,
                padding: 20,
                marginBottom: 16,
                borderWidth: 1,
                borderColor: '#e2e8f0',
                borderLeftWidth: 5,
                borderLeftColor: '#3b82f6',
              }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
                  <View style={{
                    width: 40,
                    height: 40,
                    borderRadius: 20,
                    backgroundColor: '#dbeafe',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginRight: 12,
                  }}>
                    <MaterialIcons name="summarize" size={24} color="#3b82f6" />
                  </View>
                  <Text style={{ fontSize: 18, fontWeight: '700', color: '#1e293b' }}>
                    {t('doctorVisit.summary')}
                  </Text>
                </View>
                <Text style={{ fontSize: 15, color: '#475569', lineHeight: 24, fontWeight: '500' }}>
                  {analysis.summary}
                </Text>
              </View>
            )}

            {/* Diagnosis Section */}
            {analysis.diagnosis && (
              <View style={{
                backgroundColor: '#ffffff',
                borderRadius: 16,
                padding: 20,
                marginBottom: 16,
                borderWidth: 1,
                borderColor: '#e2e8f0',
                borderLeftWidth: 5,
                borderLeftColor: '#10b981',
              }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
                  <View style={{
                    width: 40,
                    height: 40,
                    borderRadius: 20,
                    backgroundColor: '#d1fae5',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginRight: 12,
                  }}>
                    <MaterialIcons name="medical-services" size={24} color="#10b981" />
                  </View>
                  <Text style={{ fontSize: 18, fontWeight: '700', color: '#1e293b' }}>
                    {t('doctorVisit.diagnosis')}
                  </Text>
                </View>
                <Text style={{ fontSize: 15, color: '#475569', lineHeight: 24, fontWeight: '500' }}>
                  {analysis.diagnosis}
                </Text>
              </View>
            )}

            {/* Treatment Section */}
            {analysis.treatment && (
              <View style={{
                backgroundColor: '#ffffff',
                borderRadius: 16,
                padding: 20,
                marginBottom: 16,
                borderWidth: 1,
                borderColor: '#e2e8f0',
                borderLeftWidth: 5,
                borderLeftColor: '#f59e0b',
              }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
                  <View style={{
                    width: 40,
                    height: 40,
                    borderRadius: 20,
                    backgroundColor: '#fef3c7',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginRight: 12,
                  }}>
                    <MaterialIcons name="healing" size={24} color="#f59e0b" />
                  </View>
                  <Text style={{ fontSize: 18, fontWeight: '700', color: '#1e293b' }}>
                    Treatment Plan
                  </Text>
                </View>
                <Text style={{ fontSize: 15, color: '#475569', lineHeight: 24, fontWeight: '500' }}>
                  {analysis.treatment}
                </Text>
              </View>
            )}

            {/* Important Points */}
            {analysis.important_points && analysis.important_points.length > 0 && (
              <View style={{
                backgroundColor: '#fffbeb',
                borderRadius: 16,
                padding: 20,
                marginBottom: 16,
                borderWidth: 1,
                borderColor: '#fde68a',
              }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
                  <MaterialIcons name="lightbulb" size={24} color="#d97706" />
                  <Text style={{ fontSize: 18, fontWeight: '700', color: '#92400e', marginLeft: 8 }}>
                    {t('doctorVisit.importantPoints')}
                  </Text>
                </View>
                {analysis.important_points.map((point, index) => (
                  <View key={index} style={{ 
                    flexDirection: 'row', 
                    marginBottom: 8,
                    paddingLeft: 8,
                  }}>
                    <Text style={{ fontSize: 16, color: '#78350f', marginRight: 8 }}>•</Text>
                    <Text style={{ fontSize: 14, color: '#92400e', flex: 1, lineHeight: 22 }}>
                      {point}
                    </Text>
                  </View>
                ))}
              </View>
            )}

            {/* Medications Mentioned */}
            {medications.length > 0 && (
              <View style={{
                backgroundColor: '#ffffff',
                borderRadius: 16,
                padding: 20,
                marginBottom: 16,
                borderWidth: 1,
                borderColor: '#e2e8f0',
              }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
                  <MaterialIcons name="medication" size={24} color="#ec4899" />
                  <Text style={{ fontSize: 18, fontWeight: '700', color: '#1e293b', marginLeft: 8 }}>
                    Medications Mentioned ({medications.length})
                  </Text>
                </View>
                {medications.map((med, index) => (
                  <View key={index} style={{
                    backgroundColor: '#fdf2f8',
                    borderRadius: 12,
                    padding: 16,
                    marginBottom: 12,
                    borderWidth: 1,
                    borderColor: '#fbcfe8',
                  }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                      <Text style={{ fontSize: 16, fontWeight: '700', color: '#1e293b', flex: 1 }}>
                        {med.name || 'Unknown Medication'}
                      </Text>
                      <Pressable
                        onPress={() => addMedication(med)}
                        style={{
                          backgroundColor: '#ec4899',
                          paddingHorizontal: 12,
                          paddingVertical: 6,
                          borderRadius: 8,
                        }}
                      >
                        <Text style={{ fontSize: 12, fontWeight: '700', color: '#ffffff' }}>
                          {t('doctorVisit.add')}
                        </Text>
                      </Pressable>
                    </View>
                    {med.dosage && (
                      <Text style={{ fontSize: 13, color: '#64748b', marginBottom: 4 }}>
                        {t('doctorVisit.dosage')}: {med.dosage}
                      </Text>
                    )}
                    {med.frequency && (
                      <Text style={{ fontSize: 13, color: '#64748b', marginBottom: 4 }}>
                        {t('doctorVisit.frequency')}: {med.frequency}
                      </Text>
                    )}
                    {med.purpose && (
                      <Text style={{ fontSize: 13, color: '#64748b' }}>
                        {t('doctorVisit.purpose')}: {med.purpose}
                      </Text>
                    )}
                  </View>
                ))}
              </View>
            )}

            {/* New Conversation Button */}
            <View style={{ marginTop: 24, alignItems: 'center' }}>
              <Pressable
                onPress={() => {
                  // Reset all state for new conversation
                  setStatus('idle');
                  setTranscript(null);
                  setDiarizedSegments([]);
                  setAnalysis(null);
                  setMedications([]);
                  setVisitId(null);
                  setRecordingDuration(0);
                  // Reset form fields
                  setVisitDate(new Date().toISOString().split('T')[0]);
                  setDoctorName('');
                  setClinicName('');
                }}
                style={({ pressed }) => [
                  {
                    flexDirection: 'row',
                    alignItems: 'center',
                    paddingHorizontal: 24,
                    paddingVertical: 14,
                    borderRadius: 32,
                    minWidth: 200,
                    justifyContent: 'center',
                    overflow: 'hidden',
                  },
                  shadowStyle('#3b82f6', 8, 0.25, 16, 4),
                  { transform: [{ scale: pressed ? 0.95 : 1 }] },
                ]}
              >
                <LinearGradient
                  colors={['#3b82f6', '#2563eb', '#1d4ed8']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={{
                    position: 'absolute',
                    width: '100%',
                    height: '100%',
                    borderRadius: 32,
                  }}
                />
                <MaterialIcons name="add-circle-outline" size={24} color="#ffffff" />
                <Text style={{ 
                  fontSize: 16, 
                  fontWeight: '700', 
                  color: '#ffffff',
                  marginLeft: 8,
                }}>
                  {t('doctorVisit.newConversation')}
                </Text>
              </Pressable>
            </View>
          </View>
        )}

        {/* Saved Status */}
        {status === 'saved' && (
          <View style={{ alignItems: 'center', paddingVertical: 48 }}>
            <MaterialIcons name="check-circle" size={64} color="#10b981" />
            <Text style={{ fontSize: 18, fontWeight: '700', color: '#1e293b', marginTop: 16 }}>
              {t('doctorVisit.visitSaved')}
            </Text>
            <Text style={{ fontSize: 14, color: '#64748b', marginTop: 8, textAlign: 'center', marginBottom: 32 }}>
              {t('doctorVisit.canAnalyzeLater')}
            </Text>

            {/* New Conversation Button */}
            <Pressable
              onPress={() => {
                // Reset all state for new conversation
                setStatus('idle');
                setTranscript(null);
                setDiarizedSegments([]);
                setAnalysis(null);
                setMedications([]);
                setVisitId(null);
                setRecordingDuration(0);
                // Reset form fields
                setVisitDate(new Date().toISOString().split('T')[0]);
                setDoctorName('');
                setClinicName('');
              }}
              style={({ pressed }) => [
                {
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingHorizontal: 24,
                  paddingVertical: 14,
                  borderRadius: 32,
                  minWidth: 200,
                  justifyContent: 'center',
                  overflow: 'hidden',
                },
                shadowStyle('#3b82f6', 8, 0.25, 16, 4),
                { transform: [{ scale: pressed ? 0.95 : 1 }] },
              ]}
            >
              <LinearGradient
                colors={['#3b82f6', '#2563eb', '#1d4ed8']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={{
                  position: 'absolute',
                  width: '100%',
                  height: '100%',
                  borderRadius: 32,
                }}
              />
              <MaterialIcons name="add-circle-outline" size={24} color="#ffffff" />
              <Text style={{ 
                fontSize: 16, 
                fontWeight: '700', 
                color: '#ffffff',
                marginLeft: 8,
              }}>
                {t('doctorVisit.newConversation')}
              </Text>
            </Pressable>
          </View>
        )}
      </ScrollView>

      <Sidebar 
        visible={sidebarVisible} 
        onClose={() => setSidebarVisible(false)} 
        currentScreen="/(tabs)/doctor-visit" 
      />
    </SafeAreaView>
  );
}
