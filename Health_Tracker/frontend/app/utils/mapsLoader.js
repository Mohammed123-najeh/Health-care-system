// Native maps loader - only used on native platforms
// On web, Metro automatically uses mapsLoader.web.js instead
// IMPORTANT: In Expo Go, react-native-maps native modules are not available

import Constants from 'expo-constants';

// Check if we're in Expo Go BEFORE any maps-related code
const isExpoGo = Constants.executionEnvironment === 'storeClient';

// Cache for the maps module to avoid multiple require attempts
let mapsModuleCache = null;
let mapsLoadAttempted = false;

// Export a function that loads maps dynamically
export function loadMaps() {
  // Return cached result if we've already tried
  if (mapsLoadAttempted) {
    return mapsModuleCache;
  }
  
  mapsLoadAttempted = true;
  
  // Check if we're on web - if so, return null immediately
  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    mapsModuleCache = null;
    return null;
  }
  
  // NEVER load react-native-maps in Expo Go
  if (isExpoGo) {
    console.warn('react-native-maps is not available in Expo Go. Use a development build for native maps.');
    mapsModuleCache = null;
    return null;
  }

  // Only try to load in development build or standalone app
  try {
    // Dynamic require - only executed if we're NOT in Expo Go
    const mapsModule = require('react-native-maps');
    
    // Verify the module has the expected exports
    if (!mapsModule) {
      mapsModuleCache = null;
      return null;
    }
    
    const result = {
      MapView: mapsModule.default || mapsModule,
      Marker: mapsModule.Marker,
      PROVIDER_GOOGLE: mapsModule.PROVIDER_GOOGLE,
    };
    
    mapsModuleCache = result;
    return result;
  } catch (e) {
    // Module not available or not properly linked
    console.warn('react-native-maps not available:', e.message || 'Module not found');
    mapsModuleCache = null;
    return null;
  }
}

// Export null by default - maps will be loaded via loadMaps() function when needed
export default null;
export const Marker = null;
export const PROVIDER_GOOGLE = null;
