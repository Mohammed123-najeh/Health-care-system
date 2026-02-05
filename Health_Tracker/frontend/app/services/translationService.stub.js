/**
 * Stub file for ML Kit Translation
 * 
 * This file is used when @react-native-ml-kit/translate is not installed.
 * Rename this to translationService.js (backup the original first) if you
 * want to disable ML Kit without errors.
 * 
 * Or install the package: npm install @react-native-ml-kit/translate
 */

import { Platform } from 'react-native';

class TranslationService {
  constructor() {
    this.translators = new Map();
    this.modelDownloaded = new Map();
  }

  isAvailable() {
    return false;
  }

  getLanguageCode(language) {
    const languageMap = {
      'english': 'en',
      'arabic': 'ar',
      'spanish': 'es',
      'french': 'fr',
    };
    return languageMap[language.toLowerCase()] || language.toLowerCase().substring(0, 2);
  }

  async downloadModel(sourceLanguage, targetLanguage) {
    throw new Error('ML Kit is not installed. Install @react-native-ml-kit/translate and use custom dev client.');
  }

  async translate(text, sourceLanguage = 'english', targetLanguage = 'arabic') {
    return text; // Return original text
  }

  async translateLabValue(lab, targetLanguage = 'arabic') {
    return lab; // Return original lab value
  }

  async isModelDownloaded(sourceLanguage, targetLanguage) {
    return false;
  }

  async deleteModel(sourceLanguage, targetLanguage) {
    return false;
  }
}

export default new TranslationService();

