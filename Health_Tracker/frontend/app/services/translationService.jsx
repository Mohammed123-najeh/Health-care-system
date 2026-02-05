/**
 * Offline Translation Service using Google ML Kit
 * 
 * IMPORTANT: This requires Expo Dev Client (custom development build)
 * or Expo Bare workflow. It does NOT work in Expo Go.
 * 
 * Installation:
 * 1. Install: npm install react-native-mlkit-translate
 * 2. Create custom dev client: npx expo install expo-dev-client
 * 3. Rebuild: npx expo prebuild (if using bare workflow)
 * 4. Build: npx expo run:android or npx expo run:ios
 * 
 * Note: This package currently supports Android only. iOS support may require
 * additional native module development or using a different package.
 */

import { Platform } from 'react-native';

// Lazy load ML Kit - only load when actually needed
// This prevents errors when package is not installed
let Translator = null;
let ModelManager = null;
let mlKitChecked = false;
let mlKitAvailable = false;

// Try to load ML Kit - only available in custom dev client, not Expo Go
// Note: Metro will try to resolve this at build time, so the package must be installed
// or Metro config must handle it gracefully
const loadMLKit = () => {
  if (mlKitChecked) {
    return mlKitAvailable;
  }
  
  mlKitChecked = true;
  
  // Skip on web
  if (Platform.OS === 'web') {
    mlKitAvailable = false;
    return false;
  }
  
  // ML Kit Translate is disabled - package removed to prevent Metro bundler errors
  // Metro bundler tries to resolve require() calls at build time, which causes
  // syntax errors when the package has issues or is incompatible
  // If you need ML Kit, install it properly and use a custom dev client build
  mlKitAvailable = false;
  return false;
};

class TranslationService {
  constructor() {
    this.translators = new Map(); // Cache translators by language pair
    this.modelDownloaded = new Map(); // Track downloaded models
    // Don't load ML Kit in constructor - load lazily when needed
  }

  /**
   * Check if ML Kit is available
   * Loads ML Kit on first check (lazy loading)
   */
  isAvailable() {
    if (!mlKitChecked) {
      loadMLKit();
    }
    return mlKitAvailable && Translator && ModelManager;
  }

  /**
   * Get language code for ML Kit
   */
  getLanguageCode(language) {
    const languageMap = {
      'english': 'en',
      'arabic': 'ar',
      'spanish': 'es',
      'french': 'fr',
      'german': 'de',
      'chinese': 'zh',
      'hindi': 'hi',
      'portuguese': 'pt',
      'russian': 'ru',
      'japanese': 'ja',
    };
    return languageMap[language.toLowerCase()] || language.toLowerCase().substring(0, 2);
  }

  /**
   * Download translation model if not already downloaded
   */
  async downloadModel(sourceLanguage, targetLanguage) {
    // Lazy load ML Kit if not already loaded
    if (!this.isAvailable()) {
      throw new Error('ML Kit is not available. Please install react-native-mlkit-translate and use a custom dev client.');
    }

    // Double-check ModelManager is available
    if (!ModelManager || typeof ModelManager.downloadModel !== 'function') {
      console.warn('ModelManager not available');
      mlKitAvailable = false;
      throw new Error('ML Kit ModelManager is not available');
    }

    const sourceCode = this.getLanguageCode(sourceLanguage);
    const targetCode = this.getLanguageCode(targetLanguage);
    const modelKey = `${sourceCode}_${targetCode}`;

    // Check if model is already downloaded
    if (this.modelDownloaded.has(modelKey)) {
      return true;
    }

    try {
      // react-native-mlkit-translate uses function-based API
      // Download model if not already downloaded
      console.log(`Downloading translation model: ${sourceCode} → ${targetCode}`);
      await ModelManager.downloadModel(sourceCode, false); // false = allow mobile data
      await ModelManager.downloadModel(targetCode, false);
      
      console.log(`Models downloaded successfully: ${sourceCode} → ${targetCode}`);
      
      // Cache the language pair
      this.modelDownloaded.set(modelKey, true);
      
      return true;
    } catch (error) {
      console.error('Error downloading translation model:', error);
      // If it's a C++ exception or native module error, mark as unavailable
      if (error.message && (error.message.includes('exception') || error.message.includes('native') || error.message.includes('no-std'))) {
        console.warn('Native module error detected, disabling ML Kit');
        mlKitAvailable = false;
        Translator = null;
        ModelManager = null;
      }
      throw new Error(`Failed to download translation model: ${error.message}`);
    }
  }

  /**
   * Translate text offline
   */
  async translate(text, sourceLanguage = 'english', targetLanguage = 'arabic') {
    if (!text || !text.trim()) {
      return text;
    }

    // Lazy load ML Kit if not already loaded
    if (!this.isAvailable()) {
      console.warn('ML Kit not available, using fallback');
      return this.fallbackTranslate(text, sourceLanguage, targetLanguage);
    }

    try {
      const sourceCode = this.getLanguageCode(sourceLanguage);
      const targetCode = this.getLanguageCode(targetLanguage);
      const modelKey = `${sourceCode}_${targetCode}`;

      // Ensure model is downloaded
      await this.downloadModel(sourceLanguage, targetLanguage);

      // Check if Translator is still available (might have been cleared due to error)
      if (!Translator || typeof Translator.translate !== 'function') {
        console.warn('Translator not available after model download, using fallback');
        return this.fallbackTranslate(text, sourceLanguage, targetLanguage);
      }

      // Use the function-based API
      // react-native-mlkit-translate.translate(text, sourceLang, targetLang, wifiRequired)
      const translatedText = await Translator.translate(text, sourceCode, targetCode, false);
      return translatedText;
    } catch (error) {
      console.error('Translation error:', error);
      // If it's a C++ exception or native module error, mark as unavailable
      if (error.message && (error.message.includes('exception') || error.message.includes('native'))) {
        console.warn('Native module error detected, disabling ML Kit');
        mlKitAvailable = false;
        Translator = null;
        ModelManager = null;
      }
      // Fallback to simple translation or return original
      return this.fallbackTranslate(text, sourceLanguage, targetLanguage);
    }
  }

  /**
   * Fallback translation (when ML Kit is not available)
   * Returns the original text with a helpful message
   */
  fallbackTranslate(text, sourceLanguage, targetLanguage) {
    // Return original text - the UI will show a message that ML Kit is not available
    return text;
  }

  /**
   * Translate lab value information
   */
  async translateLabValue(lab, targetLanguage = 'arabic') {
    if (!lab) return null;

    const translations = {};

    try {
      // Translate name
      if (lab.simple_name || lab.name) {
        translations.name = await this.translate(
          lab.simple_name || lab.name,
          'english',
          targetLanguage
        );
      }

      // Translate explanation
      if (lab.simple_explanation) {
        translations.explanation = await this.translate(
          lab.simple_explanation,
          'english',
          targetLanguage
        );
      }

      // Translate status
      if (lab.flag) {
        const statusMap = {
          'normal': 'طبيعي',
          'high': 'مرتفع',
          'low': 'منخفض',
          'critical': 'حرج',
          'unknown': 'غير معروف',
        };
        translations.status = statusMap[lab.flag] || lab.flag;
      }

      return {
        ...lab,
        translated_name: translations.name,
        translated_explanation: translations.explanation,
        translated_status: translations.status,
        original_name: lab.simple_name || lab.name,
        original_explanation: lab.simple_explanation,
      };
    } catch (error) {
      console.error('Error translating lab value:', error);
      return lab; // Return original if translation fails
    }
  }

  /**
   * Check if a model is downloaded
   */
  async isModelDownloaded(sourceLanguage, targetLanguage) {
    if (!this.isAvailable()) return false;

    const sourceCode = this.getLanguageCode(sourceLanguage);
    const targetCode = this.getLanguageCode(targetLanguage);
    const modelKey = `${sourceCode}_${targetCode}`;

    if (this.modelDownloaded.has(modelKey)) {
      return true;
    }

    try {
      // react-native-mlkit-translate doesn't have isModelDownloaded
      // We track it ourselves via modelDownloaded map
      return this.modelDownloaded.has(modelKey);
    } catch (error) {
      return false;
    }
  }

  /**
   * Delete downloaded model (to free up space)
   */
  async deleteModel(sourceLanguage, targetLanguage) {
    if (!this.isAvailable()) return false;

    try {
      const sourceCode = this.getLanguageCode(sourceLanguage);
      const targetCode = this.getLanguageCode(targetLanguage);
      const modelKey = `${sourceCode}_${targetCode}`;

      // Delete both source and target models
      await ModelManager.deleteDownloadedModel(sourceCode);
      await ModelManager.deleteDownloadedModel(targetCode);
      
      this.modelDownloaded.delete(modelKey);
      
      return true;
    } catch (error) {
      console.error('Error deleting model:', error);
      return false;
    }
  }
}

export default new TranslationService();

