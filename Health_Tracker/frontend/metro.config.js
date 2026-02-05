// Learn more https://docs.expo.io/guides/customizing-metro
const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

// Enable platform-specific extensions (.web.js, .native.js, etc.)
config.resolver.sourceExts = [...(config.resolver.sourceExts || []), 'web.js', 'native.js'];

// Apply NativeWind
const nativeWindConfig = withNativeWind(config, { input: './global.css' });

module.exports = nativeWindConfig;
