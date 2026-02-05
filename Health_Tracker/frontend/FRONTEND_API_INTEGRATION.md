# 🔌 Frontend API Integration Guide

## Overview

This guide shows how to integrate the login, logout, and user profile APIs into your React Native screens.

## 📚 Available Services

### 1. **AuthService** (`app/services/authService.jsx`)
- `register(userData)` - Register new user
- `login(email, password)` - Login user
- `logout()` - Logout user
- `getCurrentUser()` - Get user from storage
- `isAuthenticated()` - Check if authenticated
- `fetchCurrentUser()` - Get user from API

### 2. **UserProfileService** (`app/services/user_profile.jsx`)
- `createProfile(profileData)` - Create user health profile
- `getMyProfile()` - Get authenticated user's profile

### 3. **Storage** (`app/utils/storage.jsx`)
- `saveToken(token)` - Save auth token
- `getToken()` - Get auth token
- `saveUser(userData)` - Save user data
- `getUser()` - Get user data
- `clearAll()` - Clear all data

---

## 🔐 Authentication Flow

### **1. Login Screen Integration**

```javascript
// app/(auth)/login.jsx
import { useState } from 'react';
import { View, Text, Alert } from 'react-native';
import { router } from 'expo-router';
import authService from '../services/authService';
import TextField from '../components/Textfildes';
import Button from '../components/Button';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('Error', 'Please enter email and password');
      return;
    }

    setLoading(true);
    try {
      const result = await authService.login(email, password);
      
      if (result.status === 'success') {
        Alert.alert('Success', 'Login successful!');
        router.replace('/(tabs)/home');
      }
    } catch (error) {
      Alert.alert('Login Failed', error.message || 'Invalid credentials');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View className="flex-1 justify-center p-6">
      <Text className="text-2xl font-bold mb-6">Login</Text>
      
      <TextField
        placeholder="Email"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
      />
      
      <TextField
        placeholder="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
      />
      
      <Button
        text={loading ? 'Logging in...' : 'Login'}
        onPress={handleLogin}
        disabled={loading}
      />
    </View>
  );
}
```

### **2. Registration Integration**

```javascript
// app/(auth)/Registeration/verification.jsx
import authService from '../../services/authService';
import { useRegistration } from '../../contexts/RegistrationContext';

export default function VerificationScreen() {
  const { registrationData } = useRegistration();
  const [loading, setLoading] = useState(false);

  const handleCreateAccount = async () => {
    setLoading(true);
    try {
      const result = await authService.register({
        firstName: registrationData.firstName,
        lastName: registrationData.lastName,
        email: registrationData.email,
        password: registrationData.password,
      });
      
      if (result.status === 'success') {
        Alert.alert('Success', 'Account created!');
        router.push('/register_OTP_verify');
      }
    } catch (error) {
      Alert.alert('Registration Failed', error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    // Your UI with create account button
    <Button text="Create Account" onPress={handleCreateAccount} />
  );
}
```

### **3. Logout Integration**

```javascript
// app/(tabs)/home.jsx or settings screen
import { Alert } from 'react-native';
import { router } from 'expo-router';
import authService from '../services/authService';

export default function HomeScreen() {
  const handleLogout = async () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: async () => {
            try {
              await authService.logout();
              router.replace('/(auth)/login');
            } catch (error) {
              console.error('Logout error:', error);
              // Still redirect to login even if API fails
              router.replace('/(auth)/login');
            }
          }
        }
      ]
    );
  };

  return (
    <View className="flex-1 p-6">
      <Text className="text-2xl font-bold">Home</Text>
      
      <Button 
        text="Logout" 
        onPress={handleLogout}
        className="mt-4"
      />
    </View>
  );
}
```

---

## 👤 User Profile Flow

### **1. Create Profile (After Registration)**

```javascript
// app/(auth)/Registeration/register_conditions.jsx
import userProfileService from '../../services/user_profile';
import { useRegistration } from '../../contexts/RegistrationContext';

export default function RegisterConditionsScreen() {
  const { registrationData } = useRegistration();
  const [loading, setLoading] = useState(false);

  const handleComplete = async () => {
    setLoading(true);
    try {
      const profileData = {
        phoneNumber: registrationData.phoneNumber,
        gender: registrationData.gender,
        dateOfBirth: registrationData.dateOfBirth,
        height: registrationData.height,
        weight: registrationData.weight,
        allergies: registrationData.allergies,
        familyHistory: registrationData.familyHistory,
        conditions: registrationData.conditions,
      };

      const result = await userProfileService.createProfile(profileData);
      
      if (result.status === 'success') {
        Alert.alert('Success', 'Profile completed!');
        router.push('/(tabs)/home');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to save profile: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    // Your UI
    <Button text="Complete Profile" onPress={handleComplete} />
  );
}
```

### **2. Get User Profile**

```javascript
// app/(tabs)/profile.jsx
import { useEffect, useState } from 'react';
import { View, Text, ActivityIndicator } from 'react-native';
import authService from '../services/authService';

export default function ProfileScreen() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadUserProfile();
  }, []);

  const loadUserProfile = async () => {
    try {
      // Option 1: Get from storage (fast, offline)
      const cachedUser = await authService.getCurrentUser();
      setUser(cachedUser);
      
      // Option 2: Get from API (fresh data)
      const freshUser = await authService.fetchCurrentUser();
      setUser(freshUser);
    } catch (error) {
      console.error('Failed to load profile:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <ActivityIndicator size="large" />;
  }

  return (
    <View className="flex-1 p-6">
      <Text className="text-2xl font-bold">Profile</Text>
      {user && (
        <>
          <Text>Name: {user.first_name} {user.last_name}</Text>
          <Text>Email: {user.email}</Text>
        </>
      )}
    </View>
  );
}
```

---

## 🔒 Protected Routes

### **Check Authentication on App Start**

```javascript
// app/_layout.jsx
import { useEffect, useState } from 'react';
import { router, Slot } from 'expo-router';
import authService from './services/authService';

export default function RootLayout() {
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    const isAuth = await authService.isAuthenticated();
    
    if (!isAuth) {
      router.replace('/(auth)/login');
    } else {
      router.replace('/(tabs)/home');
    }
    
    setIsChecking(false);
  };

  if (isChecking) {
    return null; // Or a splash screen
  }

  return <Slot />;
}
```

---

## 📡 API Endpoints Summary

| Endpoint | Method | Auth Required | Description |
|----------|--------|---------------|-------------|
| `/api/register` | POST | No | Register new user |
| `/api/login` | POST | No | Login user |
| `/api/logout` | POST | Yes | Logout user |
| `/api/user` | GET | Yes | Get current user |
| `/api/user-profile` | POST | Yes | Create user profile |

---

## 🧪 Testing Flow

### **1. Test Registration:**
```javascript
// In verification.jsx
const testData = {
  firstName: 'John',
  lastName: 'Doe',
  email: 'john@example.com',
  password: 'Test123!@',
};

const result = await authService.register(testData);
console.log('Register result:', result);
```

### **2. Test Login:**
```javascript
// In login.jsx
const result = await authService.login('john@example.com', 'Test123!@');
console.log('Login result:', result);
console.log('Token stored:', await storage.getToken());
```

### **3. Test Logout:**
```javascript
// In home.jsx or settings
await authService.logout();
console.log('Token after logout:', await storage.getToken()); // Should be null
```

### **4. Test Profile Creation:**
```javascript
// In register_conditions.jsx
const profileData = {
  phoneNumber: '1234567890',
  gender: 'male',
  dateOfBirth: '1990-01-01',
  height: 175,
  weight: 70,
  allergies: 'None',
  familyHistory: 'None',
  conditions: 'None',
};

const result = await userProfileService.createProfile(profileData);
console.log('Profile result:', result);
```

---

## ⚠️ Error Handling

### **Common Errors:**

1. **401 Unauthorized**
   - Token expired or invalid
   - Auto clears storage and redirects to login

2. **422 Validation Error**
   - Invalid data format
   - Check API validation rules

3. **500 Server Error**
   - Backend issue
   - Check Laravel logs

### **Error Handling Pattern:**

```javascript
try {
  const result = await authService.login(email, password);
  // Handle success
} catch (error) {
  if (error.message.includes('401')) {
    Alert.alert('Session Expired', 'Please login again');
    router.replace('/(auth)/login');
  } else if (error.message.includes('422')) {
    Alert.alert('Invalid Data', 'Please check your input');
  } else {
    Alert.alert('Error', error.message || 'Something went wrong');
  }
}
```

---

## 📝 Best Practices

✅ **DO:**
- Always handle errors with try-catch
- Show loading states during API calls
- Clear sensitive data on logout
- Validate input before sending
- Check authentication before protected screens

❌ **DON'T:**
- Store passwords in state longer than needed
- Ignore API errors
- Make API calls without loading states
- Assume user is always authenticated

---

## 🔗 Related Files

- **Services:**
  - `app/services/authService.jsx`
  - `app/services/user_profile.jsx`
  - `app/services/api.jsx`
  - `app/utils/storage.jsx`

- **Backend:**
  - `backend/routes/api.php`
  - `backend/app/Http/Controllers/AuthController.php`
  - `backend/app/Http/Controllers/ProfileController.php`

---

## 🚀 Next Steps

1. ✅ Test login in Postman
2. ✅ Integrate login screen
3. ✅ Integrate logout functionality
4. ✅ Test profile creation
5. ✅ Add protected route guards
6. ✅ Handle error cases
7. ✅ Add loading states

**Your frontend is now fully connected to the backend APIs!** 🎉

