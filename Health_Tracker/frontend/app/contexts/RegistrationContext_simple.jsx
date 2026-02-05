// app/contexts/RegistrationContext_simple.jsx - Temporary simplified version
import React, { createContext, useContext, useState } from 'react';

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
    weight: '',
    allergies: '',
    familyHistory: '',
    conditions: '',
    email: '',
    password: '',
    verificationCode: '',
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const updateRegistrationData = (field, value) => {
    setRegistrationData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const resetRegistrationData = () => {
    setRegistrationData({
      firstName: '',
      lastName: '',
      phoneNumber: '',
      gender: '',
      dateOfBirth: '',
      height: '',
      weight: '',
      allergies: '',
      familyHistory: '',
      conditions: '',
      email: '',
      password: '',
      verificationCode: '',
    });
  };

  const getRegistrationData = () => {
    return registrationData;
  };

  // Simplified registerUser function (without API for now)
  const registerUser = async () => {
    setLoading(true);
    setError(null);

    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      console.log('Registration data:', registrationData);
      return { status: 'success', message: 'User registered successfully' };
    } catch (error) {
      setError(error.message);
      throw error;
    } finally {
      setLoading(false);
    }
  };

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
