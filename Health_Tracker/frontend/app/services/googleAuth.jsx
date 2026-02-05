import { Platform } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import * as AuthSession from 'expo-auth-session';
import Constants, { ExecutionEnvironment } from 'expo-constants';

// Google OAuth: set in app.config.js extra or .env (EXPO_PUBLIC_GOOGLE_CLIENT_ID / EXPO_PUBLIC_GOOGLE_CLIENT_SECRET). Never commit real secrets.
const GOOGLE_CLIENT_ID = typeof process !== 'undefined' && process.env?.EXPO_PUBLIC_GOOGLE_CLIENT_ID || '';
const GOOGLE_CLIENT_SECRET = typeof process !== 'undefined' && process.env?.EXPO_PUBLIC_GOOGLE_CLIENT_SECRET || '';
const GOOGLE_CLIENT_ID_MOBILE = typeof process !== 'undefined' && process.env?.EXPO_PUBLIC_GOOGLE_CLIENT_ID || GOOGLE_CLIENT_ID;

class GoogleAuthService {
  constructor() {
    this.scopes = ['openid', 'profile', 'email'];
  }

  /**
   * Get the redirect URI for the current platform. This must match exactly what is
   * configured in Google Cloud Console > APIs & Services > Credentials > OAuth 2.0 Client IDs
   * > Your Web client > Authorized redirect URIs.
   *
   * - Web: http://localhost:8081 (or your production callback URL)
   * - Expo Go (phone): https://auth.expo.io/@YOUR_EXPO_USERNAME/my-health — you must add
   *   this exact URL in Google Console (run the app once and check the log for the actual value).
   * - Standalone/Dev build: myhealth://auth
   */
  getRedirectUri() {
    if (Platform.OS === 'web') {
      return 'http://localhost:8081';
    }
    // Standalone or Bare (dev build / production): use custom scheme
    if (
      Constants.executionEnvironment === ExecutionEnvironment.Standalone ||
      Constants.executionEnvironment === ExecutionEnvironment.Bare
    ) {
      return 'myhealth://auth';
    }
    // Expo Go: use Expo's auth proxy (https) — Google does not accept exp://
    try {
      const proxyUri = typeof AuthSession.getRedirectUrl === 'function' ? AuthSession.getRedirectUrl() : null;
      if (proxyUri && proxyUri.startsWith('https://auth.expo.io')) {
        if (__DEV__) {
          console.log('📋 Add this redirect URI to Google Cloud Console (Expo Go):', proxyUri);
        }
        return proxyUri;
      }
    } catch (e) {
      const fullName = Constants.expoConfig?.originalFullName ?? Constants.eas?.projectId;
      if (fullName && typeof fullName === 'string') {
        const manual = `https://auth.expo.io/${fullName.replace(/^\//, '')}`;
        if (__DEV__) console.log('📋 Using auth proxy URL (add to Google Console):', manual);
        return manual;
      }
      console.warn('Expo auth proxy URL not available. For Expo Go, run "expo login" and ensure the project has an owner. Error:', e?.message);
    }
    return 'myhealth://auth';
  }

  /**
   * Generate random string for state parameter
   */
  generateRandomString(length = 32) {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    for (let i = 0; i < length; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  }

  /**
   * Build Google OAuth URL
   */
  buildAuthUrl() {
    const state = this.generateRandomString();
    const nonce = this.generateRandomString();
    const redirectUri = this.getRedirectUri();

    // Use appropriate client ID based on platform
    const clientId = Platform.OS === 'web' ? GOOGLE_CLIENT_ID : GOOGLE_CLIENT_ID_MOBILE;

    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: this.scopes.join(' '),
      state: state,
      nonce: nonce,
      access_type: 'offline',
      prompt: 'consent',
    });

    return {
      url: `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`,
      state: state,
      nonce: nonce,
      clientId: clientId,
    };
  }

  /**
   * Exchange authorization code for access token
   */
  async exchangeCodeForToken(code) {
    try {
      console.log('🔄 Exchanging code for token...');
      const redirectUri = this.getRedirectUri();

      // Use appropriate client ID based on platform
      const clientId = Platform.OS === 'web' ? GOOGLE_CLIENT_ID : GOOGLE_CLIENT_ID_MOBILE;

      console.log('📋 Request parameters:', {
        client_id: clientId,
        code: code.substring(0, 10) + '...', // Log only first 10 chars for security
        grant_type: 'authorization_code',
        redirect_uri: redirectUri,
      });

       const requestBody = new URLSearchParams({
         client_id: clientId,
         code: code,
         grant_type: 'authorization_code',
         redirect_uri: redirectUri,
       });

       // Only add client_secret for web (mobile uses PKCE)
       if (Platform.OS === 'web') {
         requestBody.append('client_secret', GOOGLE_CLIENT_SECRET);
       }

      console.log('📤 Sending request to:', 'https://oauth2.googleapis.com/token');
      console.log('📤 Request body length:', requestBody.toString().length);

      const response = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: requestBody,
      });

      console.log('📥 Response status:', response.status);
      console.log('📥 Response headers:', Object.fromEntries(response.headers.entries()));

      if (!response.ok) {
        const errorText = await response.text();
        console.error('❌ Token exchange failed:', {
          status: response.status,
          statusText: response.statusText,
          body: errorText,
        });
        throw new Error(`Failed to exchange code for token: ${response.status} ${response.statusText} - ${errorText}`);
      }

      const tokenData = await response.json();
      console.log('✅ Token exchange successful');
      return tokenData;
    } catch (error) {
      console.error('❌ Error exchanging code for token:', error);
      throw error;
    }
  }

  /**
   * Get user info from Google using access token
   */
  async getUserInfo(accessToken) {
    try {
      const response = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to get user info');
      }

      const userInfo = await response.json();
      return userInfo;
    } catch (error) {
      console.error('Error getting user info:', error);
      throw error;
    }
  }

  /**
   * Complete Google OAuth flow
   */
  async signInWithGoogle() {
    try {
      console.log('🔐 Starting Google OAuth flow...');

      // Step 1: Build auth URL
      const { url, state, nonce } = this.buildAuthUrl();
      console.log('📱 Auth URL built:', url);

      // Step 2: Store state and nonce for validation
      if (Platform.OS === 'web') {
        sessionStorage.setItem('oauth_state', state);
        sessionStorage.setItem('oauth_nonce', nonce);
        
        // Step 3: Open OAuth URL in current window
        window.location.href = url;
        return {
          success: false,
          error: 'Redirecting to Google...',
        };
       } else {
         // For mobile, use WebBrowser with proper redirect handling
         const redirectUri = this.getRedirectUri();
         console.log('📱 Starting mobile OAuth flow...');
         console.log('📱 Using redirect URI:', redirectUri);

         const result = await WebBrowser.openAuthSessionAsync(
           url,
           redirectUri,
           {
             showInRecents: false,
             preferEphemeralSession: true,
           }
         );

         console.log('📱 OAuth result:', result);

         if (result.type === 'success' && result.url) {
           // Parse the result URL
           const callbackUrl = result.url;
           console.log('📱 OAuth success URL:', callbackUrl);
           
           // Extract query parameters from the callback URL
           const urlParts = callbackUrl.split('?');
           if (urlParts.length > 1) {
             const urlParams = new URLSearchParams(urlParts[1]);
             const code = urlParams.get('code');
             const error = urlParams.get('error');

             if (error) {
               throw new Error(`OAuth error: ${error}`);
             }

             if (!code) {
               throw new Error('No authorization code received');
             }

             console.log('✅ Authorization code received:', code);

             // Exchange code for tokens
             const tokenData = await this.exchangeCodeForToken(code);
             console.log('✅ Tokens received:', tokenData);

             // Get user info
             const userInfo = await this.getUserInfo(tokenData.access_token);
             console.log('✅ User info received:', userInfo);

             return {
               success: true,
               user: {
                 googleId: userInfo.id,
                 email: userInfo.email,
                 firstName: userInfo.given_name,
                 lastName: userInfo.family_name,
                 profilePicture: userInfo.picture,
               },
               tokens: {
                 accessToken: tokenData.access_token,
                 refreshToken: tokenData.refresh_token,
                 idToken: tokenData.id_token,
               },
             };
           } else {
             throw new Error('Invalid OAuth callback URL format');
           }
         } else if (result.type === 'cancel') {
           return {
             success: false,
             error: 'OAuth was cancelled by user',
           };
         } else {
           console.log('📱 OAuth result type:', result.type);
           console.log('📱 OAuth result URL:', result.url);
           console.log('📱 Full OAuth result:', JSON.stringify(result, null, 2));
           
           return {
             success: false,
             error: 'MOBILE_MANUAL_CODE_NEEDED',
             message: 'Please copy the authorization code from the browser and enter it manually.',
           };
         }
       }
    } catch (error) {
      console.error('❌ Google OAuth error:', error);
      return {
        success: false,
        error: error.message || 'Authentication failed',
      };
    }
  }


  /**
   * Sign out from Google (revoke tokens)
   */
  async signOutFromGoogle(accessToken) {
    try {
      if (accessToken) {
        await fetch('https://oauth2.googleapis.com/revoke', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: new URLSearchParams({
            token: accessToken,
          }),
        });
      }
      console.log('✅ Google sign out successful');
      return true;
    } catch (error) {
      console.error('❌ Google sign out error:', error);
      return false;
    }
  }

  /**
   * Handle OAuth callback (for web)
   */
  async handleCallback(urlParams) {
    try {
      console.log('🔄 Handling OAuth callback...');
      
      const code = urlParams.get('code');
      const state = urlParams.get('state');
      const error = urlParams.get('error');

      if (error) {
        throw new Error(`OAuth error: ${error}`);
      }

      if (!code) {
        throw new Error('No authorization code received');
      }

      // Verify state parameter (basic security check)
      const savedState = sessionStorage.getItem('oauth_state');
      if (state && savedState && state !== savedState) {
        throw new Error('Invalid state parameter');
      }

      console.log('✅ Authorization code received:', code);

      // Exchange code for tokens
      const tokenData = await this.exchangeCodeForToken(code);
      console.log('✅ Tokens received:', tokenData);

      // Get user info
      const userInfo = await this.getUserInfo(tokenData.access_token);
      console.log('✅ User info received:', userInfo);

      return {
        success: true,
        user: {
          googleId: userInfo.id,
          email: userInfo.email,
          firstName: userInfo.given_name,
          lastName: userInfo.family_name,
          profilePicture: userInfo.picture,
        },
        tokens: {
          accessToken: tokenData.access_token,
          refreshToken: tokenData.refresh_token,
          idToken: tokenData.id_token,
        },
      };
    } catch (error) {
      console.error('❌ OAuth callback error:', error);
      return {
        success: false,
        error: error.message || 'OAuth callback failed',
      };
    }
  }

  /**
   * Check if we're on the OAuth callback page
   */
  isOAuthCallback() {
    if (typeof window === 'undefined') return false;
    
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.has('code') || urlParams.has('error');
  }
}

export default new GoogleAuthService();
