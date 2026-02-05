# Offline Translation Setup Guide

## Overview

This app uses **Google ML Kit On-Device Translation** for offline translation functionality. This allows users to translate lab values without an internet connection after the initial model download.

## ⚠️ Important Requirements

**This feature does NOT work in Expo Go.** You must use:
- **Expo Dev Client** (custom development build), OR
- **Expo Bare Workflow**

### ⚠️ Metro Bundler Error Fix

If you see: `Unable to resolve "@react-native-ml-kit/translate"`

**Solution 1 (Recommended):** Install the package (even if not using it yet):
```bash
npm install @react-native-ml-kit/translate
```

**Solution 2:** The app will still work, but translation will show an error message until the package is installed.

**Solution 3:** If you don't want to install it, you can temporarily rename `translationService.jsx` and use `translationService.stub.js` instead (see stub file in services folder).

## Installation Steps

### Step 1: Install Dependencies

**IMPORTANT:** The app will work without ML Kit installed, but translation will show an error message. To enable translation:

```bash
cd Health_Tracker/frontend
npm install react-native-mlkit-translate
npx expo install expo-dev-client
```

**Note:** The package name is `react-native-mlkit-translate` (not `@react-native-ml-kit/translate`).

**Note:** If you get a Metro bundler error about the package not being found, that's expected if the package isn't installed. The app will still run, but translation won't work until you install the package and rebuild.

### Step 2: Create Custom Dev Client

If you're using Expo managed workflow:

```bash
# Create development build
npx expo prebuild

# For Android
npx expo run:android

# For iOS
npx expo run:ios
```

### Step 3: Rebuild Your App

Since ML Kit requires native code, you need to rebuild:

```bash
# Android
npx expo run:android

# iOS
npx expo run:ios
```

## Architecture

### Components

1. **TranslationService** (`app/services/translationService.jsx`)
   - Handles model downloading
   - Manages translation cache
   - Provides offline translation API

2. **TranslationModal** (`app/components/TranslationModal.jsx`)
   - UI for displaying translations
   - Shows download progress
   - Handles errors gracefully

3. **LabValueActionSheet** (existing)
   - Triggers translation from long-press menu

### How It Works

1. **First Use:**
   - User long-presses lab value → Selects "Translate"
   - App checks if translation model is downloaded
   - If not, downloads model (one-time, ~5-10MB per language pair)
   - Model is cached for offline use

2. **Subsequent Uses:**
   - Translation works instantly offline
   - No internet connection required
   - Models persist until app is uninstalled

## Supported Languages

Currently configured for:
- **English → Arabic** (primary)
- **English → Spanish**
- **English → French**

To add more languages, update `translationService.jsx`:

```javascript
const languageMap = {
  'english': 'en',
  'arabic': 'ar',
  'spanish': 'es',
  'french': 'fr',
  // Add more languages here
};
```

## Model Sizes

Approximate model sizes (downloaded once):
- English ↔ Arabic: ~8MB
- English ↔ Spanish: ~7MB
- English ↔ French: ~7MB

Models are downloaded on-demand and cached locally.

## Error Handling

The service handles:
- ✅ ML Kit not available (shows helpful message)
- ✅ Model download failures (retry option)
- ✅ Translation errors (fallback to original text)
- ✅ Network issues during download (allows retry)

## Testing

### Test Offline Translation

1. **First, test with internet:**
   - Long-press a lab value
   - Select "Translate" → Choose language
   - Model downloads (one-time)
   - Translation appears

2. **Then test offline:**
   - Turn off WiFi/Mobile data
   - Long-press lab value → Translate
   - Should work instantly (no download needed)

## Troubleshooting

### "ML Kit is not available"

**Solution:** You're using Expo Go. Switch to custom dev client:
```bash
npx expo install expo-dev-client
npx expo prebuild
npx expo run:android  # or run:ios
```

### Model download fails

**Possible causes:**
- Insufficient storage space
- Network issues
- Unsupported language pair

**Solution:**
- Check available storage
- Retry download
- Check internet connection (for initial download only)

### Translation is slow

**First translation:** May take 1-2 seconds (model initialization)
**Subsequent translations:** Should be instant (<100ms)

## Performance Considerations

- **Model Download:** One-time, ~5-10MB per language pair
- **Translation Speed:** <100ms after model is loaded
- **Memory Usage:** ~50-100MB per loaded model
- **Storage:** Models cached in app's private storage

## Limitations

1. **Expo Go:** Not supported (requires native code)
2. **Web:** Not supported (ML Kit is mobile-only)
3. **Model Size:** Each language pair requires ~5-10MB storage
4. **First Download:** Requires internet connection

## Future Enhancements

Possible improvements:
- [ ] Batch translation (translate multiple values at once)
- [ ] Translation history
- [ ] More language pairs
- [ ] Model management (delete unused models)
- [ ] Translation quality feedback

## Code Structure

```
app/
├── services/
│   └── translationService.jsx    # Core translation logic
├── components/
│   ├── TranslationModal.jsx      # Translation UI
│   └── LabValueActionSheet.jsx   # Action menu
└── (tabs)/
    └── report-detail.jsx          # Integration point
```

## API Reference

### TranslationService

```javascript
// Check if ML Kit is available
translationService.isAvailable()

// Translate text
await translationService.translate(text, 'english', 'arabic')

// Translate lab value
await translationService.translateLabValue(lab, 'arabic')

// Check if model is downloaded
await translationService.isModelDownloaded('english', 'arabic')

// Download model
await translationService.downloadModel('english', 'arabic')
```

## Support

For issues or questions:
1. Check this documentation
2. Review error messages in console
3. Verify you're using custom dev client (not Expo Go)
4. Check model download status

---

**Note:** This is an offline-first solution. After initial model download, all translations work without internet connection.

