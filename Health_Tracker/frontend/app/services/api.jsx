// app/services/api.jsx
import { Platform } from 'react-native';
import storage from '../utils/storage';

const isWeb = Platform.OS === 'web';

// Default API URL - fallback if not configured
const DEFAULT_API_BASE_URL = 'http://192.168.10.107:8000/api';
const API_URL_STORAGE_KEY = '@api_base_url';

class ApiService {
  constructor() {
    this.baseURL = DEFAULT_API_BASE_URL;
    this.init();
  }

  // Initialize and load API URL from storage
  async init() {
    try {
      const storedUrl = await storage.getItem(API_URL_STORAGE_KEY);
      if (storedUrl) {
        this.baseURL = storedUrl;
        console.log('📡 API URL loaded from storage:', this.baseURL);
      } else {
        // Store default URL
        await storage.setItem(API_URL_STORAGE_KEY, DEFAULT_API_BASE_URL);
        this.baseURL = DEFAULT_API_BASE_URL;
        console.log('📡 Using default API URL:', this.baseURL);
      }
    } catch (error) {
      console.error('Error loading API URL:', error);
      this.baseURL = DEFAULT_API_BASE_URL;
    }
  }

  // Set API URL dynamically
  async setBaseURL(url) {
    try {
      // Validate URL format
      if (!url || (!url.startsWith('http://') && !url.startsWith('https://'))) {
        throw new Error('Invalid URL format. Must start with http:// or https://');
      }
      
      // Ensure URL ends with /api
      const apiUrl = url.endsWith('/api') ? url : `${url.replace(/\/$/, '')}/api`;
      
      this.baseURL = apiUrl;
      await storage.setItem(API_URL_STORAGE_KEY, apiUrl);
      console.log('📡 API URL updated to:', this.baseURL);
      return true;
    } catch (error) {
      console.error('Error setting API URL:', error);
      throw error;
    }
  }

  // Get current API URL
  getBaseURL() {
    return this.baseURL;
  }

  // Get base URL without /api
  getServerURL() {
    return this.baseURL.replace('/api', '');
  }

  // Reset to default
  async resetToDefault() {
    this.baseURL = DEFAULT_API_BASE_URL;
    await storage.setItem(API_URL_STORAGE_KEY, DEFAULT_API_BASE_URL);
    console.log('📡 API URL reset to default:', this.baseURL);
  }

  // Generic HTTP request method
  async request(endpoint, options = {}) {
    const url = `${this.baseURL}${endpoint}`;
    
    // Get token from storage
    const token = await storage.getToken();
    
    // Check if body is FormData
    const isFormData = options.body instanceof FormData;
    
    const headers = {
      'Accept': 'application/json',
    };
    if (!isFormData) {
      headers['Content-Type'] = 'application/json';
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    if (options.headers) {
      Object.assign(headers, options.headers);
    }
    const config = Object.assign({}, options, { headers });

    try {
      const response = await fetch(url, config);
      
      // Check if response is JSON
      const contentType = response.headers.get('content-type');
      let data;
      
      if (contentType && contentType.includes('application/json')) {
        data = await response.json();
      } else {
        // If not JSON, read as text to see what we got
        const text = await response.text();
        console.error('Non-JSON response:', text.substring(0, 200));
        throw new Error(`Server returned non-JSON response. Status: ${response.status}`);
      }

      if (!response.ok) {
        // If unauthorized, clear storage
        if (response.status === 401) {
          await storage.clearAll();
        }
        // For 422 Laravel validation, extract first error messages for a clearer message
        let message = data.message || `HTTP error! status: ${response.status}`;
        if (response.status === 422) {
          if (__DEV__) console.log('API 422 body:', JSON.stringify(data));
          if (data.errors != null && typeof data.errors === 'object') {
            const parts = [];
            if (Array.isArray(data.errors)) {
              data.errors.forEach((m) => { if (m && typeof m === 'string') parts.push(m); });
            } else {
              for (const field of Object.keys(data.errors)) {
                const msgs = data.errors[field];
                if (Array.isArray(msgs) && msgs.length) {
                  const first = msgs[0];
                  if (first != null && String(first).trim()) parts.push(String(first));
                } else if (typeof msgs === 'string' && msgs.trim()) {
                  parts.push(msgs.trim());
                }
              }
            }
            if (parts.length) message = parts.join(' ');
          }
        }
        const err = new Error(message);
        err.apiErrors = data.errors;
        err.status = response.status;
        throw err;
      }

      return data;
    } catch (error) {
      // Don't log expected errors (role-based, connection duplicates, Ollama/CUDA memory issues)
      const errorMessage = error?.message || error?.toString() || '';
      const isExpectedError = errorMessage.includes('Only patients') || 
                             errorMessage.includes('Only patients can') ||
                             errorMessage.includes('Only doctors') ||
                             errorMessage.includes('Only doctors can') ||
                             errorMessage.includes('Connection request already exists') ||
                             errorMessage.includes('already exists') ||
                             errorMessage.includes('CUDA') ||
                             errorMessage.includes('unable to allocate') ||
                             errorMessage.includes('llama runner') ||
                             errorMessage.includes('Ollama') ||
                             errorMessage.includes('MedGemma') ||
                             errorMessage.includes('memory constraints');
      
      if (!isExpectedError) {
        console.error('API request failed:', error);
      }
      throw error;
    }
  }

  // POST request
  async post(endpoint, data, options = {}) {
    // If data is FormData, use it directly; otherwise stringify
    const body = data instanceof FormData ? data : JSON.stringify(data);
    
    return this.request(endpoint, {
      ...options,
      method: 'POST',
      body: body,
    });
  }

  // GET request
  async get(endpoint, options = {}) {
    let url = endpoint;
    
    // Handle query parameters
    if (options.params) {
      const params = new URLSearchParams();
      Object.keys(options.params).forEach(key => {
        const value = options.params[key];
        // Only add non-null, non-undefined values
        if (value !== null && value !== undefined && value !== '') {
          // Convert boolean false to string "false" explicitly
          if (value === false) {
            params.append(key, 'false');
          } else if (value === true) {
            params.append(key, 'true');
          } else {
            params.append(key, value);
          }
        }
      });
      const queryString = params.toString();
      if (queryString) {
        url += (endpoint.includes('?') ? '&' : '?') + queryString;
      }
    }
    
    return this.request(url, {
      ...options,
      method: 'GET',
    });
  }

  // PUT request
  async put(endpoint, data, options = {}) {
    return this.request(endpoint, {
      ...options,
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  // DELETE request
  async delete(endpoint, options = {}) {
    // Support optional JSON body via options.data (used by some endpoints)
    const body = options.data !== undefined ? JSON.stringify(options.data) : undefined;
    const deleteOptions = Object.assign({}, options, { method: 'DELETE' });
    if (body !== undefined) {
      deleteOptions.body = body;
    }
    return this.request(endpoint, deleteOptions);
  }

  /**
   * Upload file. On web, blob/data URIs are converted to File for fetch FormData.
   * @param {string} endpoint - API path (e.g. /lab-reports/upload)
   * @param {string} fileUri - Local URI, blob:..., or data:...
   * @param {string} [fileType] - MIME type (e.g. image/jpeg, application/pdf)
   * @param {function} [onProgress] - Optional progress callback (not used with fetch)
   * @param {string} [fileName] - Filename for web File (recommended when using blob/data URI)
   */
  async uploadFile(endpoint, fileUri, fileType = 'file', onProgress = null, fileName = null) {
    const url = `${this.baseURL}${endpoint}`;
    const token = await storage.getToken();
    const formData = new FormData();

    if (isWeb && (typeof fileUri === 'string' && (fileUri.startsWith('blob:') || fileUri.startsWith('data:')))) {
      try {
        const res = await fetch(fileUri);
        const blob = await res.blob();
        const name = fileName || (fileType && fileType.includes('pdf') ? 'report.pdf' : 'report.jpg');
        const file = new File([blob], name, { type: fileType || blob.type || 'application/octet-stream' });
        formData.append('file', file);
      } catch (e) {
        console.error('Web file fetch failed:', e);
        throw new Error('Failed to prepare file for upload');
      }
    } else {
      const name = fileName || (typeof fileUri === 'string' ? fileUri.split('/').pop() : null) || 'file';
      formData.append('file', { uri: fileUri, type: fileType, name });
    }

    const uploadHeaders = { 'Accept': 'application/json' };
    if (token) uploadHeaders['Authorization'] = `Bearer ${token}`;

    try {
      const response = await fetch(url, { method: 'POST', headers: uploadHeaders, body: formData });
      const data = await response.json();

      if (!response.ok) {
        if (response.status === 401) await storage.clearAll();
        let message = data.message || `HTTP error! status: ${response.status}`;
        if (response.status === 422 && data.errors != null && typeof data.errors === 'object') {
          const parts = [];
          if (Array.isArray(data.errors)) {
            data.errors.forEach((m) => { if (m && typeof m === 'string') parts.push(m); });
          } else {
            for (const field of Object.keys(data.errors)) {
              const msgs = data.errors[field];
              if (Array.isArray(msgs) && msgs.length && msgs[0] != null) parts.push(String(msgs[0]));
              else if (typeof msgs === 'string' && msgs.trim()) parts.push(msgs.trim());
            }
          }
          if (parts.length) message = parts.join(' ');
        }
        throw new Error(message);
      }
      return data;
    } catch (error) {
      console.error('File upload failed:', error);
      throw error;
    }
  }
}

export default new ApiService();