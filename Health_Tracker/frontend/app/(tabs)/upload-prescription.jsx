import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  SafeAreaView,
  Pressable,
  Alert,
  ActivityIndicator,
  Image,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Linking,
  Platform,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import * as ImagePicker from 'expo-image-picker';
import medicationService from '../services/medicationService';
import Sidebar from '../components/Sidebar';

export default function UploadPrescription() {
  const { t } = useTranslation();
  const params = useLocalSearchParams();
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [analysis, setAnalysis] = useState(null);
  const [showAnalysis, setShowAnalysis] = useState(false);
  const [isHistoryView, setIsHistoryView] = useState(false);
  const [imageError, setImageError] = useState(false);
  const abortControllerRef = useRef(null);

             
         
 


  
  useEffect(() => {
    
    if (params.history_item && params.from_history === 'true') {
      const loadHistoryItem = async () => {
        try {
          const historyItem = JSON.parse(params.history_item);
          console.log('Loading history item:', historyItem);
          
          // Set the analysis data first
          if (historyItem.analysis) {
            setAnalysis(historyItem.analysis);
          } else if (historyItem.medications) {
            // Build analysis object from history item
            setAnalysis({
              summary: historyItem.summary,
              medications: historyItem.medications,
              recommendations: historyItem.recommendations,
            });
          }
          
          // Set the image URL from history - check if it's an S3 URL
          if (historyItem.image_url) {
            const imageUrl = historyItem.image_url;
            
            // Check if it's an S3 URL (needs signed URL)
            if (imageUrl.includes('amazonaws.com') || imageUrl.includes('s3.') || imageUrl.includes('prescriptions/')) {
              console.log('S3 URL detected, fetching signed URL for:', historyItem.id);
              
              try {
                // Fetch signed URL for prescription image
                const signedUrlResponse = await medicationService.getPrescriptionSignedUrl(historyItem.id);
                if (signedUrlResponse.status === 'success' && signedUrlResponse.data?.signed_url) {
                  console.log('✅ Got signed URL for prescription image');
                  setSelectedImage(signedUrlResponse.data.signed_url);
                } else {
                  console.warn('Failed to get signed URL, using original URL');
                  setSelectedImage(imageUrl);
                }
              } catch (error) {
                console.error('Failed to fetch signed URL, using original URL:', error);
                setSelectedImage(imageUrl); // Fallback to original URL
              }
            } else {
              // Local URI or other URL - use directly
              console.log('Setting image URL:', imageUrl);
              setSelectedImage(imageUrl);
            }
          } else {
            console.error('No image_url found in history item');
          }
          
          // Show analysis
          setShowAnalysis(true);
          setIsHistoryView(true);
          setImageError(false); // Reset image error state
        } catch (e) {
          console.error('Failed to parse history item:', e);
        }
      };
      
      loadHistoryItem();
    }
  }, [params.history_item, params.from_history]);


  const toggleSidebar = () => {
    setSidebarVisible(!sidebarVisible);
  };

  const requestPermissions = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert(
        t('medicationRecognition.permissionRequired'),
        t('medicationRecognition.cameraPermissionNeeded')
      );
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
        console.log('📸 New photo taken, clearing previous analysis');
        setSelectedImage(result.assets[0].uri);
        setAnalysis(null);
        setShowAnalysis(false);
      }
    } catch (error) {
      console.error('Error taking photo:', error);
      Alert.alert(t('medicationRecognition.error'), t('medicationRecognition.failedToTakePhoto'));
    }
  };

  const pickFromGallery = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        console.log('🖼️ New image selected from gallery, clearing previous analysis');
        const asset = result.assets[0];
        console.log('🖼️ Image asset:', {
          uri: asset.uri,
          type: asset.type,
          width: asset.width,
          height: asset.height,
          fileSize: asset.fileSize,
          hasFile: !!asset.file
        });
        
        // On web, use the URI (which should be a blob URL)
        // The medicationService will handle converting it to a File
        setSelectedImage(asset.uri);
        setAnalysis(null);
        setShowAnalysis(false);
      }
    } catch (error) {
      console.error('Error picking image:', error);
      Alert.alert(t('medicationRecognition.error'), t('medicationRecognition.failedToPickImage'));
    }
  };

  // Polling removed - all processing is now synchronous (no queue/Redis)
  // Analysis happens immediately, no need for polling

  const uploadAndAnalyze = async () => {
    if (!selectedImage) {
      Alert.alert(t('medicationRecognition.noImage'), t('medicationRecognition.pleaseSelectPhoto'));
      return;
    }

    try {
      abortControllerRef.current = new AbortController();
      setUploading(true);
      console.log('📤 Uploading prescription and analyzing synchronously...');
      console.log('📤 Selected image URI:', selectedImage);
      
      const response = await medicationService.uploadPrescription(selectedImage, {
        signal: abortControllerRef.current.signal
      });

      console.log('📥 Upload response:', {
        status: response.status,
        hasAnalysis: !!response.data?.analysis,
        hasData: !!response.data,
        fullResponse: response
      });

      // Handle response - now always synchronous (no queue/Redis)
      if (response.status === 'success' && response.data?.analysis) {
        // Analysis completed immediately (synchronous)
        console.log('✅ Analysis completed immediately (synchronous)', {
          hasSummary: !!response.data.analysis.summary,
          medicationsCount: response.data.analysis.medications?.length || 0,
          hasRecommendations: !!response.data.analysis.recommendations
        });
        
        setAnalysis(response.data.analysis);
        setShowAnalysis(true);
        Alert.alert(t('common.success'), t('medicationRecognition.prescriptionAnalyzed'));
      } else {
        // Error or unexpected status
        console.error('❌ Unexpected response status:', response);
        const errorMsg = response.message || 'Analysis failed - no analysis data in response';
        console.error('❌ Error details:', errorMsg);
        throw new Error(errorMsg);
      }
    } catch (error) {
      if (error.name === 'AbortError') {
        console.log('⚠️ Upload cancelled by user');
        Alert.alert(t('medicationRecognition.cancelled'), t('medicationRecognition.analysisCancelled'));
      } else {
        console.error('❌ Upload/Analysis error:', error);
        console.error('❌ Error stack:', error.stack);
        console.error('❌ Error details:', {
          name: error.name,
          message: error.message,
          response: error.response,
          data: error.response?.data
        });
        
        // Build a more detailed error message
        let errorMessage = error.message || t('medicationRecognition.failedToAnalyze');
        
        // Check for specific error types
        if (error.message?.includes('Failed to process image')) {
          errorMessage = error.message;
        } else if (error.message?.includes('Unable to process image')) {
          errorMessage = error.message;
        } else if (error.response?.data?.message) {
          errorMessage = error.response.data.message;
        } else if (error.message) {
          errorMessage = error.message;
        }
        
        Alert.alert(
          t('medicationRecognition.analysisFailed'),
          errorMessage
        );
      }
    } finally {
      setUploading(false);
      abortControllerRef.current = null;
    }
  };

  const cancelUpload = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
  };

     const resetUpload = () => {
     setSelectedImage(null);
     setAnalysis(null);
     setShowAnalysis(false);
     setIsHistoryView(false);
     setImageError(false);
   };

   const handleImageError = (error) => {
     console.error('Failed to load image:', selectedImage, error);
     setImageError(true);
     // If it's an S3 URL and it fails, provide helpful message
     if (selectedImage && selectedImage.includes('amazonaws.com')) {
       console.warn('S3 image URL may be expired or inaccessible:', selectedImage);
     }
   };

  const openChat = () => {
    router.push({
      pathname: '/(tabs)/chat-medication',
      params: {
        analysis: JSON.stringify(analysis),
      }
    });
  };

  const openHistory = () => {
    router.push('/(tabs)/medication-history');
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#f8fafc' }}>
      {/* Header */}
      <View style={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: 16, backgroundColor: '#ffffff', borderBottomWidth: 1, borderBottomColor: '#e5e7eb' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Pressable
            onPress={toggleSidebar}
            style={{
              width: 44,
              height: 44,
              borderRadius: 22,
              backgroundColor: '#f1f5f9',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <MaterialIcons name="menu" size={24} color="#374151" />
          </Pressable>

          <View style={{ flex: 1, marginHorizontal: 16 }}>
            <Text style={{ fontSize: 24, fontWeight: '800', color: '#1e293b' }}>
              {isHistoryView ? t('medicationRecognition.analysisDetails') : t('medicationRecognition.title')}
            </Text>
            <Text style={{ fontSize: 14, color: '#64748b', marginTop: 2 }}>
              {isHistoryView ? t('medicationRecognition.viewAnalysisHistory') : t('medicationRecognition.subtitle')}
            </Text>
          </View>

          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Pressable
              onPress={openHistory}
              style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                backgroundColor: '#f1f5f9',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <MaterialIcons name="history" size={24} color="#374151" />
            </Pressable>

            <Pressable
              onPress={() => {
                if (isHistoryView) {
                  // If viewing history, reset to clean state
                  setSelectedImage(null);
                  setAnalysis(null);
                  setShowAnalysis(false);
                  setIsHistoryView(false);
                } else {
                  // Otherwise, go back to a safe patient screen (never to doctor)
                  router.replace('/(tabs)/profile');
                }
              }}
              style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                backgroundColor: '#f1f5f9',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <MaterialIcons name="close" size={24} color="#374151" />
            </Pressable>
          </View>
        </View>
      </View>

      {/* Content */}
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 20 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Image Selection Section */}
        {!selectedImage ? (
          <View style={{ alignItems: 'center', paddingVertical: 40 }}>
            <View style={{ width: 120, height: 120, borderRadius: 60, backgroundColor: '#ede9fe', alignItems: 'center', justifyContent: 'center', marginBottom: 24 }}>
              <MaterialIcons name="medication" size={64} color="#7c3aed" />
            </View>
            <Text style={{ fontSize: 20, fontWeight: '700', color: '#1e293b', marginBottom: 8, textAlign: 'center' }}>
              {t('medicationRecognition.takeOrSelectPhoto')}
            </Text>
            <Text style={{ fontSize: 14, color: '#64748b', marginBottom: 32, textAlign: 'center', paddingHorizontal: 20 }}>
              {t('medicationRecognition.takeOrSelectDesc')}
            </Text>

            {Platform.OS !== 'web' && (
            <Pressable
              onPress={takePhoto}
              style={{
                backgroundColor: '#667eea',
                paddingHorizontal: 32,
                paddingVertical: 16,
                borderRadius: 16,
                flexDirection: 'row',
                alignItems: 'center',
                marginBottom: 16,
                width: '100%',
                maxWidth: 300,
              }}
            >
              <MaterialIcons name="camera-alt" size={24} color="#ffffff" />
              <Text style={{ fontSize: 16, fontWeight: '600', color: '#ffffff', marginLeft: 12 }}>
                {t('medicationRecognition.takePhoto')}
              </Text>
            </Pressable>
            )}

            {/* Gallery Button */}
            <Pressable
              onPress={pickFromGallery}
              style={{
                backgroundColor: '#ffffff',
                borderWidth: 2,
                borderColor: '#667eea',
                paddingHorizontal: 32,
                paddingVertical: 16,
                borderRadius: 16,
                flexDirection: 'row',
                alignItems: 'center',
                width: '100%',
                maxWidth: 300,
              }}
            >
              <MaterialIcons name="photo-library" size={24} color="#667eea" />
              <Text style={{ fontSize: 16, fontWeight: '600', color: '#667eea', marginLeft: 12 }}>
                {t('medicationRecognition.chooseFromGallery')}
              </Text>
            </Pressable>
          </View>
        ) : (
          <View>
                         {/* Selected Image Preview */}
             <View style={{ marginBottom: 24 }}>
               <View style={{ position: 'relative', width: '100%', height: 300, borderRadius: 16, overflow: 'hidden', backgroundColor: '#f1f5f9' }}>
                                   {imageError ? (
                    <View style={{ width: '100%', height: '100%', justifyContent: 'center', alignItems: 'center', padding: 20 }}>
                      <MaterialIcons name="broken-image" size={64} color="#94a3b8" />
                      <Text style={{ fontSize: 14, color: '#64748b', marginTop: 12, textAlign: 'center' }}>{t('medicationRecognition.failedToLoadImage')}</Text>
                      <Text style={{ fontSize: 12, color: '#cbd5e1', marginTop: 8, textAlign: 'center' }}>{t('medicationRecognition.imageMayBeDeleted')}</Text>
                    </View>
                  ) : (
                    <Image 
                      source={{ 
                        uri: selectedImage,
                        cache: isHistoryView ? 'reload' : 'default'
                      }} 
                      style={{ width: '100%', height: '100%' }} 
                      resizeMode="contain"
                      onError={handleImageError}
                      onLoadStart={() => {
                        setImageError(false);
                        console.log('Loading image:', selectedImage);
                      }}
                      onLoad={() => {
                        console.log('Image loaded successfully:', selectedImage);
                        setImageError(false);
                      }}
                    />
                  )}
                {!isHistoryView && (
                  <Pressable
                    onPress={resetUpload}
                    style={{
                      position: 'absolute',
                      top: 12,
                      right: 12,
                      width: 40,
                      height: 40,
                      borderRadius: 20,
                      backgroundColor: 'rgba(0, 0, 0, 0.6)',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <MaterialIcons name="close" size={24} color="#ffffff" />
                  </Pressable>
                )}
              </View>
            </View>

            {/* Upload Button */}
            {!showAnalysis && (
              <View style={{ marginBottom: 24 }}>
                <Pressable
                  onPress={uploadAndAnalyze}
                  disabled={uploading}
                  style={{
                    backgroundColor: uploading ? '#94a3b8' : '#10b981',
                    paddingVertical: 16,
                    borderRadius: 16,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {uploading ? (
                    <>
                      <ActivityIndicator size="small" color="#ffffff" />
                      <Text style={{ fontSize: 16, fontWeight: '600', color: '#ffffff', marginLeft: 12 }}>
                        {t('medicationRecognition.analyzing') || 'Analyzing...'}
                      </Text>
                    </>
                  ) : (
                    <>
                      <MaterialIcons name="upload" size={24} color="#ffffff" />
                      <Text style={{ fontSize: 16, fontWeight: '600', color: '#ffffff', marginLeft: 12 }}>
                        {t('medicationRecognition.analyzeMedication')}
                      </Text>
                    </>
                  )}
                </Pressable>

                {/* Cancel Button */}
                {uploading && (
                  <Pressable
                    onPress={cancelUpload}
                    style={{
                      backgroundColor: '#ef4444',
                      paddingVertical: 12,
                      borderRadius: 16,
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginTop: 12,
                    }}
                  >
                    <MaterialIcons name="close" size={20} color="#ffffff" />
                    <Text style={{ fontSize: 15, fontWeight: '600', color: '#ffffff', marginLeft: 8 }}>
                      {t('medicationRecognition.cancelAnalysis')}
                    </Text>
                  </Pressable>
                )}
              </View>
            )}

            {/* Analysis Results */}
            {showAnalysis && analysis && (
              <View style={{ marginTop: 24 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
                  <MaterialIcons name="psychology" size={28} color="#667eea" />
                  <Text style={{ fontSize: 20, fontWeight: '700', color: '#1e293b', marginLeft: 8 }}>
                    {t('medicationRecognition.aiAnalysisResults')}
                  </Text>
                </View>

                {/* Summary */}
                {analysis.summary && (
                  <View style={{ backgroundColor: '#ffffff', padding: 16, borderRadius: 16, marginBottom: 16, borderLeftWidth: 4, borderLeftColor: '#667eea' }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                      <MaterialIcons name="summarize" size={20} color="#667eea" />
                      <Text style={{ fontSize: 16, fontWeight: '700', color: '#1e293b', marginLeft: 8 }}>
                        {t('medicationRecognition.summary')}
                      </Text>
                    </View>
                    <Text style={{ fontSize: 14, color: '#64748b', lineHeight: 22 }}>
                      {analysis.summary}
                    </Text>
                  </View>
                )}

                {/* Medications */}
                {analysis.medications && analysis.medications.length > 0 && (
                  <View style={{ marginBottom: 16 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
                      <MaterialIcons name="medication" size={24} color="#10b981" />
                      <Text style={{ fontSize: 18, fontWeight: '700', color: '#1e293b', marginLeft: 8 }}>
                        {t('medicationRecognition.medications')} ({analysis.medications.length})
                      </Text>
                    </View>

                    {analysis.medications.map((med, index) => (
                      <View key={index} style={{ backgroundColor: '#ffffff', padding: 16, borderRadius: 16, marginBottom: 12 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'flex-start', marginBottom: 8 }}>
                          <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: '#dcfce7', alignItems: 'center', justifyContent: 'center' }}>
                            <Text style={{ fontSize: 14, fontWeight: '700', color: '#10b981' }}>
                              {index + 1}
                            </Text>
                          </View>
                          <View style={{ flex: 1, marginLeft: 12 }}>
                            <Text style={{ fontSize: 16, fontWeight: '700', color: '#1e293b' }}>
                              {med.name || 'Unknown Medication'}
                            </Text>
                          </View>
                        </View>

                        {med.purpose && (
                          <View style={{ marginTop: 8, paddingLeft: 44 }}>
                            <Text style={{ fontSize: 12, fontWeight: '600', color: '#64748b', marginBottom: 4 }}>
                              {t('medicationRecognition.purpose')}:
                            </Text>
                            <Text style={{ fontSize: 14, color: '#1e293b' }}>{med.purpose}</Text>
                          </View>
                        )}

                        {(med.dosage || med.frequency) && (
                          <View style={{ marginTop: 8, paddingLeft: 44 }}>
                            <Text style={{ fontSize: 12, fontWeight: '600', color: '#64748b', marginBottom: 4 }}>
                              {t('medicationRecognition.dosage')}:
                            </Text>
                            <Text style={{ fontSize: 14, color: '#1e293b' }}>
                              {[med.dosage, med.frequency].filter(Boolean).join(' • ')}
                            </Text>
                          </View>
                        )}

                        {med.usage && (
                          <View style={{ marginTop: 8, paddingLeft: 44 }}>
                            <Text style={{ fontSize: 12, fontWeight: '600', color: '#64748b', marginBottom: 4 }}>
                              {t('medicationRecognition.usage')}:
                            </Text>
                            <Text style={{ fontSize: 14, color: '#1e293b' }}>{med.usage}</Text>
                          </View>
                        )}

                        {med.warnings && (
                          <View style={{ marginTop: 8, paddingLeft: 44, padding: 8, backgroundColor: '#fef2f2', borderRadius: 8 }}>
                            <Text style={{ fontSize: 12, fontWeight: '600', color: '#ef4444', marginBottom: 4 }}>
                              {t('medicationRecognition.warnings')}:
                            </Text>
                            <Text style={{ fontSize: 14, color: '#991b1b' }}>{med.warnings}</Text>
                          </View>
                        )}
                      </View>
                    ))}
                  </View>
                )}

                {/* Recommendations */}
                {analysis.recommendations && (
                  <View style={{ backgroundColor: '#ffffff', padding: 16, borderRadius: 16, borderLeftWidth: 4, borderLeftColor: '#10b981', marginBottom: 16 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                      <MaterialIcons name="lightbulb" size={20} color="#10b981" />
                      <Text style={{ fontSize: 16, fontWeight: '700', color: '#1e293b', marginLeft: 8 }}>
                        Recommendations
                      </Text>
                    </View>
                    <Text style={{ fontSize: 14, color: '#64748b', lineHeight: 22 }}>
                      {analysis.recommendations}
                    </Text>
                  </View>
                )}

                {/* References Section */}
                {analysis.medications && analysis.medications.length > 0 && (
                  <View style={{ backgroundColor: '#ffffff', padding: 16, borderRadius: 16, borderLeftWidth: 4, borderLeftColor: '#6366f1', marginBottom: 16 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
                      <MaterialIcons name="link" size={20} color="#6366f1" />
                      <Text style={{ fontSize: 16, fontWeight: '700', color: '#1e293b', marginLeft: 8 }}>
                        {t('medicationRecognition.references')}
                      </Text>
                    </View>
                    <Text style={{ fontSize: 13, color: '#64748b', marginBottom: 12, lineHeight: 20 }}>
                      {t('medicationRecognition.referencesDesc')}:
                    </Text>
                    
                    {analysis.medications.map((med, index) => {
                      const medName = med.name || 'Unknown';
                      const searchQuery = encodeURIComponent(medName);
                      
                      return (
                        <View key={index} style={{ marginBottom: 12 }}>
                          <Text style={{ fontSize: 13, fontWeight: '600', color: '#1e293b', marginBottom: 8 }}>
                            {medName}
                          </Text>
                          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                            <Pressable
                              onPress={() => {
                                const url = `https://www.webmd.com/drugs/search?query=${searchQuery}`;
                                Linking.openURL(url).catch(err => console.error('Failed to open URL:', err));
                              }}
                              style={{
                                backgroundColor: '#f0f4ff',
                                paddingHorizontal: 12,
                                paddingVertical: 8,
                                borderRadius: 8,
                                borderWidth: 1,
                                borderColor: '#6366f1',
                              }}
                            >
                              <Text style={{ fontSize: 12, color: '#6366f1', fontWeight: '600' }}>
                                🔗 WebMD
                              </Text>
                            </Pressable>
                            
                            <Pressable
                              onPress={() => {
                                const url = `https://www.drugs.com/search.php?searchterm=${searchQuery}`;
                                Linking.openURL(url).catch(err => console.error('Failed to open URL:', err));
                              }}
                              style={{
                                backgroundColor: '#f0fdf4',
                                paddingHorizontal: 12,
                                paddingVertical: 8,
                                borderRadius: 8,
                                borderWidth: 1,
                                borderColor: '#10b981',
                              }}
                            >
                              <Text style={{ fontSize: 12, color: '#10b981', fontWeight: '600' }}>
                                🔗 Drugs.com
                              </Text>
                            </Pressable>
                            
                            <Pressable
                              onPress={() => {
                                const url = `https://medlineplus.gov/druginfo/meds/${searchQuery.toLowerCase().replace(/\s+/g, '')}.html`;
                                Linking.openURL(url).catch(err => console.error('Failed to open URL:', err));
                              }}
                              style={{
                                backgroundColor: '#fef2f2',
                                paddingHorizontal: 12,
                                paddingVertical: 8,
                                borderRadius: 8,
                                borderWidth: 1,
                                borderColor: '#ef4444',
                              }}
                            >
                              <Text style={{ fontSize: 12, color: '#ef4444', fontWeight: '600' }}>
                                🔗 MedlinePlus
                              </Text>
                            </Pressable>
                          </View>
                        </View>
                      );
                    })}
                    
                    <Text style={{ fontSize: 11, color: '#94a3b8', marginTop: 8, fontStyle: 'italic' }}>
                      {t('medicationRecognition.clickLinksToView')}
                    </Text>
                  </View>
                )}

                {/* Add to Tracker Button */}
                {analysis.medications && analysis.medications.length > 0 && (
                  <Pressable
                    onPress={() => {
                      const firstMed = analysis.medications[0];
                      router.push({
                        pathname: '/(tabs)/add-medication',
                        params: {
                          prefilled: 'true',
                          name: firstMed.name || '',
                          purpose: firstMed.purpose || '',
                          dosage: firstMed.dosage || '',
                          frequency: firstMed.frequency || '',
                          usage: firstMed.usage || '',
                          warnings: firstMed.warnings || '',
                          summary: analysis.summary || '',
                        }
                      });
                    }}
                    style={{
                      backgroundColor: '#667eea',
                      paddingVertical: 16,
                      borderRadius: 16,
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginTop: 16,
                      shadowColor: '#667eea',
                      shadowOffset: { width: 0, height: 4 },
                      shadowOpacity: 0.3,
                      shadowRadius: 8,
                      elevation: 5,
                    }}
                  >
                    <MaterialIcons name="add-circle" size={24} color="#ffffff" />
                    <Text style={{ fontSize: 16, fontWeight: '700', color: '#ffffff', marginLeft: 10 }}>
                      {t('medicationRecognition.addToMedicationTracker')}
                    </Text>
                  </Pressable>
                )}
              </View>
            )}
          </View>
        )}
      </ScrollView>

      {/* Sidebar */}
      <Sidebar visible={sidebarVisible} onClose={() => setSidebarVisible(false)} currentScreen="/(tabs)/upload-prescription" />

      {/* Floating Chatbot Button */}
      {showAnalysis && analysis && (
        <Pressable
          onPress={openChat}
          style={{
            position: 'absolute',
            bottom: 24,
            right: 24,
            width: 60,
            height: 60,
            borderRadius: 30,
            backgroundColor: '#667eea',
            alignItems: 'center',
            justifyContent: 'center',
            shadowColor: '#667eea',
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.4,
            shadowRadius: 8,
            elevation: 8,
          }}
        >
          <MaterialIcons name="chat" size={28} color="#ffffff" />
        </Pressable>
      )}


    </SafeAreaView>
  );
}
