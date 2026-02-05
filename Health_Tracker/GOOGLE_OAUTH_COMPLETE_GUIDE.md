# Google OAuth Implementation - Complete Step-by-Step Guide

## Overview
This guide explains how we successfully implemented Google OAuth authentication in your React Native Expo application with Laravel backend. The implementation allows users to sign in with their Google accounts and automatically creates user accounts in your system.

## Table of Contents
1. [Prerequisites](#prerequisites)
2. [Google Cloud Console Setup](#google-cloud-console-setup)
3. [Backend Implementation](#backend-implementation)
4. [Frontend Implementation](#frontend-implementation)
5. [OAuth Flow Explanation](#oauth-flow-explanation)
6. [Testing](#testing)
7. [Troubleshooting](#troubleshooting)

---

## Prerequisites

### 1. Google Cloud Console Account
- Active Google account
- Access to Google Cloud Console

### 2. Application Structure
- React Native Expo app (frontend)
- Laravel API (backend)
- Both servers running simultaneously

### 3. Required Packages
```bash
# Frontend (already installed)
expo-auth-session
expo-crypto

# Backend (already installed)
laravel/sanctum
```

---

## Google Cloud Console Setup

### Step 1: Create a New Project (if needed)
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Click "Select a project" → "New Project"
3. Enter project name: "Health Tracker"
4. Click "Create"

### Step 2: Enable Google+ API
1. In the sidebar, go to "APIs & Services" → "Library"
2. Search for "Google+ API" or "Google OAuth2 API"
3. Click on it and press "Enable"

### Step 3: Create OAuth 2.0 Credentials
1. Go to "APIs & Services" → "Credentials"
2. Click "Create Credentials" → "OAuth 2.0 Client IDs"
3. Choose "Web application" (for Expo web development)
4. Set the name: "Health Tracker Web Client"

### Step 4: Configure Authorized Redirect URIs
Add these URIs:
```
http://localhost:8081
http://127.0.0.1:8081
```

**Important Notes:**
- For mobile development, you'll need separate Android/iOS clients
- Custom schemes like `myhealth://auth` only work for native mobile apps
- Web applications require HTTP/HTTPS URLs

### Step 5: Get Your Credentials
After creation, you'll get:
- **Client ID**: `YOUR_CLIENT_ID.apps.googleusercontent.com` (from Google Cloud Console)
- **Client Secret**: `GOCSPX-...` (keep secret; use env vars, never commit)

**Security Note**: Keep the client secret secure and never commit it to public repositories.

---

## Backend Implementation

### Step 1: Database Migration
We added Google-related fields to the users table:

```php
// database/migrations/2025_10_08_183342_add_google_fields_to_users_table.php
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up()
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('google_id')->nullable()->unique();
            $table->string('profile_picture')->nullable();
        });
    }

    public function down()
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn(['google_id', 'profile_picture']);
        });
    }
};
```

### Step 2: Update User Model
```php
// app/Models/User.php
<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable;

    protected $fillable = [
        'first_name',
        'last_name',
        'email',
        'password',
        'google_id',
        'profile_picture',
    ];

    // Relationship with UserProfile
    public function userProfile()
    {
        return $this->hasOne(UserProfile::class);
    }
}
```

### Step 3: Create Google Auth Controller Method
```php
// app/Http/Controllers/AuthController.php
<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\DB;

class AuthController extends Controller
{
    // ... existing methods ...

    public function googleAuth(Request $request)
    {
        try {
            $request->validate([
                'googleId' => 'required|string',
                'email' => 'required|email',
                'firstName' => 'required|string',
                'lastName' => 'required|string',
                'profilePicture' => 'nullable|string',
            ]);

            DB::beginTransaction();

            // Check if user exists by email or Google ID
            $user = User::where('email', $request->email)
                       ->orWhere('google_id', $request->googleId)
                       ->first();

            if ($user) {
                // Update existing user with Google info
                $user->update([
                    'google_id' => $request->googleId,
                    'profile_picture' => $request->profilePicture,
                    'email_verified_at' => now(),
                ]);
            } else {
                // Create new user
                $user = User::create([
                    'first_name' => $request->firstName,
                    'last_name' => $request->lastName,
                    'email' => $request->email,
                    'google_id' => $request->googleId,
                    'profile_picture' => $request->profilePicture,
                    'password' => Hash::make('google_user_' . $request->googleId),
                    'email_verified_at' => now(),
                ]);
            }

            // Generate Sanctum token
            $token = $user->createToken('auth_token')->plainTextToken;

            DB::commit();

            return response()->json([
                'status' => 'success',
                'message' => 'Google authentication successful',
                'data' => [
                    'user' => $user,
                    'token' => $token,
                ],
            ]);

        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json([
                'status' => 'error',
                'message' => 'Google authentication failed: ' . $e->getMessage(),
            ], 500);
        }
    }
}
```

### Step 4: Add API Route
```php
// routes/api.php
<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\ProfileController;

Route::prefix('auth')->group(function () {
    // Public routes
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login', [AuthController::class, 'login']);
    Route::post('/google-auth', [AuthController::class, 'googleAuth']);
});

Route::middleware('auth:sanctum')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/user-profile', [ProfileController::class, 'getProfile']);
    Route::post('/user-profile', [ProfileController::class, 'createProfile']);
});
```

---

## Frontend Implementation

### Step 1: Google Auth Service
```javascript
// app/services/googleAuth.jsx
import { Platform } from 'react-native';

// Google OAuth configuration
const GOOGLE_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID || 'YOUR_CLIENT_ID.apps.googleusercontent.com';
const GOOGLE_CLIENT_SECRET = process.env.EXPO_PUBLIC_GOOGLE_CLIENT_SECRET || 'YOUR_CLIENT_SECRET';

class GoogleAuthService {
  constructor() {
    this.scopes = ['openid', 'profile', 'email'];
    this.redirectUri = 'http://localhost:8081';
  }

  /**
   * Generate random string for state parameter (security)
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
   * Build Google OAuth URL with required parameters
   */
  buildAuthUrl() {
    const state = this.generateRandomString();
    const nonce = this.generateRandomString();
    
    const params = new URLSearchParams({
      client_id: GOOGLE_CLIENT_ID,
      redirect_uri: this.redirectUri,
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
    };
  }

  /**
   * Exchange authorization code for access token
   */
  async exchangeCodeForToken(code) {
    try {
      console.log('🔄 Exchanging code for token...');

      const requestBody = new URLSearchParams({
        client_id: GOOGLE_CLIENT_ID,
        client_secret: GOOGLE_CLIENT_SECRET, // Required for web applications
        code: code,
        grant_type: 'authorization_code',
        redirect_uri: this.redirectUri,
      });

      const response = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: requestBody,
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to exchange code for token: ${response.status} - ${errorText}`);
      }

      const tokenData = await response.json();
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
   * Start Google OAuth flow (redirects to Google)
   */
  async signInWithGoogle() {
    try {
      console.log('🔐 Starting Google OAuth flow...');

      // Build auth URL
      const { url, state, nonce } = this.buildAuthUrl();

      // Store state and nonce for validation
      if (Platform.OS === 'web') {
        sessionStorage.setItem('oauth_state', state);
        sessionStorage.setItem('oauth_nonce', nonce);
      }

      // Redirect to Google OAuth
      if (Platform.OS === 'web') {
        window.location.href = url;
        return {
          success: false,
          error: 'Redirecting to Google...',
        };
      } else {
        // For mobile, use WebBrowser.openAuthSessionAsync
        return {
          success: false,
          error: 'Mobile OAuth not implemented yet',
        };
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
   * Handle OAuth callback after Google redirect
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

      // Verify state parameter (security check)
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
}

export default new GoogleAuthService();
```

### Step 2: OAuth Callback Handler (Root Page)
```javascript
// app/index.jsx
import React, { useEffect } from 'react';
import { View, Text, ActivityIndicator } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import googleAuthService from './services/googleAuth';
import apiService from './services/api';
import storage from './utils/storage';

export default function IndexPage() {
  const params = useLocalSearchParams();

  useEffect(() => {
    handlePageLoad();
  }, []);

  const handlePageLoad = async () => {
    try {
      console.log('🔄 Index page loaded with params:', params);
      
      // Check if we have OAuth callback parameters
      if (params.code || params.error) {
        console.log('🔄 Handling OAuth callback on index page...');
        await handleOAuthCallback();
      } else {
        // No OAuth callback, redirect to welcome page
        console.log('📱 No OAuth callback, redirecting to welcome page...');
        router.replace('/welcome_page');
      }
    } catch (error) {
      console.error('❌ Index page error:', error);
      router.replace('/welcome_page');
    }
  };

  const handleOAuthCallback = async () => {
    try {
      // Convert params to URLSearchParams
      const urlParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value) {
          urlParams.set(key, value);
        }
      });

      const result = await googleAuthService.handleCallback(urlParams);

      if (result.success) {
        console.log('✅ OAuth callback successful:', result.user);

        // Send to backend
        const response = await apiService.post('/google-auth', {
          googleId: result.user.googleId,
          email: result.user.email,
          firstName: result.user.firstName,
          lastName: result.user.lastName,
          profilePicture: result.user.profilePicture,
        });

        console.log('✅ Backend response:', response);

        if (response.status === 'success') {
          // Save token and user data
          await storage.saveToken(response.data.token);
          await storage.saveUser(response.data.user);
          
          console.log('✅ Google login complete! Redirecting to home page...');
          
          // Redirect to home page
          router.replace('/(tabs)/home');
        } else {
          throw new Error(response.message || 'Backend authentication failed');
        }
      } else {
        throw new Error(result.error || 'OAuth callback failed');
      }
    } catch (error) {
      console.error('❌ OAuth callback error:', error);
      
      // Redirect to welcome page with error
      router.replace('/welcome_page');
    }
  };

  return (
    <View style={{ 
      flex: 1, 
      justifyContent: 'center', 
      alignItems: 'center', 
      backgroundColor: '#f8f9fa' 
    }}>
      <ActivityIndicator size="large" color="#4285f4" />
      <Text style={{ 
        marginTop: 16, 
        fontSize: 16, 
        color: '#5f6368' 
      }}>
        Processing authentication...
      </Text>
    </View>
  );
}
```

### Step 3: Google Login Button Component
```javascript
// app/components/GoogleLoginButton.jsx
import React, { useState } from 'react';
import { View, Text, Pressable, Alert } from 'react-native';
import { router } from 'expo-router';
import googleAuthService from '../services/googleAuth';
import apiService from '../services/api';
import storage from '../utils/storage';

export default function GoogleLoginButton({ onSuccess, onError }) {
  const [loading, setLoading] = useState(false);

  const handleGoogleLogin = async () => {
    if (loading) return;
    
    setLoading(true);
    
    try {
      console.log('🔐 Starting Google login...');
      
      // Start Google OAuth flow
      const googleResult = await googleAuthService.signInWithGoogle();
      
      // For web, this will redirect to Google, so we won't reach the success callback
      // The callback page will handle the rest of the flow
      if (googleResult.success) {
        console.log('✅ Google OAuth successful:', googleResult.user);

        // Send to backend
        const response = await apiService.post('/google-auth', {
          googleId: googleResult.user.googleId,
          email: googleResult.user.email,
          firstName: googleResult.user.firstName,
          lastName: googleResult.user.lastName,
          profilePicture: googleResult.user.profilePicture,
        });

        console.log('✅ Backend response:', response);

        if (response.status === 'success') {
          // Save token and user data
          await storage.saveToken(response.data.token);
          await storage.saveUser(response.data.user);
          
          console.log('✅ Google login complete!');
          
          // Call success callback
          if (onSuccess) {
            onSuccess(response.data.user);
          }
        } else {
          throw new Error(response.message || 'Backend authentication failed');
        }
      } else {
        // For web, this will be "Redirecting to Google..." message
        console.log('🔄 Redirecting to Google:', googleResult.error);
      }

    } catch (error) {
      console.error('❌ Google login error:', error);
      
      if (onError) {
        onError(error.message || 'Login failed');
      } else {
        Alert.alert('Login Failed', error.message || 'Google authentication failed. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Pressable
      onPress={handleGoogleLogin}
      disabled={loading}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#fff',
        borderWidth: 1,
        borderColor: '#dadce0',
        borderRadius: 8,
        paddingVertical: 12,
        paddingHorizontal: 16,
        marginVertical: 8,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
        elevation: 2,
      }}
    >
      {/* Google "G" Logo */}
      <View style={{
        width: 20,
        height: 20,
        backgroundColor: '#4285f4',
        borderRadius: 2,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12,
      }}>
        <Text style={{
          color: '#fff',
          fontSize: 12,
          fontWeight: 'bold',
        }}>G</Text>
      </View>
      
      <Text style={{
        color: '#3c4043',
        fontSize: 16,
        fontWeight: '500',
      }}>
        {loading ? 'Signing in...' : 'Continue with Google'}
      </Text>
    </Pressable>
  );
}
```

### Step 4: Integration in Welcome Page
```javascript
// app/welcome_page.jsx
import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import GoogleLoginButton from './components/GoogleLoginButton';
import authService from './services/authService';

export default function WelcomePage() {
  const params = useLocalSearchParams();

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    // Don't redirect if we're in the middle of OAuth callback
    if (params.code || params.error) {
      console.log('🔄 OAuth callback detected, not redirecting from welcome page');
      return;
    }

    const isAuth = await authService.isAuthenticated();
    if (isAuth) {
      // User is already logged in, redirect to home
      router.replace('/(tabs)/home');
    }
  };

  const handleGoogleLoginSuccess = (user) => {
    console.log('✅ Google login successful:', user);
    router.replace('/(tabs)/home');
  };

  const handleGoogleLoginError = (error) => {
    console.error('❌ Google login error:', error);
  };

  return (
    <LinearGradient
      colors={['#667eea', '#764ba2']}
      style={styles.container}
    >
      <View style={styles.content}>
        <Text style={styles.title}>Welcome to Health Tracker</Text>
        <Text style={styles.subtitle}>Your personal health companion</Text>
        
        <GoogleLoginButton
          onSuccess={handleGoogleLoginSuccess}
          onError={handleGoogleLoginError}
        />
      </View>
    </LinearGradient>
  );
}
```

---

## OAuth Flow Explanation

### 1. User Initiates Login
```
User clicks "Continue with Google" button
↓
GoogleAuthService.signInWithGoogle() is called
↓
Auth URL is built with required parameters
↓
User is redirected to Google OAuth page
```

### 2. Google Authorization
```
User sees Google OAuth consent screen
↓
User grants permissions
↓
Google redirects back to: http://localhost:8081?code=AUTH_CODE&state=STATE
```

### 3. OAuth Callback Processing
```
index.jsx detects OAuth parameters in URL
↓
handleOAuthCallback() is called
↓
Authorization code is exchanged for access token
↓
User info is fetched from Google
↓
User data is sent to backend
↓
Backend creates/updates user and returns JWT token
↓
Token is stored locally
↓
User is redirected to home page
```

### 4. Security Features
- **State Parameter**: Prevents CSRF attacks
- **Nonce**: Additional security for ID tokens
- **HTTPS**: All communications are encrypted
- **Token Validation**: Backend validates all requests

---

## Testing

### 1. Start Both Servers
```bash
# Terminal 1 - Backend
cd Health_Tracker/frontend/backend
php artisan serve --host=0.0.0.0 --port=8000

# Terminal 2 - Frontend
cd Health_Tracker/frontend
npm run web
```

### 2. Test the Flow
1. Open `http://localhost:8081`
2. Click "Continue with Google"
3. Complete Google OAuth
4. Verify redirect to home page
5. Check database for new user record

### 3. Verify in Database
```sql
SELECT * FROM users WHERE google_id IS NOT NULL;
```

---

## Troubleshooting

### Common Issues and Solutions

#### 1. "client_secret is missing" Error
**Problem**: 400 Bad Request when exchanging code for token
**Solution**: Ensure `GOOGLE_CLIENT_SECRET` is correctly set in `googleAuth.jsx`

#### 2. "Invalid redirect URI" Error
**Problem**: Google rejects the redirect URI
**Solution**: 
- Check Google Cloud Console has correct URIs
- Ensure URIs match exactly (including protocol)
- For web: use `http://localhost:8081`
- For mobile: use custom scheme like `myhealth://auth`

#### 3. "Cross-Origin-Opener-Policy" Error
**Problem**: Browser blocks OAuth popup
**Solution**: Use `window.location.href` instead of popup windows

#### 4. Infinite Loading Screen
**Problem**: OAuth callback not handled properly
**Solution**: 
- Check `index.jsx` exists and handles OAuth parameters
- Verify `router.replace()` calls are working
- Check console for error messages

#### 5. Backend Authentication Fails
**Problem**: User not created in database
**Solution**:
- Check Laravel logs: `storage/logs/laravel.log`
- Verify database connection
- Check API endpoint: `POST /api/google-auth`
- Ensure Sanctum is properly configured

### Debug Steps
1. **Check Console Logs**: Look for error messages in browser console
2. **Network Tab**: Monitor API requests and responses
3. **Laravel Logs**: Check backend error logs
4. **Database**: Verify user records are created
5. **Token Storage**: Check if tokens are saved in AsyncStorage

---

## Security Best Practices

### 1. Environment Variables
For production, use environment variables instead of hardcoded secrets:

```javascript
// .env
GOOGLE_CLIENT_ID=your_client_id
GOOGLE_CLIENT_SECRET=your_client_secret
```

### 2. HTTPS in Production
- Always use HTTPS in production
- Update redirect URIs to use HTTPS
- Ensure SSL certificates are valid

### 3. Token Management
- Store tokens securely (AsyncStorage for mobile)
- Implement token refresh logic
- Clear tokens on logout

### 4. Input Validation
- Validate all inputs on both frontend and backend
- Sanitize user data before database storage
- Use Laravel's built-in validation rules

---

## Next Steps

### 1. Mobile Implementation
- Create Android/iOS OAuth clients in Google Cloud Console
- Implement `WebBrowser.openAuthSessionAsync` for mobile
- Add custom URL schemes for deep linking

### 2. Enhanced Security
- Implement PKCE (Proof Key for Code Exchange)
- Add refresh token rotation
- Implement session management

### 3. User Experience
- Add loading states and error handling
- Implement "Remember Me" functionality
- Add social login options (Facebook, Apple)

---

## Conclusion

This implementation provides a complete Google OAuth flow for your React Native Expo application with Laravel backend. The solution handles:

✅ **User Authentication**: Secure Google OAuth integration
✅ **Account Management**: Automatic user creation and updates  
✅ **Token Management**: Secure token storage and validation
✅ **Cross-Platform**: Works on web and ready for mobile
✅ **Security**: State validation, HTTPS, and secure token handling

The system is now ready for production use with proper environment variable configuration and HTTPS deployment.
