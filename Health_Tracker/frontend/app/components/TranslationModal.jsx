import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  Pressable,
  StyleSheet,
  ActivityIndicator,
  ScrollView,
  Platform,
  Alert,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import translationService from '../services/translationService';

const TranslationModal = ({ visible, onClose, lab, sourceLanguage = 'english', targetLanguage = 'arabic' }) => {
  const [loading, setLoading] = useState(false);
  const [translatedLab, setTranslatedLab] = useState(null);
  const [error, setError] = useState(null);
  const [modelDownloading, setModelDownloading] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState(0);

  useEffect(() => {
    if (visible && lab) {
      translateLabValue();
    } else {
      setTranslatedLab(null);
      setError(null);
    }
  }, [visible, lab]);

  const translateLabValue = async () => {
    if (!lab) return;

    setLoading(true);
    setError(null);
    setTranslatedLab(null);

    try {
      // Check if ML Kit is available
      if (!translationService.isAvailable()) {
        // Use fallback translation (simple dictionary-based)
        const translated = getFallbackTranslation(lab, targetLanguage);
        setTranslatedLab(translated);
        setLoading(false);
        return;
      }

      // Check if model needs to be downloaded
      const isDownloaded = await translationService.isModelDownloaded(sourceLanguage, targetLanguage);
      
      if (!isDownloaded) {
        setModelDownloading(true);
        setDownloadProgress(0);
        
        try {
          // Download model
          await translationService.downloadModel(sourceLanguage, targetLanguage);
          setModelDownloading(false);
          setDownloadProgress(100);
        } catch (downloadError) {
          console.error('Model download error:', downloadError);
          // Use fallback if download fails
          const translated = getFallbackTranslation(lab, targetLanguage);
          setTranslatedLab(translated);
          setModelDownloading(false);
          setLoading(false);
          return;
        }
      }

      // Translate the lab value
      const translated = await translationService.translateLabValue(lab, targetLanguage);
      
      // If translation returned original (failed), use fallback
      if (translated && (!translated.translated_name || translated.translated_name === translated.original_name)) {
        const fallback = getFallbackTranslation(lab, targetLanguage);
        setTranslatedLab(fallback);
      } else {
        setTranslatedLab(translated);
      }
    } catch (error) {
      console.error('Translation error:', error);
      // Use fallback translation on error
      const translated = getFallbackTranslation(lab, targetLanguage);
      setTranslatedLab(translated);
    } finally {
      setLoading(false);
      setModelDownloading(false);
    }
  };

  // Fallback translation using simple dictionary
  const getFallbackTranslation = (lab, targetLanguage) => {
    const translations = {
      arabic: {
        status: {
          'normal': 'طبيعي',
          'high': 'مرتفع',
          'low': 'منخفض',
          'critical': 'حرج',
          'unknown': 'غير معروف',
        },
        common: {
          'Your Value': 'قيمتك',
          'Reference Range': 'المدى المرجعي',
          'Status': 'الحالة',
          'Explanation': 'شرح',
        }
      },
      spanish: {
        status: {
          'normal': 'Normal',
          'high': 'Alto',
          'low': 'Bajo',
          'critical': 'Crítico',
          'unknown': 'Desconocido',
        },
        common: {
          'Your Value': 'Tu Valor',
          'Reference Range': 'Rango de Referencia',
          'Status': 'Estado',
          'Explanation': 'Explicación',
        }
      },
      french: {
        status: {
          'normal': 'Normal',
          'high': 'Élevé',
          'low': 'Faible',
          'critical': 'Critique',
          'unknown': 'Inconnu',
        },
        common: {
          'Your Value': 'Votre Valeur',
          'Reference Range': 'Plage de Référence',
          'Status': 'Statut',
          'Explanation': 'Explication',
        }
      }
    };

    const langTranslations = translations[targetLanguage.toLowerCase()] || translations.arabic;
    
    return {
      ...lab,
      translated_name: lab.simple_name || lab.name, // Keep original for now (would need a medical dictionary)
      translated_explanation: lab.simple_explanation, // Keep original for now
      translated_status: langTranslations.status[lab.flag] || lab.flag,
      original_name: lab.simple_name || lab.name,
      original_explanation: lab.simple_explanation,
      isFallback: true, // Mark as fallback translation
    };
  };

  const getLanguageName = (code) => {
    const names = {
      'english': 'English',
      'arabic': 'Arabic',
      'spanish': 'Spanish',
      'french': 'French',
      'german': 'German',
    };
    return names[code.toLowerCase()] || code;
  };

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        
        <View style={styles.modal}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <View style={styles.iconContainer}>
                <MaterialIcons name="translate" size={24} color="#f59e0b" />
              </View>
              <View>
                <Text style={styles.headerTitle}>Translation</Text>
                <Text style={styles.headerSubtitle}>
                  {getLanguageName(sourceLanguage)} → {getLanguageName(targetLanguage)}
                </Text>
              </View>
            </View>
            <Pressable onPress={onClose} style={styles.closeButton}>
              <MaterialIcons name="close" size={24} color="#6b7280" />
            </Pressable>
          </View>

          {/* Content */}
          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {modelDownloading && (
              <View style={styles.downloadContainer}>
                <ActivityIndicator size="large" color="#f59e0b" />
                <Text style={styles.downloadText}>
                  Downloading translation model...
                </Text>
                <Text style={styles.downloadSubtext}>
                  This is a one-time download. Future translations will work offline.
                </Text>
              </View>
            )}

            {loading && !modelDownloading && (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#f59e0b" />
                <Text style={styles.loadingText}>Translating...</Text>
              </View>
            )}

            {error && (
              <View style={styles.errorContainer}>
                <MaterialIcons name="error-outline" size={48} color="#ef4444" />
                <Text style={styles.errorTitle}>Translation Error</Text>
                <Text style={styles.errorText}>{error}</Text>
                <Pressable
                  style={styles.retryButton}
                  onPress={translateLabValue}
                >
                  <Text style={styles.retryButtonText}>Try Again</Text>
                </Pressable>
              </View>
            )}

            {translatedLab && !loading && !error && (
              <View style={styles.translationContainer}>
                {/* Fallback Notice */}
                {translatedLab.isFallback && (
                  <View style={styles.fallbackNotice}>
                    <MaterialIcons name="info-outline" size={16} color="#f59e0b" />
                    <Text style={styles.fallbackText}>
                      Using basic translation. Install ML Kit for full offline translation.
                    </Text>
                  </View>
                )}

                {/* Lab Name */}
                <View style={styles.section}>
                  <Text style={styles.sectionLabel}>Lab Name</Text>
                  <View style={styles.translationPair}>
                    <View style={styles.originalBox}>
                      <Text style={styles.originalLabel}>Original (English)</Text>
                      <Text style={styles.originalText}>
                        {translatedLab.original_name || lab.name || lab.analyte || 'Unknown'}
                      </Text>
                    </View>
                    <MaterialIcons name="arrow-forward" size={20} color="#9ca3af" style={styles.arrow} />
                    <View style={styles.translatedBox}>
                      <Text style={styles.translatedLabel}>Translated ({getLanguageName(targetLanguage)})</Text>
                      <Text style={styles.translatedText}>
                        {translatedLab.translated_name || translatedLab.original_name || lab.name || 'N/A'}
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Value */}
                <View style={styles.section}>
                  <Text style={styles.sectionLabel}>Value</Text>
                  <View style={styles.valueBox}>
                    <Text style={styles.valueText}>
                      {lab.value} {lab.unit || ''}
                    </Text>
                    <Text style={styles.valueSubtext}>
                      Reference: {lab.reference_range || 'N/A'}
                    </Text>
                  </View>
                </View>

                {/* Status */}
                {translatedLab.translated_status && (
                  <View style={styles.section}>
                    <Text style={styles.sectionLabel}>Status</Text>
                    <View style={styles.translationPair}>
                      <View style={styles.originalBox}>
                        <Text style={styles.originalLabel}>Original</Text>
                        <Text style={styles.originalText}>
                          {lab.flag || 'Unknown'}
                        </Text>
                      </View>
                      <MaterialIcons name="arrow-forward" size={20} color="#9ca3af" style={styles.arrow} />
                      <View style={styles.translatedBox}>
                        <Text style={styles.translatedLabel}>Translated</Text>
                        <Text style={styles.statusText}>
                          {translatedLab.translated_status}
                        </Text>
                      </View>
                    </View>
                  </View>
                )}

                {/* Explanation */}
                {translatedLab.original_explanation && (
                  <View style={styles.section}>
                    <Text style={styles.sectionLabel}>Explanation</Text>
                    <View style={styles.translationPair}>
                      <View style={styles.originalBox}>
                        <Text style={styles.originalLabel}>Original (English)</Text>
                        <Text style={styles.originalText}>
                          {translatedLab.original_explanation}
                        </Text>
                      </View>
                      <MaterialIcons name="arrow-forward" size={20} color="#9ca3af" style={styles.arrow} />
                      <View style={styles.translatedBox}>
                        <Text style={styles.translatedLabel}>Translated ({getLanguageName(targetLanguage)})</Text>
                        <Text style={styles.translatedText}>
                          {translatedLab.translated_explanation || translatedLab.original_explanation}
                        </Text>
                      </View>
                    </View>
                  </View>
                )}

                {/* Offline Badge */}
                {!translatedLab.isFallback && (
                  <View style={styles.offlineBadge}>
                    <MaterialIcons name="wifi-off" size={16} color="#10b981" />
                    <Text style={styles.offlineText}>Offline Translation</Text>
                  </View>
                )}
              </View>
            )}
          </ScrollView>

          {/* Footer */}
          <View style={styles.footer}>
            <Pressable style={styles.closeFooterButton} onPress={onClose}>
              <Text style={styles.closeFooterText}>Close</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modal: {
    width: '90%',
    maxWidth: 500,
    maxHeight: '80%',
    backgroundColor: 'white',
    borderRadius: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 12,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#fef3c7',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 2,
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#64748b',
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  downloadContainer: {
    alignItems: 'center',
    padding: 40,
  },
  downloadText: {
    marginTop: 16,
    fontSize: 16,
    fontWeight: '600',
    color: '#0f172a',
    textAlign: 'center',
  },
  downloadSubtext: {
    marginTop: 8,
    fontSize: 13,
    color: '#64748b',
    textAlign: 'center',
  },
  loadingContainer: {
    alignItems: 'center',
    padding: 40,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#64748b',
  },
  errorContainer: {
    alignItems: 'center',
    padding: 40,
  },
  errorTitle: {
    marginTop: 16,
    fontSize: 18,
    fontWeight: '700',
    color: '#dc2626',
    marginBottom: 8,
  },
  errorText: {
    fontSize: 14,
    color: '#64748b',
    textAlign: 'center',
    marginBottom: 24,
  },
  retryButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    backgroundColor: '#f59e0b',
    borderRadius: 12,
  },
  retryButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  translationContainer: {
    gap: 20,
  },
  section: {
    marginBottom: 20,
  },
  sectionLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6b7280',
    marginBottom: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  translationPair: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  originalBox: {
    flex: 1,
    padding: 16,
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  originalLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#9ca3af',
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  originalText: {
    fontSize: 15,
    color: '#374151',
    lineHeight: 22,
  },
  arrow: {
    marginHorizontal: 4,
  },
  translatedBox: {
    flex: 1,
    padding: 16,
    backgroundColor: '#fef3c7',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#f59e0b',
  },
  translatedLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#92400e',
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  translatedText: {
    fontSize: 15,
    color: '#78350f',
    lineHeight: 22,
    fontWeight: '500',
  },
  valueBox: {
    padding: 16,
    backgroundColor: '#eff6ff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#bfdbfe',
  },
  valueText: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1e40af',
    marginBottom: 4,
  },
  valueSubtext: {
    fontSize: 13,
    color: '#64748b',
  },
  statusBox: {
    padding: 16,
    backgroundColor: '#f0fdf4',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#bbf7d0',
  },
  statusText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#166534',
  },
  offlineBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#f0fdf4',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#bbf7d0',
    marginTop: 8,
  },
  offlineText: {
    marginLeft: 6,
    fontSize: 12,
    fontWeight: '600',
    color: '#166534',
  },
  fallbackNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#fef3c7',
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#fde68a',
  },
  fallbackText: {
    marginLeft: 8,
    fontSize: 13,
    color: '#92400e',
    flex: 1,
  },
  footer: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  closeFooterButton: {
    padding: 16,
    backgroundColor: '#f3f4f6',
    borderRadius: 12,
    alignItems: 'center',
  },
  closeFooterText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
  },
});

export default TranslationModal;

