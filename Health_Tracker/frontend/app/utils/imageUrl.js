import apiService from '../services/api';

/**
 * Fix image URLs that use localhost or relative paths
 * @param {string} imageUrl - The image URL to fix
 * @returns {string} - Fixed image URL with correct server address
 */
export function fixImageUrl(imageUrl) {
  if (!imageUrl) return null;
  const trimmed = String(imageUrl).trim();
  if (!trimmed) return null;
  
  // Fix localhost URLs - replace with actual server URL
  if (trimmed.includes('localhost') || trimmed.includes('127.0.0.1')) {
    const serverURL = apiService.getServerURL();
    const fixedUrl = trimmed.replace(/https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/, serverURL);
    console.log('🔧 Fixed localhost image URL:', trimmed, '→', fixedUrl);
    return fixedUrl;
  }

  // Handle URLs like "2.168.10.107:8000/storage/..." (missing scheme)
  if (/^\d{1,3}(\.\d{1,3}){3}:\d+\//.test(trimmed)) {
    return `http://${trimmed}`;
  }
  
  // Ensure absolute URL if relative
  if (!trimmed.startsWith('http')) {
    const serverURL = apiService.getServerURL();
    const fixedUrl = `${serverURL}${trimmed.startsWith('/') ? '' : '/'}${trimmed}`;
    console.log('🔧 Converted relative image URL to absolute:', trimmed, '→', fixedUrl);
    return fixedUrl;
  }
  
  return trimmed;
}
