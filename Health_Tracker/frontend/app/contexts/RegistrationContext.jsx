// app/contexts/RegistrationContext.jsx
import React, { createContext, useContext, useState, useCallback } from 'react';

const RegistrationContext = createContext();

export const useRegistration = () => {
  const context = useContext(RegistrationContext);
  if (!context) {
    throw new Error('useRegistration must be used within a RegistrationProvider');
  }
  return context;
};

export const RegistrationProvider = ({ children }) => {
  const [registrationData, setRegistrationData] = useState({
    firstName: '',
    lastName: '',
    phoneNumber: '',
    gender: '',
    dateOfBirth: '',
    height: '',
    bloodType: '',
    weight: '',
    allergies: '',
    familyHistory: '',
    conditions: '',
    email: '',
    password: '',
    verificationCode: '',
    role: 'user', // Default to 'user' (patient)
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const updateRegistrationData = useCallback((field, value) => {
    setRegistrationData(prev => ({
      ...prev,
      [field]: value
    }));
  }, []);

  const resetRegistrationData = useCallback(() => {
    setRegistrationData({
      firstName: '',
      lastName: '',
      phoneNumber: '',
      gender: '',
      dateOfBirth: '',
      height: '',
      bloodType: '',
      weight: '',
      allergies: '',
      familyHistory: '',
      conditions: '',
      email: '',
      password: '',
      verificationCode: '',
      role: 'user',
    });
  }, []);

  const getRegistrationData = useCallback(() => {
    return registrationData;
  }, [registrationData]);

  // Register user function
  const registerUser = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      // Dynamic import to avoid circular dependency
      const { default: authService } = await import('../services/authService');
      const result = await authService.register(registrationData);
      return result;
    } catch (error) {
      setError(error.message);
      throw error;
    } finally {
      setLoading(false);
    }
  }, [registrationData]);

  return (
    <RegistrationContext.Provider value={{
      registrationData,
      updateRegistrationData,
      resetRegistrationData,
      getRegistrationData,
      registerUser,
      loading,
      error,
    }}>
      {children}
    </RegistrationContext.Provider>
  );
};

// Default export to satisfy Expo Router (not used as a route)
export default RegistrationProvider;