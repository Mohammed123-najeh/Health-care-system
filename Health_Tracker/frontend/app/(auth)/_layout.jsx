import { Stack } from 'expo-router';

export default function AuthLayout() {
  return (
    <Stack>
      {/* Login Screen */}
      <Stack.Screen 
        name="login" 
        options={{ 
          headerShown: false,
          title: 'Login'
        }} 
      />

      <Stack.Screen 
        name="role-selection" 
        options={{ 
          headerShown: false,
          title: 'Role Selection'
        }} 
      />

      <Stack.Screen 
        name="forgot-password" 
        options={{ 
          headerShown: false,
          title: 'Forgot Password'
        }} 
      />

      <Stack.Screen 
        name="reset-password" 
        options={{ 
          headerShown: false,
          title: 'Reset Password'
        }} 
      />
      
      {/* Registration Screens */}
      <Stack.Screen 
        name="Registeration/register_name" 
        options={{ 
          headerShown: false,
          title: 'Personal Information'
        }} 
      />
      
      <Stack.Screen 
        name="Registeration/register_phone" 
        options={{ 
          headerShown: false,
          title: 'Phone Number'
        }} 
      />
      
      <Stack.Screen 
        name="Registeration/verification" 
        options={{ 
          headerShown: false,
          title: 'Create Account'
        }} 
      />
      
      <Stack.Screen 
        name="Registeration/register_age" 
        options={{ 
          headerShown: false,
          title: 'Date of Birth'
        }} 
      />
      
      <Stack.Screen 
        name="Registeration/register_gender" 
        options={{ 
          headerShown: false,
          title: 'Gender (Optional)'
        }} 
      />
      
      <Stack.Screen 
        name="Registeration/register_wight_height" 
        options={{ 
          headerShown: false,
          title: 'Health Info (Optional)'
        }} 
      />
      
      <Stack.Screen 
        name="Registeration/register_allergies" 
        options={{ 
          headerShown: false,
          title: 'Allergies (Optional)'
        }} 
      />
      
      <Stack.Screen 
        name="Registeration/register_conditions" 
        options={{ 
          headerShown: false,
          title: 'Medical History (Optional)'
        }} 
      />
      
      <Stack.Screen 
        name="Registeration/register_OTP_verify" 
        options={{ 
          headerShown: false,
          title: 'Email Verification'
        }} 
      />
      
      <Stack.Screen 
        name="Registeration/profile_completion_choice" 
        options={{ 
          headerShown: false,
          title: 'Complete Profile'
        }} 
      />

      {/* Doctor Registration Screens */}
      <Stack.Screen 
        name="Registeration/doctor/doctor_register_name" 
        options={{ 
          headerShown: false,
          title: 'Doctor Registration - Name'
        }} 
      />
      
      <Stack.Screen 
        name="Registeration/doctor/doctor_register_phone" 
        options={{ 
          headerShown: false,
          title: 'Doctor Registration - Phone'
        }} 
      />
      
      <Stack.Screen 
        name="Registeration/doctor/doctor_register_verification" 
        options={{ 
          headerShown: false,
          title: 'Doctor Registration - Account'
        }} 
      />
      
      <Stack.Screen 
        name="Registeration/doctor/doctor_register_profile" 
        options={{ 
          headerShown: false,
          title: 'Doctor Registration - Profile'
        }} 
      />
    </Stack>
  );
}
