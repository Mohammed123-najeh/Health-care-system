import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Pressable,
  Platform,
  KeyboardAvoidingView,
  Alert,
  ScrollView,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  isWeb,
  AUTH_CARD_MAX_WIDTH,
  AUTH_WEB_PADDING,
} from '../../constants/authLayout';
import { LinearGradient } from 'expo-linear-gradient';
import Button from '../../components/Button';
import GoogleLoginButton from '../../components/GoogleLoginButton';
import TextField from '../../components/Textfildes';
import { AntDesign, MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useRegistration } from '../../contexts/RegistrationContext';
import apiService from '../../services/api';

export default function Verification() {
  const { registrationData, updateRegistrationData, registerUser, loading, error } = useRegistration();
  const [email, setEmail] = useState(registrationData.email);
  const [password, setPassword] = useState(registrationData.password);
  const [showPassword, setShowPassword] = useState(false);
  const [passwordStrength, setPasswordStrength] = useState('');
  const insets = useSafeAreaInsets();
  const HEADER_H = 56;

  // Update global state when local state changes
  useEffect(() => {
    updateRegistrationData('email', email);
  }, [email, updateRegistrationData]);

  useEffect(() => {
    updateRegistrationData('password', password);
  }, [password, updateRegistrationData]);

  // Password validation functions
  const validatePassword = (pwd) => {
    const errors = [];
    
    // Length check (8-12 characters)
    if (pwd.length < 8) {
      errors.push('At least 8 characters');
    }
    if (pwd.length > 12) {
      errors.push('Maximum 12 characters');
    }
    
    // Character type requirements
    if (!/[A-Z]/.test(pwd)) {
      errors.push('One uppercase letter (A-Z)');
    }
    if (!/[a-z]/.test(pwd)) {
      errors.push('One lowercase letter (a-z)');
    }
    if (!/[0-9]/.test(pwd)) {
      errors.push('One number (0-9)');
    }
    if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(pwd)) {
      errors.push('One special character (!@#$%^&*...)');
    }
    
    return errors;
  };

  const calculatePasswordStrength = (pwd) => {
    if (pwd.length === 0) return '';
    
    const errors = validatePassword(pwd);
    const strength = 5 - errors.length; // 5 total requirements (length, uppercase, lowercase, number, special)
    
    if (strength <= 1) return 'Very Weak';
    if (strength <= 2) return 'Weak';
    if (strength <= 3) return 'Fair';
    if (strength === 4) return 'Good';
    return 'Strong';
  };

  const getStrengthColor = (strength) => {
    switch (strength) {
      case 'Very Weak': return '#ef4444';
      case 'Weak': return '#f97316';
      case 'Fair': return '#eab308';
      case 'Good': return '#22c55e';
      case 'Strong': return '#10b981';
      default: return '#6b7280';
    }
  };

  useEffect(() => {
    setPasswordStrength(calculatePasswordStrength(password));
  }, [password, registrationData.firstName, registrationData.lastName, email]);

  const handleCreateAccount = async () => {
    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email.trim()) {
      Alert.alert('Required', 'Please enter your email address');
      return;
    }
    if (!emailRegex.test(email)) {
      Alert.alert('Invalid Email', 'Please enter a valid email address');
      return;
    }

    // Password validation
    if (!password.trim()) {
      Alert.alert('Required', 'Please enter a password');
      return;
    }

    const passwordErrors = validatePassword(password);
    if (passwordErrors.length > 0) {
      Alert.alert('Password Requirements', `Password must include:\n• ${passwordErrors.join('\n• ')}`);
      return;
    }

    // Check if firstName and lastName are available
    if (!registrationData.firstName || !registrationData.lastName) {
      Alert.alert('Error', 'Please complete the previous steps first');
      return;
    }

    try {
      // Call the API to register the user
      const result = await registerUser();
      
      // Send OTP email after successful registration
      try {
        console.log('📧 Sending OTP to email:', email);
        await apiService.post('/send-otp', { email });
        console.log('✅ OTP sent successfully');
      } catch (otpError) {
        console.error('❌ Failed to send OTP:', otpError);
        // Continue anyway - user can request OTP again on OTP page
      }
      
      // Show success message and navigate to OTP
    Alert.alert(
        'Account Created Successfully! 🎉', 
        `Welcome, ${registrationData.firstName}! Your account has been created successfully.\n\nA verification code has been sent to your email.`,
      [
        { 
            text: 'Continue', 
          onPress: () => {
              // Navigate to OTP verification
            router.push('./register_OTP_verify');
              console.log('Account created, proceeding to OTP verification');
          }
        }
      ]
    );
    } catch (error) {
      // Show error message
      Alert.alert(
        'Registration Failed', 
        error.message || 'Failed to create account. Please try again.'
      );
      console.error('Registration error:', error);
    }
  };

  const handleGoogleLoginSuccess = (user) => {
    console.log('✅ Google login successful:', user);
    Alert.alert(
      'Welcome! 🎉',
      `Hello ${user.first_name}! You've successfully signed up with Google.`,
      [
        {
          text: 'Continue',
          onPress: () => router.push('./register_OTP_verify')
        }
      ]
    );
  };

  const handleGoogleLoginError = (error) => {
    console.error('❌ Google login error:', error);
    Alert.alert('Sign Up Failed', error || 'Google authentication failed. Please try again.');
  };

  const webWrap = { width: '100%', maxWidth: AUTH_CARD_MAX_WIDTH, alignSelf: 'center' };

  const content = (
    <>
      <View className="px-6 pt-2 pb-4 flex-row items-center z-10">
        <Pressable
          onPress={() => router.back()}
          className="mr-4 w-10 h-10 items-center justify-center rounded-full bg-white/80"
          style={{ shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 3 }}
        >
          <MaterialIcons name="arrow-back" size={20} color="#374151" />
        </Pressable>
        <View className="flex-1">
          <Text className="text-lg font-bold text-gray-800">Create Account</Text>
          <Text className="text-xs text-gray-500">Step 2 of 3</Text>
                </View>
              </View>

      {/* progress */}
      <View className="px-6 pb-2 z-10">
        <View className="flex-row items-center justify-between max-w-sm mx-auto">
          <View className="flex-1 h-1.5 rounded-full bg-green-500" />
          <View className="flex-1 h-1.5 rounded-full bg-blue-500 mx-2" />
          <View className="flex-1 h-1.5 rounded-full bg-gray-300" />
            </View>
          </View>

      {/* keyboard-aware area */}
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.select({ ios: 'padding', web: undefined, default: undefined })}
        keyboardVerticalOffset={Platform.OS === 'web' ? 0 : insets.top + HEADER_H}
      >
        <View className="flex-1 justify-center px-6">
            <View
            className="bg-white rounded-3xl p-8"
            style={{ shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 12, elevation: 5 }}
          >
            <View className="flex-row items-center justify-between mb-6">
              <View className="w-16 h-16 rounded-full items-center justify-center" style={{ backgroundColor: '#EEF2FF' }}>
                <MaterialIcons name="lock" size={32} color="#6366f1" />
              </View>
               <Button
                 title={loading ? "Creating..." : "Create"}
                 variant="gradient"
                 className="rounded-full px-6 py-2"
                 gradientColors={(email.trim() && password.trim() && validatePassword(password).length === 0) ? ['#6366f1', '#22d3ee'] : ['#e5e7eb', '#d1d5db']}
                 onPress={handleCreateAccount}
                 disabled={loading || !email.trim() || !password.trim() || validatePassword(password).length > 0}
               />
              </View>

            <View className="mb-6">
              <Text className="text-2xl font-bold text-gray-800 text-center mb-2">Create your account</Text>
              <Text className="text-sm text-gray-500 text-center">Enter your email and password to continue</Text>
              </View>

            <View className="mb-6 space-y-4">
              <View>
                <TextField
                  label="Email Address"
                  placeholder="Enter your email address"
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoComplete="email"
                  style={{
                    borderColor: '#d1d5db',
                    borderWidth: 1,
                  }}
                />
              </View>

                <View>
                <TextField
                  label="Password"
                  placeholder="Enter your password"
                  value={password}
                  onChangeText={(text) => {
                    setPassword(text);
                    const errors = validatePassword(text);
                    setPasswordStrength(errors.length === 0 ? 'Strong' : errors.length <= 2 ? 'Medium' : 'Weak');
                  }}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoComplete="new-password"
                  style={{
                    borderColor: password ? (passwordStrength === 'Strong' ? '#10b981' : passwordStrength === 'Medium' ? '#f59e0b' : '#ef4444') : '#d1d5db',
                    borderWidth: 1,
                  }}
                />
                    <Pressable
                      onPress={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-8"
                    >
                      <MaterialIcons 
                    name={showPassword ? 'visibility-off' : 'visibility'}
                    size={24}
                    color="#6b7280"
                  />
                    </Pressable>
                  </View>
                  
              {/* Password Strength Indicator */}
              {password && (
                <View className="bg-gray-50 rounded-lg p-3">
                  <Text className="text-sm font-medium text-gray-700 mb-2">
                    Password Strength: <Text className={`font-bold ${
                      passwordStrength === 'Strong' ? 'text-green-600' : 
                      passwordStrength === 'Good' ? 'text-green-500' :
                      passwordStrength === 'Fair' ? 'text-yellow-600' :
                      passwordStrength === 'Weak' ? 'text-orange-600' : 'text-red-600'
                    }`}>{passwordStrength}</Text>
                  </Text>
                  <View className="flex-row space-x-2 mb-3">
                    <View className={`flex-1 h-2 rounded-full ${
                      passwordStrength === 'Strong' ? 'bg-green-500' : 
                      passwordStrength === 'Good' ? 'bg-green-400' :
                      passwordStrength === 'Fair' ? 'bg-yellow-500' :
                      passwordStrength === 'Weak' ? 'bg-orange-500' : 'bg-red-500'
                    }`} />
                    <View className={`flex-1 h-2 rounded-full ${
                      passwordStrength === 'Strong' || passwordStrength === 'Good' ? 'bg-green-500' : 
                      passwordStrength === 'Fair' ? 'bg-yellow-500' :
                      passwordStrength === 'Weak' ? 'bg-orange-500' : 'bg-gray-300'
                    }`} />
                    <View className={`flex-1 h-2 rounded-full ${
                      passwordStrength === 'Strong' || passwordStrength === 'Good' ? 'bg-green-500' : 
                      passwordStrength === 'Fair' ? 'bg-yellow-500' : 'bg-gray-300'
                    }`} />
                    <View className={`flex-1 h-2 rounded-full ${
                      passwordStrength === 'Strong' || passwordStrength === 'Good' ? 'bg-green-500' : 'bg-gray-300'
                    }`} />
                    <View className={`flex-1 h-2 rounded-full ${
                      passwordStrength === 'Strong' ? 'bg-green-500' : 'bg-gray-300'
                    }`} />
                  </View>

                  {/* Requirements Checklist */}
                  {passwordStrength !== 'Strong' && (
                    <View className="space-y-1">
                      <Text className="text-xs font-medium text-gray-600 mb-2">Requirements:</Text>
                      <View className="space-y-1">
                        <View className="flex-row items-center">
                          <MaterialIcons 
                            name={password.length >= 8 && password.length <= 12 ? "check-circle" : "cancel"} 
                            size={16} 
                            color={password.length >= 8 && password.length <= 12 ? "#10b981" : "#ef4444"} 
                          />
                          <Text className={`text-xs ml-2 ${
                            password.length >= 8 && password.length <= 12 ? "text-green-600" : "text-red-600"
                          }`}>
                            8-12 characters {password.length > 0 && `(${password.length}/12)`}
                          </Text>
                        </View>
                        
                        <View className="flex-row items-center">
                          <MaterialIcons 
                            name={/[A-Z]/.test(password) ? "check-circle" : "cancel"} 
                            size={16} 
                            color={/[A-Z]/.test(password) ? "#10b981" : "#ef4444"} 
                          />
                          <Text className={`text-xs ml-2 ${
                            /[A-Z]/.test(password) ? "text-green-600" : "text-red-600"
                          }`}>
                            One uppercase letter (A-Z)
                          </Text>
                        </View>
                        
                        <View className="flex-row items-center">
                          <MaterialIcons 
                            name={/[a-z]/.test(password) ? "check-circle" : "cancel"} 
                            size={16} 
                            color={/[a-z]/.test(password) ? "#10b981" : "#ef4444"} 
                          />
                          <Text className={`text-xs ml-2 ${
                            /[a-z]/.test(password) ? "text-green-600" : "text-red-600"
                          }`}>
                            One lowercase letter (a-z)
                          </Text>
                        </View>
                        
                        <View className="flex-row items-center">
                          <MaterialIcons 
                            name={/[0-9]/.test(password) ? "check-circle" : "cancel"} 
                            size={16} 
                            color={/[0-9]/.test(password) ? "#10b981" : "#ef4444"} 
                          />
                          <Text className={`text-xs ml-2 ${
                            /[0-9]/.test(password) ? "text-green-600" : "text-red-600"
                          }`}>
                            One number (0-9)
                        </Text>
                      </View>
                        
                        <View className="flex-row items-center">
                          <MaterialIcons 
                            name={/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password) ? "check-circle" : "cancel"} 
                            size={16} 
                            color={/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password) ? "#10b981" : "#ef4444"} 
                          />
                          <Text className={`text-xs ml-2 ${
                            /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password) ? "text-green-600" : "text-red-600"
                          }`}>
                            One special character (!@#$%^&*...)
                          </Text>
                        </View>
                      </View>
                    </View>
                  )}

                  {/* Success Message */}
                  {passwordStrength === 'Strong' && (
                    <View className="flex-row items-center bg-green-100 rounded-lg p-2 mt-2">
                      <MaterialIcons name="check-circle" size={16} color="#10b981" />
                      <Text className="text-xs text-green-700 ml-2 font-medium">
                        Perfect! Your password meets all security requirements.
                      </Text>
                    </View>
                  )}
                </View>
              )}

              {/* Divider */}
              <View className="flex-row items-center my-6">
                <View className="flex-1 h-px bg-gray-300" />
                <Text className="mx-4 text-gray-500 text-sm">or</Text>
                <View className="flex-1 h-px bg-gray-300" />
              </View>

              {/* Google Sign Up Button */}
              <GoogleLoginButton
                onSuccess={handleGoogleLoginSuccess}
                onError={handleGoogleLoginError}
                style={{
                  borderRadius: 25,
                  paddingVertical: 12,
                }}
              />

              {/* Error Display */}
              {error && (
                <View className="bg-red-50 border border-red-200 rounded-lg p-3 mt-4">
                  <Text className="text-red-600 text-sm">{error}</Text>
              </View>
              )}
              </View>
            </View>
        </View>
      </KeyboardAvoidingView>
    </>
  );

  return (
    <SafeAreaView className="flex-1 bg-white">
      <View className="absolute inset-0">
        <LinearGradient colors={['#EEF2FF', '#3bbaff']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1 }} />
        <LinearGradient colors={['#a78bfa55', '#60a5fa33']} style={{ position: 'absolute', width: 240, height: 240, borderRadius: 9999, top: -40, right: -40 }} />
        <LinearGradient colors={['#3bbaff', '#ef444433']} style={{ position: 'absolute', width: 260, height: 260, borderRadius: 9999, bottom: -60, left: -60 }} />
      </View>
      {isWeb ? (
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{
            flexGrow: 1,
            alignItems: 'center',
            paddingHorizontal: AUTH_WEB_PADDING,
            paddingVertical: 24,
            paddingBottom: 48,
          }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={webWrap}>{content}</View>
        </ScrollView>
      ) : (
        content
      )}
    </SafeAreaView>
  );
}
