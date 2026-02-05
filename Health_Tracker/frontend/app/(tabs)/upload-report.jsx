import React, { useState, useRef, useEffect } from 'react';
import { 
  View, 
  Text, 
  SafeAreaView, 
  Pressable, 
  Alert,
  ActivityIndicator,
  Image,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Animated,
  Dimensions,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import labReportService from '../services/labReportService';
import Sidebar from '../components/Sidebar';
import authService from '../services/authService';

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

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB in bytes
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png'];
const ALLOWED_PDF_TYPE = 'application/pdf';

export default function UploadReport() {
  const { t, i18n } = useTranslation();
  const insets = useSafeAreaInsets();
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [selectedFile, setSelectedFile] = useState(null);
  const [reportName, setReportName] = useState('');
  const [validationErrors, setValidationErrors] = useState([]);

  // Animation refs
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 400,
      useNativeDriver: true,
    }).start();
  }, []);

  const toggleSidebar = () => {
    setSidebarVisible(!sidebarVisible);
  };

  const validateFile = (file) => {
    const errors = [];
    if (file.size && file.size > MAX_FILE_SIZE) {
      errors.push(t('upload.fileSizeExceeded', { size: (file.size / 1024 / 1024).toFixed(2) }));
    }
    const fileType = file.type?.toLowerCase();
    const isValidImage = ALLOWED_IMAGE_TYPES.includes(fileType);
    const isValidPDF = fileType === ALLOWED_PDF_TYPE;
    if (!isValidImage && !isValidPDF) {
      errors.push(t('upload.onlyPdfJpgPng'));
    }
    return errors;
  };

  const requestPermissions = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert(t('upload.permissionRequired'), t('upload.cameraPermissionNeeded'));
      return false;
    }
    return true;
  };

  const takePhoto = async () => {
    const hasPermission = await requestPermissions();
    if (!hasPermission) return;

    try {
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];
        const file = {
          uri: asset.uri,
          type: 'image/jpeg',
          name: `lab_report_${Date.now()}.jpg`,
          size: asset.fileSize,
        };
        
        // Validate the file
        const errors = validateFile(file);
        setValidationErrors(errors);
        
        setSelectedFile(file);
        
        if (!reportName) {
          const locale = (i18n.language || '').startsWith('ar') ? 'ar' : 'en-US';
          const date = new Date().toLocaleDateString(locale, { month: 'short', day: 'numeric', year: 'numeric' });
          setReportName(t('upload.labReportDefaultName', { date }));
        }
      }
    } catch (error) {
      console.error('Camera error:', error);
      Alert.alert(t('common.error'), t('upload.failedToTakePhoto'));
    }
  };

  const pickDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/*'],
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];
        const file = {
          uri: asset.uri,
          type: asset.mimeType || 'application/pdf',
          name: asset.name,
          size: asset.size,
        };
        
        // Validate the file
        const errors = validateFile(file);
        setValidationErrors(errors);
        
        setSelectedFile(file);
        
        // Auto-generate report name if empty
        if (!reportName) {
          const locale = (i18n.language || '').startsWith('ar') ? 'ar' : 'en-US';
          const date = new Date().toLocaleDateString(locale, { month: 'short', day: 'numeric', year: 'numeric' });
          setReportName(t('upload.labReportDefaultName', { date }));
        }
      }
    } catch (error) {
      console.error('Document picker error:', error);
      Alert.alert(t('common.error'), t('upload.failedToPickDocument'));
    }
  };

  const uploadFile = async () => {
    if (!selectedFile) {
      Alert.alert(t('upload.noFileSelected'), t('upload.pleaseSelectFile'));
      return;
    }
    if (validationErrors.length > 0) {
      Alert.alert(t('upload.invalidFile'), t('upload.fixErrorsBeforeUpload'));
      return;
    }
    if (!reportName.trim()) {
      Alert.alert(t('upload.reportNameRequiredTitle'), t('upload.pleaseEnterReportName'));
      return;
    }

    const totalStartTime = Date.now();
    
    try {
      setUploading(true);
      setUploadProgress(0);

      console.log('⏱️ ===== UPLOAD & ANALYSIS TIMING =====');
      console.log('📤 Starting upload with name:', reportName);
      console.log('⏰ Start time:', new Date().toLocaleTimeString());
      
      // Upload the file
      const uploadStart = Date.now();
      const uploadResponse = await labReportService.uploadReport(
        selectedFile.uri,
        selectedFile.type,
        (progress) => { setUploadProgress(progress); },
        selectedFile.name || undefined
      );
      const uploadTime = ((Date.now() - uploadStart) / 1000).toFixed(2);
      console.log(`⏱️ Upload completed in: ${uploadTime} seconds`);

      if (uploadResponse.status === 'success') {
        console.log('✅ Upload successful, starting analysis...');
        
        // Start analysis (synchronous - immediate processing)
        const analysisStart = Date.now();
        console.log('🤖 Starting OpenAI analysis (synchronous)...');
        const analysisResponse = await labReportService.analyzeReport(
          uploadResponse.data.id,
          i18n.language || 'en'
        );
        const analysisTime = ((Date.now() - analysisStart) / 1000).toFixed(2);
        console.log(`⏱️ Analysis completed in: ${analysisTime} seconds`);

        const totalTime = ((Date.now() - totalStartTime) / 1000).toFixed(2);
        console.log(`⏱️ TOTAL TIME: ${totalTime} seconds`);
        console.log(`⏱️ Breakdown: Upload ${uploadTime}s + Analysis ${analysisTime}s`);
        console.log('⏱️ ===== END TIMING =====');

        // Handle response (now always synchronous)
        if (analysisResponse.status === 'success') {
          // Analysis completed immediately
          Alert.alert(
            '✅ ' + t('upload.uploadSuccess'),
            t('upload.analyzedInSeconds', { name: reportName, seconds: totalTime }) || `Report "${reportName}" uploaded and analyzed successfully!`,
            [
              { text: t('upload.viewReport'), onPress: () => router.replace(`/(tabs)/report-detail?id=${uploadResponse.data.id}`) },
              { text: t('upload.goToReports'), onPress: () => router.replace('/(tabs)/reports') },
            ]
          );
        } else {
          // Error or unexpected status
          Alert.alert(
            '⚠️ ' + t('upload.uploadCompleteAnalysisFailed'),
            t('upload.uploadSuccessAnalysisFailedDesc', { name: reportName }) || `Report "${reportName}" uploaded successfully, but analysis failed to start. You can try analyzing it again from the report details.`,
            [
              { 
                text: t('upload.viewReport'), 
                onPress: () => router.replace(`/(tabs)/report-detail?id=${uploadResponse.data.id}`) 
              },
              { text: t('upload.goToReports'), onPress: () => router.replace('/(tabs)/reports') },
              {
                text: t('upload.tryAgain'),
                style: 'destructive',
                onPress: async () => {
                  try {
                    setUploading(true);
                    const retryAnalysis = await labReportService.analyzeReport(uploadResponse.data.id, i18n.language || 'en');
                    if (retryAnalysis.status === 'processing' || retryAnalysis.status === 'success') {
                      Alert.alert('✅ ' + t('upload.success'), t('upload.analysisStarted') || 'Analysis started! Please wait a few moments.');
                      router.replace(`/(tabs)/report-detail?id=${uploadResponse.data.id}`);
                    } else {
                      Alert.alert(t('upload.analysisFailed'), t('upload.analysisFailedConfig') || 'Could not start analysis. Please try again.');
                    }
                  } catch (err) {
                    Alert.alert(t('common.error'), err.message || t('upload.failedToRetryAnalysis'));
                  } finally {
                    setUploading(false);
                  }
                },
              },
            ]
          );
        }
      } else {
        throw new Error(uploadResponse.message || 'Upload failed');
      }
    } catch (error) {
      const totalTime = ((Date.now() - totalStartTime) / 1000).toFixed(2);
      console.error(`❌ Failed after ${totalTime} seconds`);
      console.error('Upload error:', error);
      
      let errorMessage = t('upload.uploadFailedGeneric');
      if (error.message?.includes('analyze')) {
        errorMessage = t('upload.uploadSuccessAnalysisFailedMessage');
      } else if (error.message?.includes('network') || error.message?.includes('fetch')) {
        errorMessage = t('upload.networkError');
      } else if (error.message?.includes('401') || error.message?.includes('auth')) {
        errorMessage = t('upload.authFailed');
      }
      Alert.alert(t('upload.uploadFailed'), errorMessage);
    } finally {
      setUploading(false);
      setUploadProgress(0);
      setSelectedFile(null);
      setReportName('');
      setValidationErrors([]);
    }
  };

  const clearSelection = () => {
    setSelectedFile(null);
    setReportName('');
    setValidationErrors([]);
  };

  const renderFilePreview = () => {
    if (!selectedFile) return null;

    const isImage = selectedFile.type.startsWith('image/');
    const hasErrors = validationErrors.length > 0;
    const fileSizeMB = selectedFile.size ? (selectedFile.size / 1024 / 1024).toFixed(2) : '0';

    return (
      <Animated.View style={{ opacity: fadeAnim }}>
        <View style={{
          backgroundColor: '#ffffff',
          borderRadius: 20,
          padding: 20,
          marginBottom: 16,
          borderWidth: 1.5,
          borderColor: hasErrors ? '#fecaca' : '#e2e8f0',
        }}
        >
          {/* Header with Close Button */}
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <LinearGradient
                colors={[hexToRgba('#3b82f6', 0.2), hexToRgba('#3b82f6', 0.1)]}
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 12,
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: 14,
                }}
              >
                <MaterialIcons name="check-circle" size={24} color="#3b82f6" />
              </LinearGradient>
              <View>
                <Text style={{ fontSize: 18, fontWeight: '700', color: '#1e293b', marginBottom: 2, letterSpacing: -0.3 }}>
                  {t('upload.fileSelected')}
                </Text>
                <Text style={{ fontSize: 13, color: '#64748b', fontWeight: '500' }}>
                  {fileSizeMB} MB • {selectedFile.type.split('/')[1].toUpperCase()}
                </Text>
              </View>
            </View>
            <Pressable
              onPress={clearSelection}
              style={({ pressed }) => [
                {
                  width: 40,
                  height: 40,
                  borderRadius: 12,
                  backgroundColor: '#fef2f2',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderWidth: 1,
                  borderColor: '#fecaca',
                },
                { transform: [{ scale: pressed ? 0.95 : 1 }] },
              ]}
            >
              <MaterialIcons name="close" size={20} color="#ef4444" />
            </Pressable>
          </View>

          {/* File Preview */}
          {isImage ? (
            <Image
              source={{ uri: selectedFile.uri }}
              style={{
                width: '100%',
                height: 220,
                borderRadius: 16,
                marginBottom: 16,
              }}
              resizeMode="cover"
            />
          ) : (
            <View style={{
              width: '100%',
              height: 220,
              backgroundColor: '#f8fafc',
              borderRadius: 16,
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 16,
              borderWidth: 2,
              borderColor: '#e2e8f0',
              borderStyle: 'dashed',
            }}>
              <MaterialIcons name="picture-as-pdf" size={64} color="#ef4444" />
              <Text style={{ fontSize: 16, fontWeight: '700', color: '#64748b', marginTop: 12 }}>
                {t('upload.pdfDocument')}
              </Text>
            </View>
          )}

          {/* Report Name Input */}
          <View style={{ marginBottom: 16 }}>
            <Text style={{ fontSize: 14, fontWeight: '700', color: '#374151', marginBottom: 8 }}>
              {t('upload.reportNameRequired')}
            </Text>
            <TextInput
              value={reportName}
              onChangeText={setReportName}
              placeholder={t('upload.reportNamePlaceholder')}
              placeholderTextColor="#9ca3af"
              style={{
                backgroundColor: '#f8fafc',
                borderWidth: 1.5,
                borderColor: reportName.trim() ? '#10b981' : '#e5e7eb',
                borderRadius: 12,
                paddingHorizontal: 16,
                paddingVertical: 14,
                fontSize: 16,
                color: '#1f2937',
                fontWeight: '500',
              }}
            />
          </View>

          {/* Centered Upload Button */}
          <View style={{ alignItems: 'center', marginTop: 8 }}>
            <Pressable
              onPress={uploadFile}
              disabled={uploading || hasErrors || !reportName.trim()}
              style={({ pressed }) => [
                {
                  borderRadius: 32,
                  overflow: 'hidden',
                  minWidth: 200,
                  borderWidth: 2,
                  borderColor: (uploading || hasErrors || !reportName.trim()) ? '#9ca3af' : '#ffffff',
                },
                shadowStyle((uploading || hasErrors || !reportName.trim()) ? '#9ca3af' : '#6366f1', 8, 0.35, 16, 4),
                { transform: [{ scale: pressed ? 0.97 : 1 }] },
              ]}
            >
              {(uploading || hasErrors || !reportName.trim()) ? (
                <View
                  style={{
                    backgroundColor: '#9ca3af',
                    paddingHorizontal: 32,
                    paddingVertical: 18,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    minHeight: 56,
                  }}
                >
                  {uploading ? (
                    <>
                      <ActivityIndicator size="small" color="white" />
                      <Text style={{ color: 'white', fontSize: 16, fontWeight: '700', marginLeft: 12 }}>
                        {t('upload.uploading')}
                      </Text>
                    </>
                  ) : (
                    <>
                      <MaterialIcons name="cloud-upload" size={24} color="white" />
                      <Text style={{ color: 'white', fontSize: 16, fontWeight: '700', marginLeft: 12 }}>
                        {t('upload.uploadReportButton')}
                      </Text>
                    </>
                  )}
                </View>
              ) : (
                <LinearGradient
                  colors={['#6366f1', '#4f46e5', '#4338ca', '#3730a3']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={{
                    paddingHorizontal: 32,
                    paddingVertical: 18,
                    flexDirection: 'row',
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
                    <MaterialIcons name="cloud-upload" size={24} color="white" />
                    <Text style={{ color: 'white', fontSize: 16, fontWeight: '700', marginLeft: 12, letterSpacing: 0.3 }}>
                      {t('upload.uploadReportButton')}
                    </Text>
                  </View>
                </LinearGradient>
              )}
            </Pressable>
          </View>

          {/* Upload Progress */}
          {uploading && (
            <View style={{ marginTop: 16 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                <Text style={{ fontSize: 14, color: '#64748b', fontWeight: '600' }}>
                  {t('upload.uploadingToCloud')}
                </Text>
                <Text style={{ fontSize: 14, color: '#6366f1', fontWeight: '700' }}>
                  {uploadProgress}%
                </Text>
              </View>
              <View style={{
                width: '100%',
                height: 8,
                backgroundColor: '#e5e7eb',
                borderRadius: 4,
                overflow: 'hidden',
              }}>
                <View 
                  style={{
                    height: '100%',
                    width: `${uploadProgress}%`,
                    backgroundColor: '#6366f1',
                    borderRadius: 4,
                  }}
                />
              </View>
            </View>
          )}

          {/* Validation Errors */}
          {hasErrors && (
            <View style={{ marginTop: 16, backgroundColor: '#fef2f2', borderRadius: 12, padding: 12, borderWidth: 1, borderColor: '#fecaca' }}>
              {validationErrors.map((error, index) => (
                <View key={index} style={{ flexDirection: 'row', alignItems: 'flex-start', marginBottom: index < validationErrors.length - 1 ? 6 : 0 }}>
                  <MaterialIcons name="error" size={16} color="#ef4444" style={{ marginRight: 8, marginTop: 2 }} />
                  <Text style={{ fontSize: 13, color: '#dc2626', flex: 1, lineHeight: 18, fontWeight: '500' }}>
                    {error}
                  </Text>
                </View>
              ))}
            </View>
          )}
        </View>
      </Animated.View>
    );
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
          
          <View style={{ flex: 1, justifyContent: 'center' }}>
            <Text style={{ fontSize: 28, fontWeight: '800', color: '#1e293b', letterSpacing: -0.5, lineHeight: 34 }}>
              {t('upload.title')}
            </Text>
            <Text style={{ fontSize: 14, color: '#64748b', marginTop: 2, fontWeight: '500', lineHeight: 18 }}>
              {t('upload.subtitle')}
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

      {/* Main Content - Scrollable */}
      <Animated.ScrollView 
        style={{ flex: 1, paddingHorizontal: 24 }}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 32 }}
      >
        {renderFilePreview()}

        {/* Upload Options */}
        <Animated.View style={{ opacity: fadeAnim }}>
          <View style={{
            backgroundColor: '#ffffff',
            borderRadius: 20,
            padding: 20,
            borderWidth: 1.5,
            borderColor: '#e2e8f0',
            ...shadowStyle('#000', 4, 0.1, 12, 4),
          }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 20 }}>
              <LinearGradient
                colors={[hexToRgba('#7c3aed', 0.2), hexToRgba('#7c3aed', 0.1)]}
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 12,
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: 14,
                }}
              >
                <MaterialIcons name="upload" size={22} color="#7c3aed" />
              </LinearGradient>
              <Text style={{ fontSize: 20, fontWeight: '800', color: '#1e293b', letterSpacing: -0.3 }}>
                {t('upload.chooseUploadMethod')}
              </Text>
            </View>

            {Platform.OS !== 'web' && (
            <Pressable
              onPress={takePhoto}
              disabled={uploading}
              style={({ pressed }) => [
                {
                  flexDirection: 'row',
                  alignItems: 'center',
                  padding: 16,
                  backgroundColor: '#eff6ff',
                  borderRadius: 16,
                  marginBottom: 12,
                  borderWidth: 1.5,
                  borderColor: '#bfdbfe',
                },
                { transform: [{ scale: pressed ? 0.98 : 1 }] },
              ]}
            >
              <View style={{
                width: 52,
                height: 52,
                borderRadius: 14,
                backgroundColor: '#dbeafe',
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: 16,
              }}>
                <MaterialIcons name="camera-alt" size={26} color="#3b82f6" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 17, fontWeight: '700', color: '#1e293b', marginBottom: 4, letterSpacing: -0.2 }}>
                  {t('upload.takePhoto')}
                </Text>
                <Text style={{ fontSize: 13, color: '#64748b', fontWeight: '500', lineHeight: 18 }}>
                  {t('upload.takePhotoDesc')}
                </Text>
              </View>
              <MaterialIcons name="chevron-right" size={24} color="#94a3b8" />
            </Pressable>
            )}

            {/* Upload File Option */}
            <Pressable
              onPress={pickDocument}
              disabled={uploading}
              style={({ pressed }) => [
                {
                  flexDirection: 'row',
                  alignItems: 'center',
                  padding: 16,
                  backgroundColor: '#f0fdf4',
                  borderRadius: 16,
                  borderWidth: 1.5,
                  borderColor: '#bbf7d0',
                },
                { transform: [{ scale: pressed ? 0.98 : 1 }] },
              ]}
            >
              <View style={{
                width: 52,
                height: 52,
                borderRadius: 14,
                backgroundColor: '#dcfce7',
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: 16,
              }}>
                <MaterialIcons name="upload-file" size={26} color="#10b981" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 17, fontWeight: '700', color: '#1e293b', marginBottom: 4, letterSpacing: -0.2 }}>
                  {t('upload.uploadFile')}
                </Text>
                <Text style={{ fontSize: 13, color: '#64748b', fontWeight: '500', lineHeight: 18 }}>
                  {t('upload.uploadFileDesc')}
                </Text>
              </View>
              <MaterialIcons name="chevron-right" size={24} color="#94a3b8" />
            </Pressable>
          </View>
        </Animated.View>

        {/* Helpful Tip - Only shown when no file is selected */}
        {!selectedFile && (
          <Animated.View style={{ opacity: fadeAnim }}>
            <View style={{
              backgroundColor: '#fffbeb',
              borderRadius: 16,
              padding: 16,
              marginTop: 16,
              borderWidth: 1.5,
              borderColor: '#fde68a',
            }}>
              <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
                <View style={{
                  width: 32,
                  height: 32,
                  borderRadius: 8,
                  backgroundColor: '#fef3c7',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: 12,
                }}>
                  <MaterialIcons name="lightbulb" size={18} color="#d97706" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 15, fontWeight: '700', color: '#92400e', marginBottom: 6, letterSpacing: -0.2 }}>
                    💡 {t('upload.quickTip')}
                  </Text>
                  <Text style={{ fontSize: 13, color: '#78350f', lineHeight: 20, fontWeight: '500' }}>
                    {t('upload.supportedFormatsTip')}
                  </Text>
                </View>
              </View>
            </View>
          </Animated.View>
        )}
      </Animated.ScrollView>

      {/* Sidebar */}
      <Sidebar
        visible={sidebarVisible}
        onClose={() => setSidebarVisible(false)}
        currentScreen="/(tabs)/upload-report"
      />
    </SafeAreaView>
  );
}
