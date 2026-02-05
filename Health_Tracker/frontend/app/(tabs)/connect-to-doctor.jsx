import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  SafeAreaView,
  ScrollView,
  Pressable,
  TextInput,
  ActivityIndicator,
  Alert,
  RefreshControl,
  Modal,
  Image,
  Animated,
  Dimensions,
  FlatList,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import i18n from '../i18n/i18n.config';
import apiService from '../services/api';
import doctorConnectionService from '../services/doctorConnectionService';
import authService from '../services/authService';
import prescriptionService from '../services/prescriptionService';
import Sidebar from '../components/Sidebar';
import HeaderBar from '../components/HeaderBar';
import SegmentTabs from '../components/SegmentTabs';
import SearchBar from '../components/SearchBar';
import ActionChipsToolbar from '../components/ActionChipsToolbar';
import DoctorCard from '../components/DoctorCard';
import EmptyState from '../components/EmptyState';
import SortBottomSheet from '../components/SortBottomSheet';
import FilterBottomSheet from '../components/FilterBottomSheet';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_PADDING = 20;
const CARD_SPACING = 16;

// Utility functions
const hexToRgba = (hex, alpha = 1) => {
  const clean = hex.replace('#', '');
  const bigint = parseInt(clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean, 16);
  const r = (bigint >> 16) & 255;
  const g = (bigint >> 8) & 255;
  const b = bigint & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

const shadowStyle = (color = '#000', elevation = 8, opacity = 0.12, radius = 16, offsetY = 8) => ({
  shadowColor: color,
  shadowOffset: { width: 0, height: offsetY },
  shadowOpacity: opacity,
  shadowRadius: radius,
  elevation,
});

const SPECIALIZATIONS = [
  { id: 'cardiology', name: 'Cardiology', icon: 'favorite', color: '#ef4444' },
  { id: 'neurology', name: 'Neurology', icon: 'psychology', color: '#6366f1' },
  { id: 'orthopedics', name: 'Orthopedics', icon: 'healing', color: '#10b981' },
  { id: 'pediatrics', name: 'Pediatrics', icon: 'child-care', color: '#f59e0b' },
  { id: 'dermatology', name: 'Dermatology', icon: 'face', color: '#ec4899' },
  { id: 'oncology', name: 'Oncology', icon: 'science', color: '#8b5cf6' },
  { id: 'gastroenterology', name: 'Gastroenterology', icon: 'restaurant', color: '#06b6d4' },
  { id: 'endocrinology', name: 'Endocrinology', icon: 'favorite', color: '#14b8a6' },
  { id: 'pulmonology', name: 'Pulmonology', icon: 'air', color: '#3b82f6' },
  { id: 'urology', name: 'Urology', icon: 'medical-services', color: '#6366f1' },
  { id: 'ophthalmology', name: 'Ophthalmology', icon: 'remove-red-eye', color: '#8b5cf6' },
  { id: 'psychiatry', name: 'Psychiatry', icon: 'self-improvement', color: '#ec4899' },
  { id: 'gynecology', name: 'Gynecology', icon: 'pregnant-woman', color: '#f472b6' },
  { id: 'general', name: 'General Practice', icon: 'medical-services', color: '#64748b' },
];

const LANGUAGES = [
  'English', 'Arabic', 'French', 'Spanish', 'German', 'Italian', 'Portuguese',
  'Chinese', 'Japanese', 'Korean', 'Hindi', 'Urdu', 'Turkish', 'Russian'
];

const SORT_OPTIONS = [
  { id: 'relevance', label: 'Relevance', icon: 'sort' },
  { id: 'experience_desc', label: 'Experience (High to Low)', icon: 'trending-down' },
  { id: 'experience_asc', label: 'Experience (Low to High)', icon: 'trending-up' },
  { id: 'fee_asc', label: 'Fee (Low to High)', icon: 'attach-money' },
  { id: 'fee_desc', label: 'Fee (High to Low)', icon: 'money-off' },
  { id: 'name_asc', label: 'Name (A-Z)', icon: 'sort-by-alpha' },
];

export default function ConnectToDoctor() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const currentLanguage = i18n.language || 'en';
  const isRTL = currentLanguage === 'ar';
  
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [doctors, setDoctors] = useState([]);
  const [connectedDoctors, setConnectedDoctors] = useState([]);
  const [pendingRequests, setPendingRequests] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [prescriptions, setPrescriptions] = useState([]);
  const [loadingPrescriptions, setLoadingPrescriptions] = useState(false);
  const [prescriptionFilter, setPrescriptionFilter] = useState('all');
  const [selectedPrescriptionDoctorId, setSelectedPrescriptionDoctorId] = useState('all');
  
  // Search and filters
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState('');
  const [selectedSpecializations, setSelectedSpecializations] = useState([]); // Changed to array for multi-select
  const [locationFilter, setLocationFilter] = useState('');
  const [selectedCity, setSelectedCity] = useState('');
  const [onlineOnly, setOnlineOnly] = useState(false);
  const [activeTab, setActiveTab] = useState('search');
  
  // Palestine cities for filtering
  const PALESTINE_CITIES = [
    'Ramallah', 'Nablus', 'Salfeet', 'Jenin', 'Tulkarm', 'Qalqilya',
    'Hebron', 'Bethlehem', 'Jericho', 'Jerusalem', 'Gaza', 'Khan Yunis',
    'Rafah', 'Deir al-Balah', 'Beit Jala', 'Beit Sahour', 'Tubas',
    'Ariha', 'Yatta', 'Dura', 'Halhul', 'Bani Na\'im'
  ];
  
  // Advanced filters
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [showSpecialtyFilter, setShowSpecialtyFilter] = useState(false);
  const [specialtySearchQuery, setSpecialtySearchQuery] = useState('');
  const [minExperience, setMinExperience] = useState('');
  const [maxFee, setMaxFee] = useState('');
  const [selectedLanguages, setSelectedLanguages] = useState([]);
  const [sortBy, setSortBy] = useState('relevance');
  const [showSortModal, setShowSortModal] = useState(false);
  const [showCityModal, setShowCityModal] = useState(false);
  
  // Role checking state - MUST be declared before useEffects that use them
  const [userRole, setUserRole] = useState(null);
  const [isPatient, setIsPatient] = useState(true);
  const [roleChecked, setRoleChecked] = useState(false);
  
  // Modals
  const [showDoctorDetail, setShowDoctorDetail] = useState(false);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [showConnectionModal, setShowConnectionModal] = useState(false);
  const [connectionNotes, setConnectionNotes] = useState('');
  const [connectionPermissions, setConnectionPermissions] = useState('full_access');

  // Animation refs
  const filterBadgeScale = useRef(new Animated.Value(0)).current;
  const headerOpacity = useRef(new Animated.Value(0)).current;
  const searchBarScale = useRef(new Animated.Value(0.95)).current;

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
    }, 500);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Filter filtered specializations
  const filteredSpecializations = SPECIALIZATIONS.filter(spec =>
    spec.name.toLowerCase().includes(specialtySearchQuery.toLowerCase())
  );

  const activeFiltersCount = [
    selectedSpecializations.length > 0,
    locationFilter,
    selectedCity,
    onlineOnly,
    minExperience,
    maxFee,
    selectedLanguages.length > 0,
  ].filter(Boolean).length;

  useEffect(() => {
    if (activeFiltersCount > 0) {
      Animated.spring(filterBadgeScale, {
        toValue: 1,
        useNativeDriver: true,
      }).start();
    } else {
      Animated.spring(filterBadgeScale, {
        toValue: 0,
        useNativeDriver: true,
      }).start();
    }
  }, [activeFiltersCount]);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(headerOpacity, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.spring(searchBarScale, {
        toValue: 1,
        tension: 50,
        friction: 7,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  useEffect(() => {
    checkUserRole();
  }, []);

  useEffect(() => {
    // Wait for role check to complete before loading data
    if (!roleChecked || userRole === null) {
      // Role check not complete yet, don't load data
      return;
    }
    
    // Redirect doctors immediately to their home page
    if (userRole === 'doctor') {
      console.log('🚫 User is a doctor - redirecting to doctor home');
      router.replace('/(tabs)/doctor-home');
      return;
    }
    
    // Only load data if we've confirmed the user is NOT a doctor
    if (userRole !== 'doctor' && isPatient) {
      loadInitialData();
    }
  }, [userRole, isPatient, roleChecked]);

  // Re-check role when doctor detail modal opens
  useEffect(() => {
    if (showDoctorDetail && selectedDoctor) {
      const refreshRole = async () => {
        try {
          const user = await authService.getCurrentUser();
          const role = user?.role || null;
          // Only set to false if explicitly 'doctor', otherwise true (patient)
          const patientStatus = role !== 'doctor';
          console.log('🔄 Refreshing role on modal open - role:', role, 'isPatient:', patientStatus);
          setUserRole(role);
          setIsPatient(patientStatus);
        } catch (error) {
          console.error('Failed to refresh role:', error);
          // Default to patient on error
          setUserRole(null);
          setIsPatient(true);
        }
      };
      refreshRole();
    }
  }, [showDoctorDetail, selectedDoctor]);

  useEffect(() => {
    // Wait for role check to complete
    if (!roleChecked || userRole === null) {
      return;
    }
    
    // Don't load data if user is a doctor
    if (userRole === 'doctor' || !isPatient) {
      return;
    }
    
    if (activeTab === 'search') {
      searchDoctors();
    } else if (activeTab === 'connected') {
      loadConnectedDoctors();
    } else if (activeTab === 'pending') {
      loadPendingRequests();
    }
  }, [activeTab, debouncedSearchQuery, selectedSpecializations, locationFilter, selectedCity, onlineOnly, minExperience, maxFee, selectedLanguages, sortBy, userRole, isPatient, roleChecked]);

  // Refresh data when tab changes to ensure latest status
  useEffect(() => {
    // Wait for role check to complete
    if (!roleChecked || userRole === null) {
      return;
    }
    
    // Don't load data if user is a doctor
    if (userRole === 'doctor' || !isPatient) {
      return;
    }
    
    if (activeTab === 'connected') {
      loadConnectedDoctors();
    } else if (activeTab === 'pending') {
      loadPendingRequests();
    }
  }, [activeTab, userRole, isPatient, roleChecked]);

  const checkUserRole = async () => {
    try {
      const user = await authService.getCurrentUser();
      const role = user?.role || null;
      console.log('🔍 User role check:', { userId: user?.id, role, fullUser: user });
      
      // Set role - use null if not set (defaults to patient)
      setUserRole(role);
      
      // Only set isPatient to false if role is explicitly 'doctor'
      // All other cases (user, patient, null, undefined, '') are treated as patients
      const patientStatus = role !== 'doctor';
      setIsPatient(patientStatus);
      setRoleChecked(true); // Mark role as checked
      console.log('🔍 Patient status set to:', patientStatus, '(role:', role, ')');
      
      if (role === 'doctor') {
        console.warn('⚠️ Doctor trying to access patient-only feature');
        // Clear all data immediately
        setConnectedDoctors([]);
        setPendingRequests([]);
        setDoctors([]);
        Alert.alert(
          t('connectDoctor.error'),
          'This feature is only available for patients. Doctors cannot connect to other doctors.',
          [{ 
            text: t('common.ok'), 
            onPress: () => {
              router.replace('/(tabs)/doctor-home');
            } 
          }]
        );
        return false; // Block access
      }
      return true; // Allow access
    } catch (error) {
      console.error('Failed to check user role:', error);
      // Default to patient on error to allow access
      setUserRole(null);
      setIsPatient(true);
      setRoleChecked(true); // Mark as checked even on error
      console.log('🔍 Defaulted to patient due to error');
      return true;
    }
  };

  const loadInitialData = async () => {
    // Double-check patient status before loading - verify role first
    try {
      const currentUser = await authService.getCurrentUser();
      const currentRole = currentUser?.role;
      
      // If user is a doctor, don't load any data
      if (currentRole === 'doctor' || !isPatient || userRole === 'doctor') {
        console.warn('⚠️ Blocked data load - user is not a patient. Role:', currentRole);
        setConnectedDoctors([]);
        setPendingRequests([]);
        return;
      }
    } catch (error) {
      console.error('Failed to verify role in loadInitialData:', error);
      // If we can't verify, don't load data
      setConnectedDoctors([]);
      setPendingRequests([]);
      return;
    }
    
    // Only call these if we're sure the user is a patient
    // Double-check before calling
    try {
      const currentUser = await authService.getCurrentUser();
      const currentRole = currentUser?.role;
      if (currentRole === 'doctor') {
        console.log('🚫 Blocked loadInitialData - user is a doctor');
        return;
      }
    } catch (error) {
      console.error('Failed to verify role:', error);
      return;
    }
    
    await Promise.all([
      searchDoctors(),
      loadConnectedDoctors(),
      loadPendingRequests(),
    ]);
  };

  const searchDoctors = async (page = 1) => {
    try {
      setLoading(true);
      const params = {
        page,
        per_page: 20,
        verified_only: false, // Show all doctors including pending verification
      };
      
      if (debouncedSearchQuery.trim()) {
        params.search = debouncedSearchQuery.trim();
      }
      
      // Send all selected specializations - backend should handle OR logic
      // TEMPORARILY DISABLED TO TEST LOCATION SEARCH
      // if (selectedSpecializations.length > 0) {
      //   // For now, use the first one (backend limitation)
      //   // In future, backend should support multiple specializations
      //   params.specialization = selectedSpecializations[0];
      // }
      
      // Only add specialization if explicitly selected (for testing, comment out above)
      if (selectedSpecializations.length > 0) {
        params.specialization = selectedSpecializations[0];
      }
      
      // Priority: selectedCity > locationFilter
      // If city is selected, use it; otherwise use locationFilter
      if (selectedCity) {
        params.city = selectedCity;
      } else if (locationFilter.trim()) {
        params.location = locationFilter.trim();
      }
      
      if (onlineOnly) {
        params.online_only = true;
      }

      console.log('🔍 Searching doctors with params:', JSON.stringify(params, null, 2));
      console.log('📍 Location filters - selectedCity:', selectedCity, 'locationFilter:', locationFilter);
      console.log('🔍 verified_only value:', params.verified_only, 'type:', typeof params.verified_only);
      console.log('🔍 Full URL params:', new URLSearchParams(params).toString());
      
      const response = await apiService.get('/doctors/search', { params });
      console.log('📥 Search response status:', response.status);
      console.log('📥 Search response data:', JSON.stringify(response.data, null, 2));
      console.log('👨‍⚕️ Doctors found:', response.data?.doctors?.length || 0);
      
      if (response.data?.doctors?.length === 0) {
        console.warn('⚠️ No doctors found! Check backend logs for details.');
        console.warn('⚠️ Search params were:', params);
      }
      
      if (response.status === 'success') {
        let doctorsList = response.data.doctors || [];
        console.log('👨‍⚕️ Found doctors:', doctorsList.length, doctorsList);
        
        // Apply client-side filters for multiple specializations
        if (selectedSpecializations.length > 0) {
          doctorsList = doctorsList.filter(d => {
            const docSpecializations = d.specialization || [];
            const matches = selectedSpecializations.some(selected => docSpecializations.includes(selected));
            console.log('🔍 Doctor specializations:', docSpecializations, 'Selected:', selectedSpecializations, 'Matches:', matches);
            return matches;
          });
          console.log('✅ After specialization filter:', doctorsList.length);
        }
        
        // Apply client-side filters
        if (minExperience) {
          doctorsList = doctorsList.filter(d => 
            d.years_of_experience >= parseInt(minExperience)
          );
        }
        
        if (maxFee) {
          doctorsList = doctorsList.filter(d => 
            !d.consultation_fee || parseFloat(d.consultation_fee) <= parseFloat(maxFee)
          );
        }
        
        if (selectedLanguages.length > 0) {
          doctorsList = doctorsList.filter(d => {
            const doctorLangs = d.languages || [];
            return selectedLanguages.some(lang => doctorLangs.includes(lang));
          });
        }
        
        // Apply sorting
        doctorsList = sortDoctors(doctorsList, sortBy);
        
        console.log('✅ Final doctors list:', doctorsList.length);
        
        if (page === 1) {
          setDoctors(doctorsList);
        } else {
          setDoctors(prev => [...prev, ...doctorsList]);
        }
        setPagination(response.data.pagination);
      } else {
        console.error('❌ Search failed:', response);
        Alert.alert(t('connectDoctor.error'), response.message || t('connectDoctor.failedToSearch'));
      }
    } catch (error) {
      console.error('❌ Failed to search doctors:', error);
      console.error('Error details:', error.response?.data || error.message);
      Alert.alert(
        t('connectDoctor.error'), 
        error.response?.data?.message || error.message || t('connectDoctor.failedToSearch')
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const sortDoctors = (doctorsList, sortOption) => {
    const sorted = [...doctorsList];
    
    switch (sortOption) {
      case 'experience_desc':
        return sorted.sort((a, b) => (b.years_of_experience || 0) - (a.years_of_experience || 0));
      case 'experience_asc':
        return sorted.sort((a, b) => (a.years_of_experience || 0) - (b.years_of_experience || 0));
      case 'fee_asc':
        return sorted.sort((a, b) => (parseFloat(a.consultation_fee || 0)) - (parseFloat(b.consultation_fee || 0)));
      case 'fee_desc':
        return sorted.sort((a, b) => (parseFloat(b.consultation_fee || 0)) - (parseFloat(a.consultation_fee || 0)));
      case 'name_asc':
        return sorted.sort((a, b) => {
          const nameA = `${a.user?.first_name || ''} ${a.user?.last_name || ''}`.trim();
          const nameB = `${b.user?.first_name || ''} ${b.user?.last_name || ''}`.trim();
          return nameA.localeCompare(nameB);
        });
      default:
        return sorted;
    }
  };

  const loadConnectedDoctors = async () => {
    // EARLY RETURN: Don't proceed if role hasn't been checked yet
    if (!roleChecked || userRole === null) {
      console.log('⏳ Waiting for role check to complete...');
      return;
    }
    
    // EARLY RETURN: If user is a doctor, don't call the API at all
    if (userRole === 'doctor' || !isPatient) {
      console.log('🚫 Blocked loadConnectedDoctors - user is a doctor. Role:', userRole, 'isPatient:', isPatient);
      setConnectedDoctors([]);
      return;
    }
    
    // Double-check user role synchronously before making API call
    try {
      const currentUser = await authService.getCurrentUser();
      const currentRole = currentUser?.role;
      
      // If user is a doctor, don't call the API
      if (currentRole === 'doctor') {
        console.log('🚫 Blocked loadConnectedDoctors - verified doctor role:', currentRole);
        setConnectedDoctors([]);
        return;
      }
    } catch (error) {
      console.error('Failed to check user role:', error);
      // If we can't verify the role, don't make the API call
      setConnectedDoctors([]);
      return;
    }
    
    try {
      const response = await doctorConnectionService.getConnectedDoctors();
      if (response.status === 'success') {
        const doctors = response.data?.doctors || response.data || [];
        console.log('✅ Loaded connected doctors:', doctors.length);
        setConnectedDoctors(doctors);
        // Also reload pending requests to remove any that were accepted
        loadPendingRequests();
      }
    } catch (error) {
      // Silently fail - don't show error if user is a doctor or if it's a patient-only error
      const errorMessage = error?.message || error?.toString() || '';
      if (errorMessage.includes('Only patients') || 
          errorMessage.includes('Only patients can') ||
          userRole === 'doctor' || 
          !isPatient) {
        // Silently ignore - this is expected for doctors
        setConnectedDoctors([]);
        return;
      }
      // Only log unexpected errors
      if (isPatient && userRole !== 'doctor') {
        console.error('❌ Failed to get connected doctors:', error);
      }
      setConnectedDoctors([]);
    }
  };

  const loadPendingRequests = async () => {
    // EARLY RETURN: Don't proceed if role hasn't been checked yet
    if (!roleChecked || userRole === null) {
      console.log('⏳ Waiting for role check to complete...');
      return;
    }
    
    // EARLY RETURN: If user is a doctor, don't call the API at all
    if (userRole === 'doctor' || !isPatient) {
      console.log('🚫 Blocked loadPendingRequests - user is a doctor. Role:', userRole, 'isPatient:', isPatient);
      setPendingRequests([]);
      return;
    }
    
    // Double-check user role synchronously before making API call
    try {
      const currentUser = await authService.getCurrentUser();
      const currentRole = currentUser?.role;
      
      // If user is a doctor, don't call the API
      if (currentRole === 'doctor') {
        console.log('🚫 Blocked loadPendingRequests - verified doctor role:', currentRole);
        setPendingRequests([]);
        return;
      }
    } catch (error) {
      console.error('Failed to check user role:', error);
      // If we can't verify the role, don't make the API call
      setPendingRequests([]);
      return;
    }
    
    try {
      const response = await doctorConnectionService.getPendingRequests();
      if (response.status === 'success') {
        setPendingRequests(response.data?.requests || response.data || []);
      }
    } catch (error) {
      // Silently fail - don't show error if user is a doctor or if it's a patient-only error
      const errorMessage = error?.message || error?.toString() || '';
      if (errorMessage.includes('Only patients') || 
          errorMessage.includes('Only patients can') ||
          userRole === 'doctor' || 
          !isPatient) {
        // Silently ignore - this is expected for doctors
        setPendingRequests([]);
        return;
      }
      // Only log unexpected errors
      if (isPatient && userRole !== 'doctor') {
        console.error('❌ Failed to load pending requests:', error);
      }
      setPendingRequests([]);
    }
  };

  const handleConnect = async (doctor) => {
    console.log('🔗 handleConnect called:', { doctor: doctor?.user?.first_name, isPatient });
    
    // Verify user is a patient before allowing connection
    if (!isPatient) {
      Alert.alert(
        t('connectDoctor.error'),
        'Only patients can connect to doctors. This feature is not available for doctors.',
        [{ text: t('common.ok') }]
      );
      return;
    }
    
    if (!doctor) {
      console.error('❌ No doctor selected');
      return;
    }
    
    setSelectedDoctor(doctor);
    setShowConnectionModal(true);
    console.log('✅ Connection modal opened');
  };

  const sendConnectionRequest = async () => {
    if (!selectedDoctor) {
      console.error('❌ No doctor selected for connection');
      Alert.alert(t('connectDoctor.error'), 'No doctor selected');
      return;
    }

    // Double-check user is a patient
    if (!isPatient) {
      console.warn('⚠️ Non-patient trying to send connection request');
      Alert.alert(
        t('connectDoctor.error'),
        'Only patients can connect to doctors. This feature is not available for doctors.',
        [{ text: t('common.ok') }]
      );
      return;
    }

    // Check if already connected or has pending request
    const doctorId = selectedDoctor.user_id || selectedDoctor.user?.id;
    const isAlreadyConnected = (connectedDoctors || []).some(
      cd => cd.doctor_id === doctorId
    );
    const hasPendingRequest = (pendingRequests || []).some(
      pr => pr.doctor_id === doctorId
    );

    if (isAlreadyConnected) {
      Alert.alert(
        t('connectDoctor.error'),
        t('connectDoctor.alreadyConnectedMessage'),
        [{ text: t('common.ok') }]
      );
      setShowConnectionModal(false);
      return;
    }

    if (hasPendingRequest) {
      Alert.alert(
        t('connectDoctor.error'),
        t('connectDoctor.requestAlreadyPending'),
        [{ text: t('common.ok') }]
      );
      setShowConnectionModal(false);
      // Switch to pending tab to show the existing request
      setActiveTab('pending');
      return;
    }

    try {
      console.log('📤 Sending connection request to:', selectedDoctor.user?.first_name);
      setLoading(true);
      console.log('📤 Doctor ID:', doctorId);
      
      const response = await doctorConnectionService.sendRequest(
        doctorId,
        'patient', // Patients send requests to doctors
        connectionNotes,
        connectionPermissions
      );

      if (response.status === 'success') {
        Alert.alert(
          t('connectDoctor.success'),
          t('connectDoctor.requestSent'),
          [
            {
              text: t('common.ok'),
              onPress: () => {
                setShowConnectionModal(false);
                setConnectionNotes('');
                // Reload pending requests to show the new request
                loadPendingRequests();
                // Switch to pending tab to show the waiting request
                setActiveTab('pending');
              },
            },
          ]
        );
      }
    } catch (error) {
      // Handle specific error messages gracefully
      const errorMessage = error?.message || error?.toString() || '';
      
      if (errorMessage.includes('already exists') || 
          errorMessage.includes('Connection request already exists')) {
        // Don't log expected errors - just show user-friendly message
        Alert.alert(
          t('connectDoctor.info') || 'Info',
          t('connectDoctor.requestAlreadyPending') || 'A connection request to this doctor already exists.',
          [
            {
              text: t('common.ok'),
              onPress: () => {
                setShowConnectionModal(false);
                setConnectionNotes('');
                setActiveTab('pending');
                loadPendingRequests();
              },
            },
          ]
        );
      } else {
        // Log unexpected errors only
        console.error('Failed to send connection request:', error);
        Alert.alert(
          t('connectDoctor.error'),
          errorMessage || t('connectDoctor.failedToConnect')
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const handleViewDoctor = async (doctor) => {
    console.log('🔍 Viewing doctor:', doctor?.user?.first_name, doctor?.user?.last_name);
    
    // Re-check patient status when viewing doctor
    try {
      const user = await authService.getCurrentUser();
      const role = user?.role || 'user';
      const patientStatus = role === 'user' || role === 'patient' || !role || role === '';
      console.log('🔍 Current user role:', role, 'isPatient:', patientStatus);
      setIsPatient(patientStatus);
    } catch (error) {
      console.error('Failed to check role:', error);
    }
    
    console.log('🔍 isPatient:', isPatient);
    console.log('🔍 userRole:', userRole);
    console.log('🔍 connectedDoctors:', connectedDoctors);
    console.log('🔍 pendingRequests:', pendingRequests);
    console.log('🔍 Doctor ID:', doctor?.user_id || doctor?.user?.id);
    
    setSelectedDoctor(doctor);
    setShowDoctorDetail(true);
  };

  const handleAcceptRequest = async (requestId) => {
    try {
      const response = await doctorConnectionService.acceptRequest(requestId);
      if (response.status === 'success') {
        Alert.alert(t('connectDoctor.success'), t('connectDoctor.requestAccepted'));
        loadPendingRequests();
        loadConnectedDoctors();
      }
    } catch (error) {
      Alert.alert(t('connectDoctor.error'), error.message || t('connectDoctor.failedToAccept'));
    }
  };

  const handleDeclineRequest = async (requestId) => {
    Alert.alert(
      t('connectDoctor.declineRequest'),
      t('connectDoctor.declineConfirm'),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('connectDoctor.decline'),
          style: 'destructive',
          onPress: async () => {
            try {
              const response = await doctorConnectionService.declineRequest(requestId);
              if (response.status === 'success') {
                loadPendingRequests();
              }
            } catch (error) {
              Alert.alert(t('connectDoctor.error'), error.message || t('connectDoctor.failedToDecline'));
            }
          },
        },
      ]
    );
  };

  const toggleSpecialization = (specId) => {
    setSelectedSpecializations(prev => 
      prev.includes(specId)
        ? prev.filter(id => id !== specId)
        : [...prev, specId]
    );
  };

  const clearAllFilters = () => {
    setSelectedSpecializations([]);
    setLocationFilter('');
    setSelectedCity('');
    setOnlineOnly(false);
    setMinExperience('');
    setMaxFee('');
    setSelectedLanguages([]);
    setSortBy('relevance');
    setSearchQuery('');
  };

  const toggleLanguage = (language) => {
    setSelectedLanguages(prev => 
      prev.includes(language)
        ? prev.filter(l => l !== language)
        : [...prev, language]
    );
  };

  const renderDoctorCard = (doctor, isConnected = false, isPending = false) => {
    // Handle both direct doctor object and doctor profile structure
    const doctorUser = doctor.user || {};
    const specializations = Array.isArray(doctor.specialization) 
      ? doctor.specialization 
      : (typeof doctor.specialization === 'string' ? JSON.parse(doctor.specialization || '[]') : []);
    const connected = connectedDoctors || [];
    const pending = pendingRequests || [];
    
    const doctorUserId = doctor.user_id || doctor.user?.id || doctor.id;
    
    const isAlreadyConnected = connected.some(
      cd => cd.doctor_id === doctorUserId
    );
    const hasPendingRequest = pending.some(
      pr => pr.doctor_id === doctorUserId
    );
    
    // Check verification status
    const isVerified = doctor.verification_status === 'verified';

    return (
      <Pressable
        key={doctor.id}
        onPress={() => handleViewDoctor(doctor)}
        style={({ pressed }) => [
          {
            backgroundColor: '#ffffff',
            borderRadius: 20,
            padding: 20,
            marginBottom: 16,
            borderWidth: 1.5,
            borderColor: isConnected ? '#10b981' : hasPendingRequest ? '#f59e0b' : '#e2e8f0',
            overflow: 'hidden',
            position: 'relative',
          },
          shadowStyle('#000', 4, 0.08, 12, 4),
          { transform: [{ scale: pressed ? 0.99 : 1 }] },
        ]}
      >
        {/* Modern Status Gradient Bar */}
        {(isConnected || hasPendingRequest) && (
          <LinearGradient
            colors={isConnected ? ['#10b981', '#059669'] : ['#f59e0b', '#d97706']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={{
              height: 5,
              width: '100%',
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
            }}
          />
        )}

        {/* Decorative Background Pattern */}
        <View style={{
          position: 'absolute',
          top: -50,
          right: -50,
          width: 200,
          height: 200,
          borderRadius: 100,
          backgroundColor: hexToRgba(isConnected ? '#10b981' : '#6366f1', 0.05),
        }} />

        <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'flex-start', position: 'relative', zIndex: 1 }}>
          {/* Modern Doctor Avatar with Gradient Border */}
          <LinearGradient
            colors={isConnected ? ['#10b981', '#059669'] : ['#6366f1', '#4f46e5']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{
              width: 88,
              height: 88,
              borderRadius: 44,
              padding: 4,
              marginRight: isRTL ? 0 : 18,
              marginLeft: isRTL ? 18 : 0,
            }}
          >
            <View
              style={{
                width: 80,
                height: 80,
                borderRadius: 40,
                backgroundColor: '#ffffff',
                alignItems: 'center',
                justifyContent: 'center',
                overflow: 'hidden',
              }}
            >
              {doctorUser.profile_picture ? (
                <Image
                  source={{ uri: doctorUser.profile_picture }}
                  style={{ width: 80, height: 80 }}
                />
              ) : (
                <LinearGradient
                  colors={['#e0e7ff', '#c7d2fe']}
                  style={{ width: 80, height: 80, alignItems: 'center', justifyContent: 'center' }}
                >
                  <MaterialIcons name="person" size={42} color="#6366f1" />
                </LinearGradient>
              )}
            </View>
          </LinearGradient>

          {/* Modern Doctor Info Section */}
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 }}>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', marginBottom: 6 }}>
                  <Text style={{
                    fontSize: 22,
                    fontWeight: '900',
                    color: '#1e293b',
                    textAlign: isRTL ? 'right' : 'left',
                    letterSpacing: -0.5,
                  }}>
                    {doctorUser.first_name} {doctorUser.last_name}
                  </Text>
                  {isVerified && (
                    <View style={{
                      marginLeft: isRTL ? 0 : 8,
                      marginRight: isRTL ? 8 : 0,
                      width: 20,
                      height: 20,
                      borderRadius: 10,
                      backgroundColor: '#10b981',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}>
                      <MaterialIcons name="verified" size={14} color="#ffffff" />
                    </View>
                  )}
                </View>
                {doctor.license_number && (
                  <View style={{
                    flexDirection: isRTL ? 'row-reverse' : 'row',
                    alignItems: 'center',
                    marginTop: 4,
                  }}>
                    <MaterialIcons name="badge" size={14} color="#64748b" style={{ marginRight: isRTL ? 0 : 6, marginLeft: isRTL ? 6 : 0 }} />
                    <Text style={{ fontSize: 12, color: '#64748b', fontWeight: '600', textAlign: isRTL ? 'right' : 'left' }}>
                      {t('connectDoctor.license')}: {doctor.license_number}
                    </Text>
                  </View>
                )}
              </View>
              
              {/* Modern Status Badge */}
              {isConnected && (
                <LinearGradient
                  colors={['#10b981', '#059669']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={{
                    paddingHorizontal: 14,
                    paddingVertical: 8,
                    borderRadius: 20,
                    flexDirection: isRTL ? 'row-reverse' : 'row',
                    alignItems: 'center',
                  }}
                >
                  <MaterialIcons name="check-circle" size={16} color="#ffffff" style={{ marginRight: isRTL ? 0 : 6, marginLeft: isRTL ? 6 : 0 }} />
                  <Text style={{ fontSize: 12, fontWeight: '800', color: '#ffffff', letterSpacing: 0.5 }}>
                    {t('connectDoctor.approved')}
                  </Text>
                </LinearGradient>
              )}
              {hasPendingRequest && !isConnected && (
                <LinearGradient
                  colors={['#f59e0b', '#d97706']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={{
                    paddingHorizontal: 14,
                    paddingVertical: 8,
                    borderRadius: 20,
                  }}
                >
                  <Text style={{ fontSize: 12, fontWeight: '800', color: '#ffffff', letterSpacing: 0.5 }}>
                    {t('connectDoctor.pending')}
                  </Text>
                </LinearGradient>
              )}
              {!isVerified && !isConnected && !hasPendingRequest && (
                <View style={{
                  backgroundColor: '#fef3c7',
                  paddingHorizontal: 14,
                  paddingVertical: 8,
                  borderRadius: 20,
                  borderWidth: 2,
                  borderColor: '#fde68a',
                }}>
                  <Text style={{ fontSize: 12, fontWeight: '800', color: '#92400e', letterSpacing: 0.5 }}>
                    {t('connectDoctor.pendingVerification')}
                  </Text>
                </View>
              )}
            </View>

            {/* Modern Specializations - Enhanced Chips */}
            {specializations.length > 0 && (
              <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', flexWrap: 'wrap', gap: 10, marginBottom: 16 }}>
                {specializations.slice(0, 4).map((spec, idx) => {
                  const specData = SPECIALIZATIONS.find(s => s.id === spec) || { name: spec, color: '#6366f1', icon: 'medical-services' };
                  return (
                    <LinearGradient
                      key={idx}
                      colors={[specData.color, hexToRgba(specData.color, 0.8)]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={{
                        paddingHorizontal: 14,
                        paddingVertical: 8,
                        borderRadius: 16,
                        flexDirection: isRTL ? 'row-reverse' : 'row',
                        alignItems: 'center',
                        borderWidth: 2,
                        borderColor: 'rgba(255, 255, 255, 0.3)',
                      }}
                    >
                      <View style={{
                        width: 24,
                        height: 24,
                        borderRadius: 12,
                        backgroundColor: 'rgba(255, 255, 255, 0.25)',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginRight: isRTL ? 0 : 8,
                        marginLeft: isRTL ? 8 : 0,
                      }}>
                        <MaterialIcons name={specData.icon} size={14} color="#ffffff" />
                      </View>
                      <Text style={{ fontSize: 12, fontWeight: '800', color: '#ffffff', letterSpacing: 0.3 }}>
                        {specData.name}
                      </Text>
                    </LinearGradient>
                  );
                })}
                {specializations.length > 4 && (
                  <View style={{
                    backgroundColor: '#f1f5f9',
                    paddingHorizontal: 16,
                    paddingVertical: 8,
                    borderRadius: 16,
                    borderWidth: 2,
                    borderColor: '#e2e8f0',
                    flexDirection: isRTL ? 'row-reverse' : 'row',
                    alignItems: 'center',
                  }}>
                    <Text style={{ fontSize: 12, fontWeight: '800', color: '#64748b', letterSpacing: 0.3 }}>
                      +{specializations.length - 4} More
                    </Text>
                  </View>
                )}
              </View>
            )}

            {/* Modern Key Info Grid with Gradient Backgrounds */}
            <View style={{ 
              backgroundColor: '#f8fafc',
              borderRadius: 20,
              padding: 16,
              marginBottom: 16,
              borderWidth: 1,
              borderColor: '#e2e8f0',
            }}>
              {doctor.years_of_experience && (
                <View style={{
                  flexDirection: isRTL ? 'row-reverse' : 'row',
                  alignItems: 'center',
                  marginBottom: 12,
                  paddingVertical: 10,
                  paddingHorizontal: 12,
                  backgroundColor: '#ffffff',
                  borderRadius: 14,
                  borderWidth: 1,
                  borderColor: '#e2e8f0',
                }}>
                  <LinearGradient
                    colors={['#6366f1', '#4f46e5']}
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 20,
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginRight: isRTL ? 0 : 12,
                      marginLeft: isRTL ? 12 : 0,
                    }}
                  >
                    <MaterialIcons name="work" size={20} color="#ffffff" />
                  </LinearGradient>
                  <Text style={{ fontSize: 14, fontWeight: '700', color: '#1e293b', flex: 1, textAlign: isRTL ? 'right' : 'left' }}>
                    {doctor.years_of_experience} {t('connectDoctor.yearsExperience')}
                  </Text>
                </View>
              )}

              {doctor.clinic_name && (
                <View style={{
                  flexDirection: isRTL ? 'row-reverse' : 'row',
                  alignItems: 'center',
                  marginBottom: 12,
                  paddingVertical: 10,
                  paddingHorizontal: 12,
                  backgroundColor: '#ffffff',
                  borderRadius: 14,
                  borderWidth: 1,
                  borderColor: '#e2e8f0',
                }}>
                  <LinearGradient
                    colors={['#8b5cf6', '#7c3aed']}
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 20,
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginRight: isRTL ? 0 : 12,
                      marginLeft: isRTL ? 12 : 0,
                    }}
                  >
                    <MaterialIcons name="business" size={20} color="#ffffff" />
                  </LinearGradient>
                  <Text style={{ fontSize: 14, fontWeight: '700', color: '#1e293b', flex: 1, textAlign: isRTL ? 'right' : 'left' }} numberOfLines={1}>
                    {doctor.clinic_name}
                  </Text>
                </View>
              )}

              {(doctor.clinic_address || doctor.city) && (
                <View style={{
                  flexDirection: isRTL ? 'row-reverse' : 'row',
                  alignItems: 'flex-start',
                  marginBottom: 12,
                  paddingVertical: 10,
                  paddingHorizontal: 12,
                  backgroundColor: '#ffffff',
                  borderRadius: 14,
                  borderWidth: 1,
                  borderColor: '#e2e8f0',
                }}>
                  <LinearGradient
                    colors={['#06b6d4', '#0891b2']}
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 20,
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginRight: isRTL ? 0 : 12,
                      marginLeft: isRTL ? 12 : 0,
                    }}
                  >
                    <MaterialIcons name="location-on" size={20} color="#ffffff" />
                  </LinearGradient>
                  <Text style={{ fontSize: 13, color: '#64748b', flex: 1, textAlign: isRTL ? 'right' : 'left', lineHeight: 20 }} numberOfLines={2}>
                    {doctor.clinic_address || `${doctor.city || ''}${doctor.area ? ', ' + doctor.area : ''}`.trim() || 'Location not specified'}
                  </Text>
                </View>
              )}
              
              {doctor.works_online && (
                <View style={{
                  flexDirection: isRTL ? 'row-reverse' : 'row',
                  alignItems: 'center',
                  paddingVertical: 10,
                  paddingHorizontal: 12,
                  backgroundColor: '#ffffff',
                  borderRadius: 14,
                  borderWidth: 1,
                  borderColor: '#d1fae5',
                }}>
                  <LinearGradient
                    colors={['#10b981', '#059669']}
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 20,
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginRight: isRTL ? 0 : 12,
                      marginLeft: isRTL ? 12 : 0,
                    }}
                  >
                    <MaterialIcons name="videocam" size={20} color="#ffffff" />
                  </LinearGradient>
                  <Text style={{ fontSize: 14, fontWeight: '700', color: '#10b981', textAlign: isRTL ? 'right' : 'left' }}>
                    {t('connectDoctor.onlineConsultations')}
                  </Text>
                </View>
              )}

              {/* Modern Work Schedule Display */}
              {isConnected && doctor.work_schedule && (
                <View style={{
                  flexDirection: isRTL ? 'row-reverse' : 'row',
                  alignItems: 'flex-start',
                  marginTop: 12,
                  paddingVertical: 10,
                  paddingHorizontal: 12,
                  backgroundColor: '#ffffff',
                  borderRadius: 14,
                  borderWidth: 1,
                  borderColor: '#fef3c7',
                }}>
                  <LinearGradient
                    colors={['#f59e0b', '#d97706']}
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 20,
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginRight: isRTL ? 0 : 12,
                      marginLeft: isRTL ? 12 : 0,
                    }}
                  >
                    <MaterialIcons name="schedule" size={20} color="#ffffff" />
                  </LinearGradient>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 13, fontWeight: '800', color: '#1e293b', marginBottom: 6, textAlign: isRTL ? 'right' : 'left' }}>
                      {t('doctor.availability')}:
                    </Text>
                    {Object.entries(doctor.work_schedule || {}).filter(([_, day]) => day.available).slice(0, 3).map(([day, schedule]) => (
                      <View key={day} style={{
                        flexDirection: isRTL ? 'row-reverse' : 'row',
                        alignItems: 'center',
                        marginBottom: 4,
                      }}>
                        <View style={{
                          width: 6,
                          height: 6,
                          borderRadius: 3,
                          backgroundColor: '#f59e0b',
                          marginRight: isRTL ? 0 : 8,
                          marginLeft: isRTL ? 8 : 0,
                        }} />
                        <Text style={{ fontSize: 12, color: '#64748b', fontWeight: '600', textAlign: isRTL ? 'right' : 'left' }}>
                          {day.charAt(0).toUpperCase() + day.slice(1)}: {schedule.start} - {schedule.end}
                        </Text>
                      </View>
                    ))}
                    {Object.entries(doctor.work_schedule || {}).filter(([_, day]) => day.available).length > 3 && (
                      <Text style={{ fontSize: 12, color: '#6366f1', textAlign: isRTL ? 'right' : 'left', marginTop: 4, fontWeight: '700' }}>
                        {t('doctor.viewFullSchedule')} →
                      </Text>
                    )}
                  </View>
                </View>
              )}

              {doctor.consultation_fee && (
                <View style={{
                  flexDirection: isRTL ? 'row-reverse' : 'row',
                  alignItems: 'center',
                  paddingVertical: 10,
                  paddingHorizontal: 12,
                  backgroundColor: '#ffffff',
                  borderRadius: 14,
                  borderWidth: 1,
                  borderColor: '#d1fae5',
                  marginTop: 12,
                }}>
                  <LinearGradient
                    colors={['#10b981', '#059669']}
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 20,
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginRight: isRTL ? 0 : 12,
                      marginLeft: isRTL ? 12 : 0,
                    }}
                  >
                    <MaterialIcons name="attach-money" size={20} color="#ffffff" />
                  </LinearGradient>
                  <Text style={{ fontSize: 15, fontWeight: '800', color: '#10b981', textAlign: isRTL ? 'right' : 'left' }}>
                    {parseFloat(doctor.consultation_fee).toFixed(0)} {t('connectDoctor.currency')}
                  </Text>
                </View>
              )}
            </View>

            {/* Clean Action Buttons */}
            {isConnected ? (
              // Connected - Show action buttons
              <View style={{ marginTop: 20 }}>
                <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', gap: 12, flexWrap: 'wrap' }}>
                  <Pressable
                    onPress={() => router.push(`/(tabs)/patient-messages?doctorId=${doctorUserId}`)}
                    style={({ pressed }) => [
                      {
                        flex: 1,
                        minWidth: '48%',
                        backgroundColor: '#ffffff',
                        paddingVertical: 16,
                        paddingHorizontal: 20,
                        borderRadius: 12,
                        alignItems: 'center',
                        justifyContent: 'center',
                        borderWidth: 1.5,
                        borderColor: '#06b6d4',
                      },
                      { 
                        opacity: pressed ? 0.8 : 1,
                        transform: [{ scale: pressed ? 0.98 : 1 }] 
                      },
                    ]}
                  >
                    <MaterialIcons name="message" size={22} color="#06b6d4" style={{ marginBottom: 6 }} />
                    <Text style={{ fontSize: 14, fontWeight: '700', color: '#06b6d4' }}>
                      {t('doctor.chat')}
                    </Text>
                  </Pressable>
                  
                  <Pressable
                    onPress={() => router.push(`/(tabs)/patient-prescriptions?doctorId=${doctorUserId}`)}
                    style={({ pressed }) => [
                      {
                        flex: 1,
                        minWidth: '48%',
                        backgroundColor: '#ffffff',
                        paddingVertical: 16,
                        paddingHorizontal: 20,
                        borderRadius: 12,
                        alignItems: 'center',
                        justifyContent: 'center',
                        borderWidth: 1.5,
                        borderColor: '#8b5cf6',
                      },
                      { 
                        opacity: pressed ? 0.8 : 1,
                        transform: [{ scale: pressed ? 0.98 : 1 }] 
                      },
                    ]}
                  >
                    <MaterialIcons name="description" size={22} color="#8b5cf6" style={{ marginBottom: 6 }} />
                    <Text style={{ fontSize: 14, fontWeight: '700', color: '#8b5cf6' }}>
                      {t('doctor.prescriptions')}
                    </Text>
                  </Pressable>
                </View>
                
                <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', gap: 12, flexWrap: 'wrap', marginTop: 12 }}>
                  {!doctor.works_online && doctor.clinic_name && (
                    <Pressable
                      onPress={() => router.push(`/(tabs)/book-appointment?doctorId=${doctorUserId}`)}
                      style={({ pressed }) => [
                        {
                          flex: 1,
                          minWidth: '48%',
                          backgroundColor: '#ffffff',
                          paddingVertical: 16,
                          paddingHorizontal: 20,
                          borderRadius: 12,
                          alignItems: 'center',
                          justifyContent: 'center',
                          borderWidth: 1.5,
                          borderColor: '#10b981',
                        },
                        { 
                          opacity: pressed ? 0.8 : 1,
                          transform: [{ scale: pressed ? 0.98 : 1 }] 
                        },
                      ]}
                    >
                      <MaterialIcons name="event" size={22} color="#10b981" style={{ marginBottom: 6 }} />
                      <Text style={{ fontSize: 14, fontWeight: '700', color: '#10b981' }}>
                        {t('doctor.bookAppointment')}
                      </Text>
                    </Pressable>
                  )}
                  
                  <Pressable
                    onPress={() => handleViewDoctor(doctor)}
                    style={({ pressed }) => [
                      {
                        flex: 1,
                        minWidth: !doctor.works_online && doctor.clinic_name ? '48%' : '100%',
                        backgroundColor: '#f8fafc',
                        paddingVertical: 16,
                        paddingHorizontal: 20,
                        borderRadius: 12,
                        alignItems: 'center',
                        justifyContent: 'center',
                        borderWidth: 1.5,
                        borderColor: '#e2e8f0',
                      },
                      { 
                        opacity: pressed ? 0.8 : 1,
                        transform: [{ scale: pressed ? 0.98 : 1 }] 
                      },
                    ]}
                  >
                    <MaterialIcons name="visibility" size={22} color="#64748b" style={{ marginBottom: 6 }} />
                    <Text style={{ fontSize: 14, fontWeight: '700', color: '#64748b' }}>
                      {t('connectDoctor.viewDetails')}
                    </Text>
                  </Pressable>
                </View>
              </View>
            ) : (
              // Not connected - Show connect button
              <View style={{ marginTop: 20, flexDirection: isRTL ? 'row-reverse' : 'row', gap: 12 }}>
                <Pressable
                  onPress={() => handleViewDoctor(doctor)}
                  style={({ pressed }) => [
                    {
                      flex: 1,
                      backgroundColor: '#f8fafc',
                      paddingVertical: 16,
                      paddingHorizontal: 20,
                      borderRadius: 12,
                      alignItems: 'center',
                      justifyContent: 'center',
                      borderWidth: 1.5,
                      borderColor: '#e2e8f0',
                    },
                    { 
                      opacity: pressed ? 0.8 : 1,
                      transform: [{ scale: pressed ? 0.98 : 1 }] 
                    },
                  ]}
                >
                  <MaterialIcons name="visibility" size={22} color="#64748b" style={{ marginBottom: 6 }} />
                  <Text style={{ fontSize: 14, fontWeight: '700', color: '#64748b' }}>
                    {t('connectDoctor.viewDetails')}
                  </Text>
                </Pressable>
                
                {!isAlreadyConnected && !hasPendingRequest && isPatient && (
                  <Pressable
                    onPress={() => {
                      if (!isPatient) {
                        Alert.alert(
                          t('connectDoctor.error'),
                          'Only patients can connect to doctors.',
                          [{ text: t('common.ok') }]
                        );
                        return;
                      }
                      handleConnect(doctor);
                    }}
                    style={({ pressed }) => [
                      {
                        flex: 1,
                        backgroundColor: '#6366f1',
                        paddingVertical: 16,
                        paddingHorizontal: 20,
                        borderRadius: 12,
                        alignItems: 'center',
                        justifyContent: 'center',
                        borderWidth: 1.5,
                        borderColor: '#6366f1',
                      },
                      { 
                        opacity: pressed ? 0.9 : 1,
                        transform: [{ scale: pressed ? 0.98 : 1 }] 
                      },
                    ]}
                  >
                    <MaterialIcons name="person-add" size={22} color="#ffffff" style={{ marginBottom: 6 }} />
                    <Text style={{ fontSize: 14, fontWeight: '700', color: '#ffffff' }}>
                      {t('connectDoctor.quickConnect')}
                    </Text>
                  </Pressable>
                )}
              </View>
            )}
          </View>
        </View>
      </Pressable>
    );
  };

  const renderSearchTab = () => {
    const activeFiltersCount = selectedSpecializations.length + (selectedCity ? 1 : 0) + (onlineOnly ? 1 : 0) + (minExperience ? 1 : 0) + (maxFee ? 1 : 0);
    const selectedSortOption = SORT_OPTIONS.find(opt => opt.id === sortBy);

    return (
      <View>
        {/* Search Bar */}
        <SearchBar
          placeholder={t('connectDoctor.searchPlaceholder')}
          value={searchQuery}
          onChangeText={setSearchQuery}
          onSearch={(value) => {
            setDebouncedSearchQuery(value);
            searchDoctors(1);
          }}
          isRTL={isRTL}
          debounceMs={400}
        />

        {/* Action Chips Toolbar */}
        <ActionChipsToolbar
          onSortPress={() => setShowSortModal(true)}
          onFilterPress={() => setShowSpecialtyFilter(true)}
          onLocationPress={() => setShowCityModal(true)}
          onlineOnly={onlineOnly}
          onOnlineToggle={setOnlineOnly}
          filterCount={activeFiltersCount}
          sortLabel={selectedSortOption?.label || 'Sort'}
          locationLabel={selectedCity || t('connectDoctor.locationPlaceholder')}
          onClearPress={clearAllFilters}
          clearLabel={t('connectDoctor.clearFilters') || 'Reset'}
          isRTL={isRTL}
        />

        {/* Active Filters Section */}
        {selectedSpecializations.length > 0 && (
          <View style={{ 
            marginBottom: 20,
            paddingHorizontal: 16,
          }}>
            <View style={{ 
              flexDirection: isRTL ? 'row-reverse' : 'row', 
              flexWrap: 'wrap', 
              gap: 10, 
              paddingVertical: 14,
              paddingHorizontal: 16,
              backgroundColor: '#f8fafc',
              borderRadius: 18,
              borderWidth: 1.5,
              borderColor: '#e2e8f0',
            }}>
              <View style={{
                flexDirection: isRTL ? 'row-reverse' : 'row',
                alignItems: 'center',
                width: '100%',
                marginBottom: 8,
              }}>
                <MaterialIcons name="filter-list" size={16} color="#6366f1" style={{ marginRight: isRTL ? 0 : 6, marginLeft: isRTL ? 6 : 0 }} />
                <Text style={{
                  fontSize: 12,
                  fontWeight: '800',
                  color: '#6366f1',
                  letterSpacing: 0.3,
                }}>
                  Active Filters:
                </Text>
              </View>
              {selectedSpecializations.map((specId) => {
                const spec = SPECIALIZATIONS.find(s => s.id === specId);
                if (!spec) return null;
                return (
                  <Pressable
                    key={specId}
                    onPress={() => toggleSpecialization(specId)}
                    style={({ pressed }) => [
                      {
                        flexDirection: isRTL ? 'row-reverse' : 'row',
                        alignItems: 'center',
                        paddingHorizontal: 12,
                        paddingVertical: 8,
                        borderRadius: 16,
                        gap: 6,
                      },
                      shadowStyle(spec.color, 3, 0.15, 10, 2),
                      { transform: [{ scale: pressed ? 0.96 : 1 }] },
                    ]}
                  >
                    <LinearGradient
                      colors={[spec.color, hexToRgba(spec.color, 0.85)]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={{
                        paddingHorizontal: 12,
                        paddingVertical: 8,
                        borderRadius: 16,
                        flexDirection: isRTL ? 'row-reverse' : 'row',
                        alignItems: 'center',
                        borderWidth: 1.5,
                        borderColor: 'rgba(255, 255, 255, 0.4)',
                        gap: 6,
                      }}
                    >
                      <MaterialIcons name={spec.icon} size={14} color="#ffffff" />
                      <Text style={{ fontSize: 12, fontWeight: '800', color: '#ffffff', letterSpacing: 0.2 }} numberOfLines={1}>
                        {spec.name}
                      </Text>
                      <MaterialIcons name="close" size={14} color="#ffffff" />
                    </LinearGradient>
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}

        {/* Results */}
        {loading && doctors.length === 0 ? (
          <View style={{ alignItems: 'center', paddingVertical: 80 }}>
            <ActivityIndicator size="large" color="#6366f1" />
            <Text style={{ marginTop: 20, color: '#64748b', fontSize: 16, fontWeight: '700' }}>
              {t('connectDoctor.searching')}
            </Text>
          </View>
        ) : doctors.length === 0 ? (
          <EmptyState
            icon="search-off"
            title={t('connectDoctor.noDoctorsFound')}
            message="Try adjusting your filters or search terms"
            actionLabel={(selectedSpecializations.length > 0 || locationFilter || selectedCity || onlineOnly || minExperience || maxFee || selectedLanguages.length > 0) ? t('connectDoctor.clearFilters') : null}
            onAction={(selectedSpecializations.length > 0 || locationFilter || selectedCity || onlineOnly || minExperience || maxFee || selectedLanguages.length > 0) ? clearAllFilters : null}
            isRTL={isRTL}
          />
        ) : (
          <>
            {/* Results Count */}
            {doctors.length > 0 && (
              <View style={{ 
                marginBottom: 20,
                marginTop: 4,
                paddingHorizontal: 16,
              }}>
                <View style={{ 
                  flexDirection: isRTL ? 'row-reverse' : 'row', 
                  alignItems: 'center',
                  backgroundColor: '#f0f9ff',
                  paddingVertical: 12,
                  paddingHorizontal: 16,
                  borderRadius: 16,
                  borderWidth: 1.5,
                  borderColor: '#bae6fd',
                }}>
                  <MaterialIcons name="search" size={18} color="#0284c7" style={{ marginRight: isRTL ? 0 : 10, marginLeft: isRTL ? 10 : 0 }} />
                  <Text style={{ fontSize: 14, fontWeight: '700', color: '#0284c7', textAlign: isRTL ? 'right' : 'left' }}>
                    {t('connectDoctor.showing')} <Text style={{ color: '#6366f1', fontWeight: '900' }}>{doctors.length}</Text> {t('connectDoctor.of')} {pagination?.total || doctors.length} {t('connectDoctor.doctors')}
                  </Text>
                </View>
              </View>
            )}

            {/* Doctor Cards */}
            {doctors.map((doctor) => {
              const doctorUserId = doctor.user_id || doctor.user?.id || doctor.id;
              const connected = connectedDoctors || [];
              const pending = pendingRequests || [];
              const isAlreadyConnected = connected.some(cd => cd.doctor_id === doctorUserId);
              const hasPendingRequest = pending.some(pr => pr.doctor_id === doctorUserId);

              return (
                <DoctorCard
                  key={doctor.id}
                  doctor={doctor}
                  isConnected={isAlreadyConnected}
                  isPending={hasPendingRequest}
                  onPress={() => handleViewDoctor(doctor)}
                  onConnect={() => handleConnect(doctor)}
                  onChat={() => router.push(`/(tabs)/patient-messages?doctorId=${doctorUserId}`)}
                  onBookAppointment={() => router.push(`/(tabs)/book-appointment?doctorId=${doctorUserId}`)}
                  isRTL={isRTL}
                  t={t}
                />
              );
            })}
          
          {/* Modern Load More Button */}
          {pagination && pagination.current_page < pagination.last_page && (
            <Pressable
              onPress={() => searchDoctors(pagination.current_page + 1)}
              disabled={loading}
              style={({ pressed }) => [
                {
                  backgroundColor: '#ffffff',
                  paddingVertical: 18,
                  paddingHorizontal: 24,
                  borderRadius: 20,
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginTop: 12,
                  borderWidth: 2,
                  borderColor: '#6366f1',
                },
                shadowStyle('#6366f1', 6, 0.2, 16, 4),
                { 
                  opacity: loading ? 0.6 : 1,
                  transform: [{ scale: pressed ? 0.97 : 1 }],
                },
              ]}
            >
              {loading ? (
                <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center' }}>
                  <ActivityIndicator size="small" color="#6366f1" />
                  <Text style={{ fontSize: 15, fontWeight: '800', color: '#6366f1', marginLeft: isRTL ? 0 : 12, marginRight: isRTL ? 12 : 0, letterSpacing: 0.3 }}>
                    {t('common.loading')}
                  </Text>
                </View>
              ) : (
                <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center' }}>
                  <Text style={{ fontSize: 15, fontWeight: '800', color: '#6366f1', letterSpacing: 0.3 }}>
                    {t('common.loadMore')}
                  </Text>
                  <MaterialIcons name="expand-more" size={24} color="#6366f1" style={{ marginLeft: isRTL ? 0 : 8, marginRight: isRTL ? 8 : 0 }} />
                </View>
              )}
            </Pressable>
          )}
        </>
      )}
    </View>
  );
  };

  const renderConnectedTab = () => {
    const connected = connectedDoctors || [];
    
    return (
      <View>
        {connected.length === 0 ? (
          <EmptyState
            icon="people-outline"
            title={t('connectDoctor.noConnectedDoctors')}
            message="Start connecting with doctors to manage your health"
            actionLabel={t('connectDoctor.findDoctors')}
            onAction={() => setActiveTab('search')}
            isRTL={isRTL}
          />
        ) : (
          connected.map((connection) => {
            const doctor = connection.doctor || {};
            const doctorProfile = doctor.doctorProfile || {};
            const doctorData = {
              ...doctorProfile,
              user_id: doctor.id,
              user: doctor,
            };
            const doctorUserId = doctorData.user_id || doctor.id;

            return (
              <DoctorCard
                key={doctorData.id || doctor.id}
                doctor={doctorData}
                isConnected={true}
                onPress={() => handleViewDoctor(doctorData)}
                onChat={() => router.push(`/(tabs)/patient-messages?doctorId=${doctorUserId}`)}
                onBookAppointment={() => router.push(`/(tabs)/book-appointment?doctorId=${doctorUserId}`)}
                isRTL={isRTL}
                t={t}
              />
            );
          })
        )}
      </View>
    );
  };

  const getTimeAgo = (dateString) => {
    if (!dateString) return '';
    const now = new Date();
    const date = new Date(dateString);
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);
    
    if (diffMins < 1) return t('connectDoctor.justNow') || 'Just now';
    if (diffMins < 60) return `${diffMins} ${t('connectDoctor.minutesAgo') || 'min ago'}`;
    if (diffHours < 24) return `${diffHours} ${t('connectDoctor.hoursAgo') || 'hours ago'}`;
    return `${diffDays} ${t('connectDoctor.daysAgo') || 'days ago'}`;
  };

  const renderPendingTab = () => {
    const requests = pendingRequests || [];
    
    return (
      <View style={{ paddingBottom: 20 }}>
        {requests.length === 0 ? (
          /* Empty State - Premium Design */
          <View style={{ alignItems: 'center', paddingVertical: 60, paddingHorizontal: 24 }}>
            <LinearGradient
              colors={['#fef3c7', '#fde68a']}
              style={{
                width: 140,
                height: 140,
                borderRadius: 70,
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 28,
                ...shadowStyle('#f59e0b', 12, 0.25, 20, 10),
              }}
            >
              <View style={{
                width: 100,
                height: 100,
                borderRadius: 50,
                backgroundColor: '#ffffff',
                alignItems: 'center',
                justifyContent: 'center',
                borderWidth: 3,
                borderColor: 'rgba(245,158,11,0.2)',
              }}>
                <MaterialIcons name="hourglass-empty" size={48} color="#f59e0b" />
              </View>
            </LinearGradient>
            <Text style={{ 
              fontSize: 22, 
              fontWeight: '900', 
              color: '#1e293b', 
              marginBottom: 12, 
              textAlign: 'center',
              letterSpacing: 0.3,
            }}>
              {t('connectDoctor.noPendingRequests') || 'No Pending Requests'}
            </Text>
            <Text style={{ 
              fontSize: 15, 
              color: '#64748b', 
              textAlign: 'center', 
              marginBottom: 28,
              lineHeight: 22,
              paddingHorizontal: 20,
            }}>
              {t('connectDoctor.noPendingDesc') || 'When you send connection requests to doctors, they will appear here while waiting for approval.'}
            </Text>
            <Pressable
              onPress={() => setActiveTab('search')}
              style={({ pressed }) => ({
                opacity: pressed ? 0.9 : 1,
                transform: [{ scale: pressed ? 0.98 : 1 }],
              })}
            >
              <LinearGradient
                colors={['#6366f1', '#4f46e5']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={{
                  paddingHorizontal: 32,
                  paddingVertical: 16,
                  borderRadius: 14,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 10,
                  ...shadowStyle('#6366f1', 8, 0.3, 12, 6),
                }}
              >
                <MaterialIcons name="search" size={20} color="#ffffff" />
                <Text style={{ fontSize: 16, fontWeight: '800', color: '#ffffff', letterSpacing: 0.3 }}>
                  {t('connectDoctor.findDoctors') || 'Find Doctors'}
                </Text>
              </LinearGradient>
            </Pressable>
          </View>
        ) : (
          <>
            {/* Header Stats Card */}
            <View style={{
              marginHorizontal: 16,
              marginBottom: 20,
              borderRadius: 20,
              overflow: 'hidden',
              ...shadowStyle('#f59e0b', 8, 0.15, 16, 6),
            }}>
              <LinearGradient
                colors={['#fef3c7', '#fde68a', '#fcd34d']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={{ padding: 20 }}
              >
                <View style={{ 
                  flexDirection: isRTL ? 'row-reverse' : 'row', 
                  alignItems: 'center',
                  gap: 16,
                }}>
                  <View style={{
                    width: 56,
                    height: 56,
                    borderRadius: 28,
                    backgroundColor: 'rgba(255,255,255,0.9)',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderWidth: 2,
                    borderColor: 'rgba(217,119,6,0.3)',
                  }}>
                    <MaterialIcons name="pending-actions" size={28} color="#d97706" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ 
                      fontSize: 28, 
                      fontWeight: '900', 
                      color: '#92400e',
                      textAlign: isRTL ? 'right' : 'left',
                    }}>
                      {requests.length}
                    </Text>
                    <Text style={{ 
                      fontSize: 14, 
                      fontWeight: '700', 
                      color: '#a16207',
                      textAlign: isRTL ? 'right' : 'left',
                    }}>
                      {requests.length === 1 
                        ? (t('connectDoctor.pendingRequestSingular') || 'Pending Request')
                        : (t('connectDoctor.pendingRequestPlural') || 'Pending Requests')
                      }
                    </Text>
                  </View>
                  <View style={{
                    backgroundColor: 'rgba(255,255,255,0.85)',
                    paddingHorizontal: 14,
                    paddingVertical: 8,
                    borderRadius: 20,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 6,
                  }}>
                    <View style={{
                      width: 8,
                      height: 8,
                      borderRadius: 4,
                      backgroundColor: '#f59e0b',
                    }} />
                    <Text style={{ fontSize: 12, fontWeight: '800', color: '#92400e' }}>
                      {t('connectDoctor.awaitingResponse') || 'Awaiting'}
                    </Text>
                  </View>
                </View>
              </LinearGradient>
            </View>

            {/* Pending Requests List */}
            {requests.map((request, index) => {
              const doctor = request.doctor || {};
              const doctorProfile = doctor.doctorProfile || {};
              const doctorUser = doctor;
              const doctorData = {
                ...doctorProfile,
                user_id: doctor.id,
                user: doctor,
              };
              
              const fullName = `${doctorUser.first_name || ''} ${doctorUser.last_name || ''}`.trim() || 'Doctor';
              const specializations = Array.isArray(doctorProfile.specialization) 
                ? doctorProfile.specialization 
                : (typeof doctorProfile.specialization === 'string' 
                    ? (() => { try { return JSON.parse(doctorProfile.specialization || '[]'); } catch { return []; } })()
                    : []);
              const timeAgo = getTimeAgo(request.created_at);
              
              return (
                <Pressable 
                  key={request.id} 
                  onPress={() => handleViewDoctor(doctorData)}
                  style={({ pressed }) => ({
                    marginHorizontal: 16,
                    marginBottom: 16,
                    opacity: pressed ? 0.97 : 1,
                    transform: [{ scale: pressed ? 0.995 : 1 }],
                  })}
                >
                  <View style={{
                    backgroundColor: '#ffffff',
                    borderRadius: 20,
                    overflow: 'hidden',
                    borderWidth: 1,
                    borderColor: 'rgba(245,158,11,0.25)',
                    ...shadowStyle('#000', 6, 0.08, 12, 4),
                  }}>
                    {/* Status Strip */}
                    <LinearGradient
                      colors={['#f59e0b', '#fbbf24', '#fcd34d']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={{ height: 4 }}
                    />
                    
                    {/* Main Content */}
                    <View style={{ padding: 18 }}>
                      {/* Doctor Info Row */}
                      <View style={{ 
                        flexDirection: isRTL ? 'row-reverse' : 'row', 
                        alignItems: 'center',
                        gap: 14,
                        marginBottom: 16,
                      }}>
                        {/* Avatar */}
                        <View style={{
                          width: 60,
                          height: 60,
                          borderRadius: 30,
                          backgroundColor: 'rgba(99,102,241,0.1)',
                          alignItems: 'center',
                          justifyContent: 'center',
                          borderWidth: 2,
                          borderColor: 'rgba(99,102,241,0.2)',
                        }}>
                          {doctorUser.profile_picture ? (
                            <Image
                              source={{ uri: doctorUser.profile_picture }}
                              style={{ width: 56, height: 56, borderRadius: 28 }}
                            />
                          ) : (
                            <MaterialIcons name="person" size={28} color="#6366f1" />
                          )}
                        </View>
                        
                        {/* Name & Specialty */}
                        <View style={{ flex: 1 }}>
                          <Text style={{ 
                            fontSize: 17, 
                            fontWeight: '900', 
                            color: '#0f172a',
                            textAlign: isRTL ? 'right' : 'left',
                            marginBottom: 4,
                          }}>
                            {fullName}
                          </Text>
                          {specializations.length > 0 && (
                            <View style={{ 
                              flexDirection: isRTL ? 'row-reverse' : 'row', 
                              flexWrap: 'wrap',
                              gap: 6,
                            }}>
                              {specializations.slice(0, 2).map((spec, idx) => (
                                <View key={idx} style={{
                                  backgroundColor: 'rgba(99,102,241,0.1)',
                                  paddingHorizontal: 10,
                                  paddingVertical: 4,
                                  borderRadius: 8,
                                }}>
                                  <Text style={{ fontSize: 12, fontWeight: '700', color: '#4f46e5' }}>
                                    {spec}
                                  </Text>
                                </View>
                              ))}
                            </View>
                          )}
                        </View>
                        
                        {/* Time Badge */}
                        <View style={{
                          backgroundColor: '#f1f5f9',
                          paddingHorizontal: 10,
                          paddingVertical: 6,
                          borderRadius: 10,
                        }}>
                          <Text style={{ fontSize: 11, fontWeight: '700', color: '#64748b' }}>
                            {timeAgo}
                          </Text>
                        </View>
                      </View>
                      
                      {/* Status Timeline */}
                      <View style={{
                        backgroundColor: '#fffbeb',
                        borderRadius: 14,
                        padding: 14,
                        marginBottom: 14,
                        borderWidth: 1,
                        borderColor: 'rgba(245,158,11,0.2)',
                      }}>
                        <View style={{ 
                          flexDirection: isRTL ? 'row-reverse' : 'row', 
                          alignItems: 'center',
                          gap: 12,
                        }}>
                          {/* Timeline Icon */}
                          <View style={{
                            width: 44,
                            height: 44,
                            borderRadius: 22,
                            backgroundColor: '#fef3c7',
                            alignItems: 'center',
                            justifyContent: 'center',
                            borderWidth: 2,
                            borderColor: '#fcd34d',
                          }}>
                            <MaterialIcons name="hourglass-top" size={22} color="#d97706" />
                          </View>
                          
                          {/* Status Text */}
                          <View style={{ flex: 1 }}>
                            <Text style={{ 
                              fontSize: 14, 
                              fontWeight: '900', 
                              color: '#92400e',
                              textAlign: isRTL ? 'right' : 'left',
                              marginBottom: 2,
                            }}>
                              {t('connectDoctor.requestSent') || 'Request Sent'}
                            </Text>
                            <Text style={{ 
                              fontSize: 13, 
                              fontWeight: '600', 
                              color: '#a16207',
                              textAlign: isRTL ? 'right' : 'left',
                            }}>
                              {t('connectDoctor.waitingForDoctorApproval') || 'Waiting for doctor to approve your request'}
                            </Text>
                          </View>
                          
                          {/* Animated Dot */}
                          <View style={{
                            width: 12,
                            height: 12,
                            borderRadius: 6,
                            backgroundColor: '#f59e0b',
                            borderWidth: 2,
                            borderColor: '#fef3c7',
                          }} />
                        </View>
                      </View>
                      
                      {/* Your Message (if any) */}
                      {!!request.connection_notes && (
                        <View style={{
                          backgroundColor: '#f8fafc',
                          borderRadius: 14,
                          padding: 14,
                          marginBottom: 14,
                          borderWidth: 1,
                          borderColor: '#e2e8f0',
                        }}>
                          <View style={{ 
                            flexDirection: isRTL ? 'row-reverse' : 'row', 
                            alignItems: 'center',
                            gap: 8,
                            marginBottom: 8,
                          }}>
                            <MaterialIcons name="format-quote" size={18} color="#6366f1" />
                            <Text style={{ 
                              fontSize: 13, 
                              fontWeight: '800', 
                              color: '#6366f1',
                              textAlign: isRTL ? 'right' : 'left',
                            }}>
                              {t('connectDoctor.yourMessage') || 'Your Message'}
                            </Text>
                          </View>
                          <Text style={{ 
                            fontSize: 14, 
                            color: '#475569',
                            textAlign: isRTL ? 'right' : 'left',
                            lineHeight: 20,
                            fontStyle: 'italic',
                          }}>
                            "{request.connection_notes}"
                          </Text>
                        </View>
                      )}
                      
                      {/* Cancel Button - Premium Style */}
                      <Pressable
                        onPress={() => {
                          Alert.alert(
                            t('connectDoctor.cancelRequestTitle') || 'Cancel Request?',
                            t('connectDoctor.cancelRequestDesc') || 'This will cancel your pending connection request. You can send a new request anytime.',
                            [
                              { 
                                text: t('common.keepWaiting') || 'Keep Waiting', 
                                style: 'cancel' 
                              },
                              {
                                text: t('connectDoctor.cancelRequest') || 'Cancel Request',
                                style: 'destructive',
                                onPress: async () => {
                                  try {
                                    await doctorConnectionService.revokeConnection(request.id, '');
                                    await loadPendingRequests();
                                  } catch (e) {
                                    Alert.alert(
                                      t('connectDoctor.error') || 'Error', 
                                      e?.message || 'Failed to cancel request'
                                    );
                                  }
                                },
                              },
                            ]
                          );
                        }}
                        style={({ pressed }) => ({
                          flexDirection: isRTL ? 'row-reverse' : 'row',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 8,
                          paddingVertical: 14,
                          paddingHorizontal: 20,
                          borderRadius: 14,
                          backgroundColor: pressed ? '#fef2f2' : '#fff1f2',
                          borderWidth: 1,
                          borderColor: '#fecdd3',
                          opacity: pressed ? 0.9 : 1,
                        })}
                      >
                        <View style={{
                          width: 28,
                          height: 28,
                          borderRadius: 14,
                          backgroundColor: 'rgba(239,68,68,0.1)',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}>
                          <MaterialIcons name="close" size={16} color="#ef4444" />
                        </View>
                        <Text style={{ 
                          fontSize: 14, 
                          fontWeight: '800', 
                          color: '#dc2626',
                          letterSpacing: 0.2,
                        }}>
                          {t('connectDoctor.cancelRequest') || 'Cancel Request'}
                        </Text>
                      </Pressable>
                    </View>
                  </View>
                </Pressable>
              );
            })}
          </>
        )}
      </View>
    );
  };

  const getDoctorInfo = (connection) => {
    const doctorProfile = connection?.doctor || connection || {};
    const doctorUser = doctorProfile.user || {};
    const id = connection?.doctor_id || doctorProfile.user_id || doctorUser.id || doctorProfile.id;
    const firstName = doctorUser.first_name || doctorProfile.first_name || '';
    const lastName = doctorUser.last_name || doctorProfile.last_name || '';
    const name = `${firstName} ${lastName}`.trim();
    const displayName = name ? (name.startsWith('Dr.') ? name : `Dr. ${name}`) : 'Doctor';
    const avatar = doctorUser.profile_picture || doctorProfile.profile_picture;
    const specialization = Array.isArray(doctorProfile.specialization)
      ? doctorProfile.specialization
      : (typeof doctorProfile.specialization === 'string'
        ? (() => {
            try {
              const parsed = JSON.parse(doctorProfile.specialization || '[]');
              return Array.isArray(parsed) ? parsed : [];
            } catch {
              return doctorProfile.specialization ? [doctorProfile.specialization] : [];
            }
          })()
        : []);

    return { id, displayName, avatar, specialization };
  };

  const renderMessagesTab = () => {
    const connected = connectedDoctors || [];
    
    return (
      <View>
        {connected.length === 0 ? (
          <View style={{ alignItems: 'center', paddingVertical: 80 }}>
            <View style={{
              width: 120,
              height: 120,
              borderRadius: 60,
              backgroundColor: '#f1f5f9',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 24,
            }}>
              <MaterialIcons name="message" size={64} color="#cbd5e1" />
            </View>
            <Text style={{ fontSize: 20, fontWeight: '800', color: '#1e293b', marginBottom: 8, textAlign: 'center' }}>
              {t('connectDoctor.noConnectedDoctors')}
            </Text>
            <Text style={{ fontSize: 15, color: '#64748b', textAlign: 'center', marginBottom: 20 }}>
              {t('connectDoctor.findDoctors')}
            </Text>
            <Pressable
              onPress={() => setActiveTab('search')}
              style={{
                backgroundColor: '#6366f1',
                paddingHorizontal: 28,
                paddingVertical: 14,
                borderRadius: 12,
              }}
            >
              <Text style={{ fontSize: 15, fontWeight: '700', color: '#ffffff' }}>
                {t('connectDoctor.findDoctors')}
              </Text>
            </Pressable>
          </View>
        ) : (
          connected.map((connection, index) => {
            const doctorInfo = getDoctorInfo(connection);
            if (!doctorInfo.id) {
              return null;
            }
            return (
              <View
                key={doctorInfo.id || index}
                style={{
                  backgroundColor: '#ffffff',
                  borderRadius: 20,
                  padding: 20,
                  marginBottom: 16,
                  shadowColor: '#000',
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.08,
                  shadowRadius: 8,
                  elevation: 3,
                }}
              >
                <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', marginBottom: 12 }}>
                  <View style={{
                    width: 64,
                    height: 64,
                    borderRadius: 32,
                    backgroundColor: '#cffafe',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginRight: isRTL ? 0 : 16,
                    marginLeft: isRTL ? 16 : 0,
                    overflow: 'hidden',
                  }}>
                    {doctorInfo.avatar ? (
                      <Image source={{ uri: doctorInfo.avatar }} style={{ width: 64, height: 64 }} />
                    ) : (
                      <MaterialIcons name="person" size={32} color="#06b6d4" />
                    )}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 18, fontWeight: '700', color: '#1e293b', marginBottom: 4 }}>
                      {doctorInfo.displayName}
                    </Text>
                    {doctorInfo.specialization?.length > 0 && (
                      <Text numberOfLines={1} style={{ fontSize: 13, color: '#64748b' }}>
                        {doctorInfo.specialization.join(', ')}
                      </Text>
                    )}
                  </View>
                </View>

                <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', gap: 10, marginTop: 12 }}>
                  <Pressable
                    onPress={() => router.push(`/(tabs)/doctor-chat?doctorId=${doctorInfo.id}`)}
                    style={({ pressed }) => [
                      {
                        flex: 1,
                        backgroundColor: '#06b6d4',
                        paddingVertical: 14,
                        paddingHorizontal: 16,
                        borderRadius: 16,
                        alignItems: 'center',
                        flexDirection: isRTL ? 'row-reverse' : 'row',
                        justifyContent: 'center',
                        borderWidth: 2,
                        borderColor: '#0891b2',
                      },
                      shadowStyle('#06b6d4', 6, 0.25, 12, 4),
                      { transform: [{ scale: pressed ? 0.97 : 1 }] },
                    ]}
                  >
                    <View style={{
                      width: 32,
                      height: 32,
                      borderRadius: 16,
                      backgroundColor: 'rgba(255, 255, 255, 0.2)',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginRight: isRTL ? 0 : 10,
                      marginLeft: isRTL ? 10 : 0,
                    }}>
                      <MaterialIcons name="message" size={18} color="#ffffff" />
                    </View>
                    <Text style={{ fontSize: 15, fontWeight: '700', color: '#ffffff', letterSpacing: 0.3 }}>
                      {t('doctor.chat')}
                    </Text>
                  </Pressable>
                </View>
              </View>
            );
          })
        )}
      </View>
    );
  };

  const loadPrescriptions = async () => {
    if (!roleChecked || userRole === 'doctor' || !isPatient) {
      return;
    }

    try {
      setLoadingPrescriptions(true);
      const params = {};
      if (selectedPrescriptionDoctorId && selectedPrescriptionDoctorId !== 'all') {
        params.doctor_id = selectedPrescriptionDoctorId;
      }
      if (prescriptionFilter !== 'all') {
        params.status = prescriptionFilter;
      }
      
      const response = await prescriptionService.getPrescriptions(params);
      if (response.status === 'success') {
        setPrescriptions(response.data?.prescriptions || []);
      }
    } catch (error) {
      console.error('Failed to load prescriptions:', error);
    } finally {
      setLoadingPrescriptions(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'prescriptions' && roleChecked && isPatient && userRole !== 'doctor') {
      loadPrescriptions();
    }
  }, [activeTab, prescriptionFilter, selectedPrescriptionDoctorId, roleChecked, isPatient, userRole]);

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const getStatusColor = (status) => {
    const colors = {
      active: '#10b981',
      completed: '#6366f1',
      cancelled: '#ef4444',
    };
    return colors[status] || '#64748b';
  };

  const renderPrescriptionsTab = () => {
    const connected = connectedDoctors || [];
    
    return (
      <View>
        {/* Doctor Filter */}
        {connected.length > 0 && (
          <View style={{ marginBottom: 16 }}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingRight: 12 }}>
              <Pressable
                onPress={() => setSelectedPrescriptionDoctorId('all')}
                style={({ pressed }) => ({
                  paddingHorizontal: 14,
                  paddingVertical: 8,
                  borderRadius: 999,
                  marginRight: 8,
                  backgroundColor: selectedPrescriptionDoctorId === 'all' ? '#6366f1' : '#f1f5f9',
                  opacity: pressed ? 0.9 : 1,
                })}
              >
                <Text style={{ fontSize: 12, fontWeight: '700', color: selectedPrescriptionDoctorId === 'all' ? '#ffffff' : '#64748b' }}>
                  {t('common.all')}
                </Text>
              </Pressable>

              {connected.map((connection, index) => {
                const doctorInfo = getDoctorInfo(connection);
                if (!doctorInfo.id) return null;
                return (
                  <Pressable
                    key={doctorInfo.id || index}
                    onPress={() => setSelectedPrescriptionDoctorId(String(doctorInfo.id))}
                    style={({ pressed }) => ({
                      paddingHorizontal: 14,
                      paddingVertical: 8,
                      borderRadius: 999,
                      marginRight: 8,
                      backgroundColor: String(selectedPrescriptionDoctorId) === String(doctorInfo.id) ? '#6366f1' : '#f1f5f9',
                      opacity: pressed ? 0.9 : 1,
                    })}
                  >
                    <Text style={{
                      fontSize: 12,
                      fontWeight: '700',
                      color: String(selectedPrescriptionDoctorId) === String(doctorInfo.id) ? '#ffffff' : '#64748b',
                    }}>
                      {doctorInfo.displayName}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        )}

        {/* Status Filter */}
        <View style={{ marginBottom: 16 }}>
          <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', backgroundColor: '#f1f5f9', borderRadius: 12, padding: 4 }}>
            {['all', 'active', 'completed'].map((f) => (
              <Pressable
                key={f}
                onPress={() => setPrescriptionFilter(f)}
                style={{
                  flex: 1,
                  paddingVertical: 10,
                  borderRadius: 8,
                  backgroundColor: prescriptionFilter === f ? '#6366f1' : 'transparent',
                  alignItems: 'center',
                }}
              >
                <Text style={{
                  fontSize: 12,
                  fontWeight: '700',
                  color: prescriptionFilter === f ? '#ffffff' : '#64748b',
                }}>
                  {t(`doctor.${f}`)}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Prescriptions List */}
        {loadingPrescriptions ? (
          <View style={{ alignItems: 'center', paddingVertical: 60 }}>
            <ActivityIndicator size="large" color="#6366f1" />
            <Text style={{ color: '#64748b', marginTop: 16 }}>{t('common.loading')}</Text>
          </View>
        ) : prescriptions.length === 0 ? (
          <View style={{ alignItems: 'center', paddingVertical: 80 }}>
            <View style={{
              width: 120,
              height: 120,
              borderRadius: 60,
              backgroundColor: '#f1f5f9',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 24,
            }}>
              <MaterialIcons name="description" size={64} color="#cbd5e1" />
            </View>
            <Text style={{ fontSize: 20, fontWeight: '800', color: '#1e293b', marginBottom: 8, textAlign: 'center' }}>
              {t('doctor.noPrescriptions')}
            </Text>
            <Text style={{ fontSize: 15, color: '#64748b', textAlign: 'center' }}>
              {t('doctor.noPrescriptionsDesc')}
            </Text>
          </View>
        ) : (
          prescriptions.map((prescription) => (
            <View
              key={prescription.id}
              style={{
                backgroundColor: '#ffffff',
                borderRadius: 20,
                padding: 20,
                marginBottom: 16,
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.08,
                shadowRadius: 8,
                elevation: 3,
              }}
            >
              <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 20, fontWeight: '800', color: '#1e293b', marginBottom: 4 }}>
                    {t('doctor.prescription')} #{prescription.id}
                  </Text>
                  {prescription.doctor && (
                    <Text style={{ fontSize: 14, color: '#64748b' }}>
                      {t('doctor.by')} Dr. {prescription.doctor.first_name} {prescription.doctor.last_name}
                    </Text>
                  )}
                </View>
                <View style={{
                  backgroundColor: getStatusColor(prescription.status) + '20',
                  paddingHorizontal: 12,
                  paddingVertical: 6,
                  borderRadius: 12,
                }}>
                  <Text style={{
                    fontSize: 12,
                    fontWeight: '700',
                    color: getStatusColor(prescription.status),
                    textTransform: 'capitalize',
                  }}>
                    {prescription.status}
                  </Text>
                </View>
              </View>

              {prescription.medications && prescription.medications.length > 0 && (
                <View style={{ marginBottom: 16 }}>
                  <Text style={{ fontSize: 16, fontWeight: '700', color: '#1e293b', marginBottom: 12 }}>
                    {t('doctor.medications')}
                  </Text>
                  {prescription.medications.map((med, index) => (
                    <View
                      key={index}
                      style={{
                        backgroundColor: '#f8fafc',
                        borderRadius: 12,
                        padding: 14,
                        marginBottom: 10,
                      }}
                    >
                      <Text style={{ fontSize: 15, fontWeight: '700', color: '#1e293b', marginBottom: 4 }}>
                        {med.name}
                      </Text>
                      {med.dosage && (
                        <Text style={{ fontSize: 13, color: '#64748b', marginBottom: 2 }}>
                          {t('doctor.dosage')}: {med.dosage}
                        </Text>
                      )}
                      {med.frequency && (
                        <Text style={{ fontSize: 13, color: '#64748b', marginBottom: 2 }}>
                          {t('doctor.frequency')}: {med.frequency}
                        </Text>
                      )}
                      {med.duration && (
                        <Text style={{ fontSize: 13, color: '#64748b' }}>
                          {t('doctor.duration')}: {med.duration}
                        </Text>
                      )}
                    </View>
                  ))}
                </View>
              )}

              {prescription.notes && (
                <View style={{ marginBottom: 16 }}>
                  <Text style={{ fontSize: 14, fontWeight: '700', color: '#1e293b', marginBottom: 8 }}>
                    {t('doctor.notes')}
                  </Text>
                  <Text style={{ fontSize: 14, color: '#64748b', lineHeight: 20 }}>
                    {prescription.notes}
                  </Text>
                </View>
              )}

              <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={{ fontSize: 12, color: '#94a3b8' }}>
                  {formatDate(prescription.created_at)}
                </Text>
                {prescription.doctor && (
                  <Pressable
                    onPress={() => router.push(`/(tabs)/doctor-chat?doctorId=${prescription.doctor.id}`)}
                    style={({ pressed }) => ({
                      paddingHorizontal: 12,
                      paddingVertical: 6,
                      borderRadius: 8,
                      backgroundColor: pressed ? '#0ea5e9' : '#06b6d4',
                    })}
                  >
                    <Text style={{ fontSize: 12, fontWeight: '700', color: '#ffffff' }}>
                      {t('doctor.chat')}
                    </Text>
                  </Pressable>
                )}
              </View>
            </View>
          ))
        )}
      </View>
    );
  };

  // Show loading while checking role
  // Don't render if user is a doctor (will be redirected)
  if (roleChecked && userRole === 'doctor') {
    return null;
  }

  if (!roleChecked || userRole === null) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: '#f8fafc' }}>
        <View style={{ position: 'absolute', inset: 0 }}>
          <LinearGradient
            colors={['#667eea', '#764ba2']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{ flex: 1 }}
          />
        </View>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator size="large" color="#ffffff" />
          <Text style={{ fontSize: 16, color: 'rgba(255, 255, 255, 0.8)', marginTop: 16 }}>
            {t('common.loading')}
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  // Early return if user is a doctor - redirect (handled in useEffect, but also prevent render)
  if (userRole === 'doctor' || !isPatient) {
    return null;
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#f8fafc' }} edges={['left', 'right', 'bottom']}>
      <StatusBar style="light" />
      {/* Advanced Background with Multiple Gradients - extends under status bar */}
      <View style={{ position: 'absolute', inset: 0 }}>
        <LinearGradient
          colors={['#667eea', '#764ba2', '#f093fb']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{ flex: 1 }}
        />
        {/* Decorative circles */}
        <View style={{
          position: 'absolute',
          width: 300,
          height: 300,
          borderRadius: 150,
          backgroundColor: 'rgba(255, 255, 255, 0.1)',
          top: -100,
          right: -100,
        }} />
        <View style={{
          position: 'absolute',
          width: 200,
          height: 200,
          borderRadius: 100,
          backgroundColor: 'rgba(255, 255, 255, 0.08)',
          bottom: -50,
          left: -50,
        }} />
      </View>

      {/* Modern Header */}
      <HeaderBar
        title={t('connectDoctor.title')}
        onMenuPress={() => setSidebarVisible(true)}
        isRTL={isRTL}
      />

      {/* Main Content Container */}
      <View style={{ flex: 1, backgroundColor: '#ffffff' }}>
        {/* Segment Tabs */}
        <SegmentTabs
          tabs={[
            { id: 'search', label: t('connectDoctor.search'), icon: 'search', color: '#6366f1' },
            { id: 'connected', label: t('connectDoctor.connected'), icon: 'people', badge: (connectedDoctors || []).length, color: '#10b981' },
            { id: 'pending', label: t('connectDoctor.pending'), icon: 'schedule', badge: (pendingRequests || []).length, color: '#f59e0b' },
            { id: 'messages', label: t('sidebar.messages'), icon: 'message', badge: 0, color: '#06b6d4' },
            { id: 'prescriptions', label: t('sidebar.prescriptions'), icon: 'description', badge: 0, color: '#8b5cf6' },
          ]}
          activeTab={activeTab}
          onTabChange={setActiveTab}
          layout="wrap"
          isRTL={isRTL}
        />

        {/* Content Area */}
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                loadInitialData();
              }}
            />
          }
        >
          {activeTab === 'search' && renderSearchTab()}
          {activeTab === 'connected' && renderConnectedTab()}
          {activeTab === 'pending' && renderPendingTab()}
          {activeTab === 'messages' && renderMessagesTab()}
          {activeTab === 'prescriptions' && renderPrescriptionsTab()}
        </ScrollView>
      </View>

      {/* Specialty Filter Modal - Enhanced Grid Layout */}
      <Modal
        visible={showSpecialtyFilter}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowSpecialtyFilter(false)}
      >
        <View style={{
          flex: 1,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          justifyContent: 'flex-end',
        }}>
          <View style={{
            backgroundColor: '#ffffff',
            borderTopLeftRadius: 32,
            borderTopRightRadius: 32,
            maxHeight: '85%',
            paddingTop: 24,
          }}>
            <ScrollView style={{ padding: 24 }}>
              <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
                <Text style={{ fontSize: 24, fontWeight: '800', color: '#1e293b', textAlign: isRTL ? 'right' : 'left' }}>
                  {t('connectDoctor.filterBySpecialty')}
                </Text>
                <Pressable 
                  onPress={() => setShowSpecialtyFilter(false)}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  style={({ pressed }) => ({
                    padding: 4,
                    opacity: pressed ? 0.6 : 1,
                  })}
                >
                  <MaterialIcons name="close" size={28} color="#64748b" />
                </Pressable>
              </View>

              {/* Search Specializations */}
              <View style={{
                flexDirection: isRTL ? 'row-reverse' : 'row',
                backgroundColor: '#f8fafc',
                borderRadius: 14,
                paddingHorizontal: 16,
                paddingVertical: 12,
                borderWidth: 2,
                borderColor: '#e2e8f0',
                alignItems: 'center',
                marginBottom: 20,
              }}>
                <MaterialIcons name="search" size={20} color="#64748b" style={{ marginRight: isRTL ? 0 : 12, marginLeft: isRTL ? 12 : 0 }} />
                <TextInput
                  placeholder="Search specializations..."
                  value={specialtySearchQuery}
                  onChangeText={setSpecialtySearchQuery}
                  style={{
                    flex: 1,
                    fontSize: 15,
                    color: '#1e293b',
                    textAlign: isRTL ? 'right' : 'left',
                  }}
                  placeholderTextColor="#94a3b8"
                />
              </View>

              {/* Grid Layout for Specializations */}
              <View style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                gap: 12,
                marginBottom: 24,
              }}>
                {filteredSpecializations.map((spec) => {
                  const isSelected = selectedSpecializations.includes(spec.id);
                  return (
                    <Pressable
                      key={spec.id}
                      onPress={() => toggleSpecialization(spec.id)}
                      style={({ pressed }) => ({
                        width: (SCREEN_WIDTH - 72) / 2, // 2 columns with padding
                        backgroundColor: isSelected ? spec.color : pressed ? '#e2e8f0' : '#f8fafc',
                        borderRadius: 16,
                        padding: 16,
                        borderWidth: 2,
                        borderColor: isSelected ? spec.color : '#e2e8f0',
                        alignItems: 'center',
                        justifyContent: 'center',
                        minHeight: 100,
                        opacity: pressed ? 0.8 : 1,
                      })}
                    >
                      <View style={{
                        width: 48,
                        height: 48,
                        borderRadius: 24,
                        backgroundColor: isSelected ? 'rgba(255, 255, 255, 0.3)' : hexToRgba(spec.color, 0.1),
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginBottom: 12,
                      }}>
                        <MaterialIcons 
                          name={spec.icon} 
                          size={28} 
                          color={isSelected ? '#ffffff' : spec.color} 
                        />
                      </View>
                      <Text style={{
                        fontSize: 14,
                        fontWeight: '700',
                        color: isSelected ? '#ffffff' : '#1e293b',
                        textAlign: 'center',
                      }}>
                        {spec.name}
                      </Text>
                      {isSelected && (
                        <View style={{
                          position: 'absolute',
                          top: 8,
                          right: 8,
                          width: 24,
                          height: 24,
                          borderRadius: 12,
                          backgroundColor: '#ffffff',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}>
                          <MaterialIcons name="check" size={16} color={spec.color} />
                        </View>
                      )}
                    </Pressable>
                  );
                })}
              </View>

              {/* Actions */}
              <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', gap: 12, marginTop: 8 }}>
                <Pressable
                  onPress={() => {
                    setSelectedSpecializations([]);
                    setShowSpecialtyFilter(false);
                  }}
                  style={{
                    flex: 1,
                    paddingVertical: 16,
                    borderRadius: 14,
                    backgroundColor: '#f1f5f9',
                    alignItems: 'center',
                    borderWidth: 2,
                    borderColor: '#e2e8f0',
                  }}
                >
                  <Text style={{ color: '#64748b', fontWeight: '700', fontSize: 16 }}>
                    {t('connectDoctor.clearFilters')}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    setShowSpecialtyFilter(false);
                    searchDoctors(1);
                  }}
                  style={{
                    flex: 1,
                    paddingVertical: 16,
                    borderRadius: 14,
                    backgroundColor: '#6366f1',
                    alignItems: 'center',
                  }}
                >
                  <Text style={{ color: '#ffffff', fontWeight: '700', fontSize: 16 }}>
                    {t('connectDoctor.applyFilters')}
                  </Text>
                </Pressable>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Advanced Filters Modal - Keep existing but enhanced */}
      <Modal
        visible={showAdvancedFilters}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowAdvancedFilters(false)}
      >
        <View style={{
          flex: 1,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          justifyContent: 'flex-end',
        }}>
          <View style={{
            backgroundColor: '#ffffff',
            borderTopLeftRadius: 32,
            borderTopRightRadius: 32,
            maxHeight: '85%',
            paddingTop: 24,
          }}>
            <ScrollView style={{ padding: 24 }}>
              <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
                <Text style={{ fontSize: 24, fontWeight: '800', color: '#1e293b', textAlign: isRTL ? 'right' : 'left' }}>
                  {t('connectDoctor.advancedFilters')}
                </Text>
                <Pressable 
                  onPress={() => setShowAdvancedFilters(false)}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  style={({ pressed }) => ({
                    padding: 4,
                    opacity: pressed ? 0.6 : 1,
                  })}
                >
                  <MaterialIcons name="close" size={28} color="#64748b" />
                </Pressable>
              </View>

              {/* Experience Filter */}
              <View style={{ marginBottom: 24 }}>
                <Text style={{ fontSize: 16, fontWeight: '700', color: '#1e293b', marginBottom: 12, textAlign: isRTL ? 'right' : 'left' }}>
                  {t('connectDoctor.experienceLevel')}
                </Text>
                <TextInput
                  placeholder={t('connectDoctor.minExperience')}
                  value={minExperience}
                  onChangeText={setMinExperience}
                  keyboardType="numeric"
                  style={{
                    backgroundColor: '#f8fafc',
                    borderRadius: 14,
                    padding: 16,
                    fontSize: 16,
                    borderWidth: 2,
                    borderColor: '#e2e8f0',
                    textAlign: isRTL ? 'right' : 'left',
                    fontWeight: '500',
                  }}
                  placeholderTextColor="#94a3b8"
                />
              </View>

              {/* Fee Filter */}
              <View style={{ marginBottom: 24 }}>
                <Text style={{ fontSize: 16, fontWeight: '700', color: '#1e293b', marginBottom: 12, textAlign: isRTL ? 'right' : 'left' }}>
                  {t('connectDoctor.consultationFee')}
                </Text>
                <TextInput
                  placeholder={t('connectDoctor.maxFee')}
                  value={maxFee}
                  onChangeText={setMaxFee}
                  keyboardType="numeric"
                  style={{
                    backgroundColor: '#f8fafc',
                    borderRadius: 14,
                    padding: 16,
                    fontSize: 16,
                    borderWidth: 2,
                    borderColor: '#e2e8f0',
                    textAlign: isRTL ? 'right' : 'left',
                    fontWeight: '500',
                  }}
                  placeholderTextColor="#94a3b8"
                />
              </View>

              {/* Languages Filter */}
              <View style={{ marginBottom: 24 }}>
                <Text style={{ fontSize: 16, fontWeight: '700', color: '#1e293b', marginBottom: 12, textAlign: isRTL ? 'right' : 'left' }}>
                  {t('connectDoctor.languages')}
                </Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                  {LANGUAGES.map((lang) => (
                    <Pressable
                      key={lang}
                      onPress={() => toggleLanguage(lang)}
                      style={({ pressed }) => ({
                        paddingHorizontal: 18,
                        paddingVertical: 12,
                        borderRadius: 24,
                        backgroundColor: selectedLanguages.includes(lang) 
                          ? pressed ? '#4f46e5' : '#6366f1' 
                          : pressed ? '#e2e8f0' : '#f1f5f9',
                        borderWidth: 2,
                        borderColor: selectedLanguages.includes(lang) ? '#6366f1' : '#e2e8f0',
                        opacity: pressed ? 0.8 : 1,
                      })}
                    >
                      <Text style={{
                        fontSize: 14,
                        fontWeight: '700',
                        color: selectedLanguages.includes(lang) ? '#ffffff' : '#64748b',
                      }}>
                        {lang}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>

              {/* Actions */}
              <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', gap: 12, marginTop: 8 }}>
                <Pressable
                  onPress={clearAllFilters}
                  style={({ pressed }) => ({
                    flex: 1,
                    paddingVertical: 16,
                    borderRadius: 14,
                    backgroundColor: pressed ? '#e2e8f0' : '#f1f5f9',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderWidth: 2,
                    borderColor: pressed ? '#cbd5e1' : '#e2e8f0',
                    opacity: pressed ? 0.8 : 1,
                  })}
                >
                  <Text style={{ color: '#64748b', fontWeight: '700', fontSize: 16 }}>
                    {t('connectDoctor.clearFilters')}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    setShowAdvancedFilters(false);
                    searchDoctors(1);
                  }}
                  style={({ pressed }) => ({
                    flex: 1,
                    paddingVertical: 16,
                    borderRadius: 14,
                    backgroundColor: pressed ? '#4f46e5' : '#6366f1',
                    alignItems: 'center',
                    justifyContent: 'center',
                    opacity: pressed ? 0.9 : 1,
                  })}
                >
                  <Text style={{ color: '#ffffff', fontWeight: '700', fontSize: 16 }}>
                    {t('connectDoctor.applyFilters')}
                  </Text>
                </Pressable>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* City Selection Modal */}
      <Modal
        visible={showCityModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowCityModal(false)}
      >
        <View style={{
          flex: 1,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          justifyContent: 'flex-end',
        }}>
          <View style={{
            backgroundColor: '#ffffff',
            borderTopLeftRadius: 32,
            borderTopRightRadius: 32,
            maxHeight: '70%',
            paddingTop: 24,
          }}>
            <ScrollView style={{ padding: 24 }}>
              <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
                <Text style={{ fontSize: 24, fontWeight: '800', color: '#1e293b', textAlign: isRTL ? 'right' : 'left' }}>
                  Select City
                </Text>
                <Pressable 
                  onPress={() => setShowCityModal(false)}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  style={({ pressed }) => ({
                    padding: 4,
                    opacity: pressed ? 0.6 : 1,
                  })}
                >
                  <MaterialIcons name="close" size={28} color="#64748b" />
                </Pressable>
              </View>

              {/* All Cities Option */}
              <Pressable
                onPress={() => {
                  setSelectedCity('');
                  setShowCityModal(false);
                  searchDoctors(1);
                }}
                style={({ pressed }) => ({
                  flexDirection: isRTL ? 'row-reverse' : 'row',
                  alignItems: 'center',
                  padding: 16,
                  borderRadius: 14,
                  backgroundColor: !selectedCity ? '#ede9fe' : pressed ? '#e2e8f0' : '#f8fafc',
                  marginBottom: 12,
                  borderWidth: 2,
                  borderColor: !selectedCity ? '#6366f1' : '#e2e8f0',
                  opacity: pressed ? 0.8 : 1,
                })}
              >
                <MaterialIcons
                  name="location-on"
                  size={22}
                  color={!selectedCity ? '#6366f1' : '#64748b'}
                  style={{ marginRight: isRTL ? 0 : 14, marginLeft: isRTL ? 14 : 0 }}
                />
                <Text style={{
                  fontSize: 16,
                  fontWeight: !selectedCity ? '700' : '600',
                  color: !selectedCity ? '#6366f1' : '#1e293b',
                  flex: 1,
                  textAlign: isRTL ? 'right' : 'left',
                }}>
                  All Cities
                </Text>
                {!selectedCity && (
                  <MaterialIcons name="check" size={22} color="#6366f1" />
                )}
              </Pressable>

              {/* Palestine Cities */}
              {PALESTINE_CITIES.map((city) => (
                <Pressable
                  key={city}
                  onPress={() => {
                    setSelectedCity(city);
                    setShowCityModal(false);
                    searchDoctors(1);
                  }}
                  style={({ pressed }) => ({
                    flexDirection: isRTL ? 'row-reverse' : 'row',
                    alignItems: 'center',
                    padding: 16,
                    borderRadius: 14,
                    backgroundColor: selectedCity === city ? '#ede9fe' : pressed ? '#e2e8f0' : '#f8fafc',
                    marginBottom: 10,
                    borderWidth: 2,
                    borderColor: selectedCity === city ? '#6366f1' : '#e2e8f0',
                    opacity: pressed ? 0.8 : 1,
                  })}
                >
                  <MaterialIcons
                    name="location-city"
                    size={22}
                    color={selectedCity === city ? '#6366f1' : '#64748b'}
                    style={{ marginRight: isRTL ? 0 : 14, marginLeft: isRTL ? 14 : 0 }}
                  />
                  <Text style={{
                    fontSize: 16,
                    fontWeight: selectedCity === city ? '700' : '600',
                    color: selectedCity === city ? '#6366f1' : '#1e293b',
                    flex: 1,
                    textAlign: isRTL ? 'right' : 'left',
                  }}>
                    {city}
                  </Text>
                  {selectedCity === city && (
                    <MaterialIcons name="check" size={22} color="#6366f1" />
                  )}
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Sort Modal - Keep existing */}
      <Modal
        visible={showSortModal}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setShowSortModal(false)}
      >
        <View style={{
          flex: 1,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          justifyContent: 'center',
          padding: 24,
        }}>
          <View style={{
            backgroundColor: '#ffffff',
            borderRadius: 24,
            padding: 24,
          }}>
            <Text style={{ fontSize: 22, fontWeight: '800', color: '#1e293b', marginBottom: 20, textAlign: isRTL ? 'right' : 'left' }}>
              {t('connectDoctor.sortBy')}
            </Text>
            {SORT_OPTIONS.map((option) => (
              <Pressable
                key={option.id}
                onPress={() => {
                  setSortBy(option.id);
                  setShowSortModal(false);
                  searchDoctors(1);
                }}
                style={({ pressed }) => ({
                  flexDirection: isRTL ? 'row-reverse' : 'row',
                  alignItems: 'center',
                  padding: 16,
                  borderRadius: 14,
                  backgroundColor: sortBy === option.id ? '#ede9fe' : pressed ? '#e2e8f0' : '#f8fafc',
                  marginBottom: 10,
                  borderWidth: 2,
                  borderColor: sortBy === option.id ? '#6366f1' : '#e2e8f0',
                  opacity: pressed ? 0.8 : 1,
                })}
              >
                <MaterialIcons
                  name={option.icon}
                  size={22}
                  color={sortBy === option.id ? '#6366f1' : '#64748b'}
                  style={{ marginRight: isRTL ? 0 : 14, marginLeft: isRTL ? 14 : 0 }}
                />
                <Text style={{
                  fontSize: 16,
                  fontWeight: sortBy === option.id ? '700' : '600',
                  color: sortBy === option.id ? '#6366f1' : '#1e293b',
                  flex: 1,
                  textAlign: isRTL ? 'right' : 'left',
                }}>
                  {t(`connectDoctor.sort${option.id.charAt(0).toUpperCase() + option.id.slice(1).replace('_', '')}`) || option.label}
                </Text>
                {sortBy === option.id && (
                  <MaterialIcons name="check" size={22} color="#6366f1" />
                )}
              </Pressable>
            ))}
            <Pressable
              onPress={() => setShowSortModal(false)}
              style={({ pressed }) => ({
                marginTop: 16,
                paddingVertical: 14,
                borderRadius: 14,
                backgroundColor: pressed ? '#e2e8f0' : '#f1f5f9',
                alignItems: 'center',
                justifyContent: 'center',
                borderWidth: 2,
                borderColor: pressed ? '#cbd5e1' : '#e2e8f0',
                opacity: pressed ? 0.8 : 1,
              })}
            >
              <Text style={{ color: '#64748b', fontWeight: '700', fontSize: 16 }}>
                {t('connectDoctor.close')}
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* Doctor Detail Modal */}
      <Modal
        visible={showDoctorDetail}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowDoctorDetail(false)}
      >
        <View style={{
          flex: 1,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          justifyContent: 'flex-end',
        }}>
          <View style={{
            backgroundColor: '#ffffff',
            borderTopLeftRadius: 32,
            borderTopRightRadius: 32,
            maxHeight: '90%',
            height: '90%',
            overflow: 'visible',
          }}>
            <ScrollView 
              style={{ flex: 1 }}
              contentContainerStyle={{ padding: 24, paddingBottom: 24 }}
              showsVerticalScrollIndicator={true}
              keyboardShouldPersistTaps="handled"
            >
              {selectedDoctor && (
                <>
                  <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
                    <Text style={{ fontSize: 26, fontWeight: '800', color: '#1e293b', textAlign: isRTL ? 'right' : 'left' }}>
                      {t('connectDoctor.doctorProfile')}
                    </Text>
                    <Pressable onPress={() => setShowDoctorDetail(false)}>
                      <MaterialIcons name="close" size={28} color="#64748b" />
                    </Pressable>
                  </View>

                  {/* Doctor Info */}
                  <View style={{ alignItems: 'center', marginBottom: 24 }}>
                    <View style={{
                      width: 120,
                      height: 120,
                      borderRadius: 60,
                      backgroundColor: '#e0e7ff',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginBottom: 16,
                      overflow: 'hidden',
                      borderWidth: 4,
                      borderColor: '#6366f1',
                    }}>
                      {selectedDoctor.user?.profile_picture ? (
                        <Image
                          source={{ uri: selectedDoctor.user.profile_picture }}
                          style={{ width: 120, height: 120 }}
                        />
                      ) : (
                        <MaterialIcons name="person" size={60} color="#6366f1" />
                      )}
                    </View>
                    <Text style={{ fontSize: 24, fontWeight: '800', color: '#1e293b', marginBottom: 4, textAlign: 'center' }}>
                      {selectedDoctor.user?.first_name} {selectedDoctor.user?.last_name}
                    </Text>
                    {selectedDoctor.license_number && (
                      <Text style={{ fontSize: 15, color: '#64748b', textAlign: 'center' }}>
                        {t('connectDoctor.license')}: {selectedDoctor.license_number}
                      </Text>
                    )}
                  </View>

                  {/* Specializations */}
                  {selectedDoctor.specialization && selectedDoctor.specialization.length > 0 && (
                    <View style={{ marginBottom: 24 }}>
                      <Text style={{ fontSize: 18, fontWeight: '800', color: '#1e293b', marginBottom: 16, textAlign: isRTL ? 'right' : 'left' }}>
                        {t('connectDoctor.specializations')}
                      </Text>
                      <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', flexWrap: 'wrap', gap: 10 }}>
                        {selectedDoctor.specialization.map((spec, idx) => {
                          const specData = SPECIALIZATIONS.find(s => s.id === spec) || { name: spec, color: '#6366f1', icon: 'medical-services' };
                          return (
                            <View
                              key={idx}
                              style={{
                                backgroundColor: hexToRgba(specData.color, 0.1),
                                paddingHorizontal: 14,
                                paddingVertical: 10,
                                borderRadius: 14,
                                flexDirection: isRTL ? 'row-reverse' : 'row',
                                alignItems: 'center',
                                borderWidth: 2,
                                borderColor: hexToRgba(specData.color, 0.2),
                              }}
                            >
                              <MaterialIcons
                                name={specData.icon}
                                size={20}
                                color={specData.color}
                                style={{ marginRight: isRTL ? 0 : 8, marginLeft: isRTL ? 8 : 0 }}
                              />
                              <Text style={{ fontSize: 14, fontWeight: '700', color: specData.color }}>
                                {specData.name}
                              </Text>
                            </View>
                          );
                        })}
                      </View>
                    </View>
                  )}

                  {/* Clinic Info */}
                  {(selectedDoctor.clinic_name || selectedDoctor.clinic_address) && (
                    <View style={{ marginBottom: 24 }}>
                      <Text style={{ fontSize: 18, fontWeight: '800', color: '#1e293b', marginBottom: 16, textAlign: isRTL ? 'right' : 'left' }}>
                        {t('connectDoctor.clinicInfo')}
                      </Text>
                      <View style={{
                        backgroundColor: '#f8fafc',
                        borderRadius: 20,
                        padding: 20,
                        gap: 16,
                        borderWidth: 2,
                        borderColor: '#e2e8f0',
                      }}>
                        {selectedDoctor.clinic_name && (
                          <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center' }}>
                            <View style={{
                              width: 40,
                              height: 40,
                              borderRadius: 10,
                              backgroundColor: hexToRgba('#6366f1', 0.1),
                              alignItems: 'center',
                              justifyContent: 'center',
                              marginRight: isRTL ? 0 : 14,
                              marginLeft: isRTL ? 14 : 0,
                            }}>
                              <MaterialIcons name="business" size={22} color="#6366f1" />
                            </View>
                            <Text style={{ fontSize: 15, fontWeight: '600', color: '#1e293b', flex: 1, textAlign: isRTL ? 'right' : 'left' }}>
                              {selectedDoctor.clinic_name}
                            </Text>
                          </View>
                        )}
                        {selectedDoctor.clinic_address && (
                          <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'flex-start' }}>
                            <View style={{
                              width: 40,
                              height: 40,
                              borderRadius: 10,
                              backgroundColor: hexToRgba('#6366f1', 0.1),
                              alignItems: 'center',
                              justifyContent: 'center',
                              marginRight: isRTL ? 0 : 14,
                              marginLeft: isRTL ? 14 : 0,
                              marginTop: 2,
                            }}>
                              <MaterialIcons name="location-on" size={22} color="#6366f1" />
                            </View>
                            <Text style={{ fontSize: 15, color: '#1e293b', flex: 1, textAlign: isRTL ? 'right' : 'left' }}>
                              {selectedDoctor.clinic_address}
                            </Text>
                          </View>
                        )}
                        {selectedDoctor.clinic_phone && (
                          <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center' }}>
                            <View style={{
                              width: 40,
                              height: 40,
                              borderRadius: 10,
                              backgroundColor: hexToRgba('#6366f1', 0.1),
                              alignItems: 'center',
                              justifyContent: 'center',
                              marginRight: isRTL ? 0 : 14,
                              marginLeft: isRTL ? 14 : 0,
                            }}>
                              <MaterialIcons name="phone" size={22} color="#6366f1" />
                            </View>
                            <Text style={{ fontSize: 15, color: '#1e293b', flex: 1, textAlign: isRTL ? 'right' : 'left' }}>
                              {selectedDoctor.clinic_phone}
                            </Text>
                          </View>
                        )}
                        {selectedDoctor.consultation_fee && (
                          <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center' }}>
                            <View style={{
                              width: 40,
                              height: 40,
                              borderRadius: 10,
                              backgroundColor: hexToRgba('#10b981', 0.1),
                              alignItems: 'center',
                              justifyContent: 'center',
                              marginRight: isRTL ? 0 : 14,
                              marginLeft: isRTL ? 14 : 0,
                            }}>
                              <MaterialIcons name="attach-money" size={22} color="#10b981" />
                            </View>
                            <Text style={{ fontSize: 16, fontWeight: '700', color: '#10b981', flex: 1, textAlign: isRTL ? 'right' : 'left' }}>
                              {parseFloat(selectedDoctor.consultation_fee).toFixed(0)} {t('connectDoctor.currency')}
                            </Text>
                          </View>
                        )}
                      </View>
                    </View>
                  )}

                  {/* Experience & Education */}
                  {(selectedDoctor.years_of_experience || selectedDoctor.medical_school) && (
                    <View style={{ marginBottom: 24 }}>
                      <Text style={{ fontSize: 18, fontWeight: '800', color: '#1e293b', marginBottom: 16, textAlign: isRTL ? 'right' : 'left' }}>
                        {t('connectDoctor.professionalInfo')}
                      </Text>
                      <View style={{
                        backgroundColor: '#f8fafc',
                        borderRadius: 20,
                        padding: 20,
                        gap: 16,
                        borderWidth: 2,
                        borderColor: '#e2e8f0',
                      }}>
                        {selectedDoctor.years_of_experience && (
                          <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center' }}>
                            <View style={{
                              width: 40,
                              height: 40,
                              borderRadius: 10,
                              backgroundColor: hexToRgba('#6366f1', 0.1),
                              alignItems: 'center',
                              justifyContent: 'center',
                              marginRight: isRTL ? 0 : 14,
                              marginLeft: isRTL ? 14 : 0,
                            }}>
                              <MaterialIcons name="work" size={22} color="#6366f1" />
                            </View>
                            <Text style={{ fontSize: 15, color: '#1e293b', flex: 1, textAlign: isRTL ? 'right' : 'left' }}>
                              {selectedDoctor.years_of_experience} {t('connectDoctor.yearsExperience')}
                            </Text>
                          </View>
                        )}
                        {selectedDoctor.medical_school && (
                          <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'flex-start' }}>
                            <View style={{
                              width: 40,
                              height: 40,
                              borderRadius: 10,
                              backgroundColor: hexToRgba('#6366f1', 0.1),
                              alignItems: 'center',
                              justifyContent: 'center',
                              marginRight: isRTL ? 0 : 14,
                              marginLeft: isRTL ? 14 : 0,
                              marginTop: 2,
                            }}>
                              <MaterialIcons name="school" size={22} color="#6366f1" />
                            </View>
                            <Text style={{ fontSize: 15, color: '#1e293b', flex: 1, textAlign: isRTL ? 'right' : 'left' }}>
                              {selectedDoctor.medical_school}
                            </Text>
                          </View>
                        )}
                        {selectedDoctor.languages && selectedDoctor.languages.length > 0 && (
                          <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'flex-start' }}>
                            <View style={{
                              width: 40,
                              height: 40,
                              borderRadius: 10,
                              backgroundColor: hexToRgba('#6366f1', 0.1),
                              alignItems: 'center',
                              justifyContent: 'center',
                              marginRight: isRTL ? 0 : 14,
                              marginLeft: isRTL ? 14 : 0,
                              marginTop: 2,
                            }}>
                              <MaterialIcons name="language" size={22} color="#6366f1" />
                            </View>
                            <View style={{ flex: 1 }}>
                              <Text style={{ fontSize: 15, color: '#1e293b', textAlign: isRTL ? 'right' : 'left' }}>
                                {selectedDoctor.languages.join(', ')}
                              </Text>
                            </View>
                          </View>
                        )}
                      </View>
                    </View>
                  )}

                  {/* Bio */}
                  {selectedDoctor.bio && (
                    <View style={{ marginBottom: 24 }}>
                      <Text style={{ fontSize: 18, fontWeight: '800', color: '#1e293b', marginBottom: 12, textAlign: isRTL ? 'right' : 'left' }}>
                        {t('connectDoctor.about')}
                      </Text>
                      <Text style={{ fontSize: 15, color: '#64748b', lineHeight: 24, textAlign: isRTL ? 'right' : 'left' }}>
                        {selectedDoctor.bio}
                      </Text>
                    </View>
                  )}

                </>
              )}
            </ScrollView>
            
            {/* Fixed Connect Button at Bottom - Always visible for patients */}
            {selectedDoctor && (
              <View style={{
                backgroundColor: '#ffffff',
                paddingTop: 16,
                paddingBottom: Math.max(insets.bottom, 20),
                paddingHorizontal: 24,
                borderTopWidth: 2,
                borderTopColor: '#e2e8f0',
              }}>
                {/* Only hide button if user is explicitly a doctor, otherwise show it */}
                {userRole !== 'doctor' ? (
                  <>
                    {/* Already Connected Status */}
                    {(connectedDoctors || []).some(cd => {
                      const doctorId = selectedDoctor.user_id || selectedDoctor.user?.id;
                      return cd.doctor_id === doctorId;
                    }) ? (
                      <View style={{
                        backgroundColor: '#10b981',
                        paddingVertical: 20,
                        paddingHorizontal: 24,
                        borderRadius: 16,
                        alignItems: 'center',
                        flexDirection: isRTL ? 'row-reverse' : 'row',
                        justifyContent: 'center',
                        minHeight: 60,
                        width: '100%',
                        ...shadowStyle('#10b981', 4, 0.2, 8, 2),
                      }}>
                        <MaterialIcons 
                          name="check-circle" 
                          size={24} 
                          color="#ffffff" 
                          style={{ marginRight: isRTL ? 0 : 12, marginLeft: isRTL ? 12 : 0 }} 
                        />
                        <Text style={{ 
                          fontSize: 18, 
                          fontWeight: '800', 
                          color: '#ffffff',
                          textAlign: 'center',
                        }}>
                          {t('connectDoctor.alreadyConnected')}
                        </Text>
                      </View>
                    ) : (pendingRequests || []).some(pr => {
                      const doctorId = selectedDoctor.user_id || selectedDoctor.user?.id;
                      return pr.doctor_id === doctorId;
                    }) ? (
                      <View style={{
                        backgroundColor: '#f59e0b',
                        paddingVertical: 20,
                        paddingHorizontal: 24,
                        borderRadius: 16,
                        alignItems: 'center',
                        flexDirection: isRTL ? 'row-reverse' : 'row',
                        justifyContent: 'center',
                        minHeight: 60,
                        width: '100%',
                        ...shadowStyle('#f59e0b', 4, 0.2, 8, 2),
                      }}>
                        <MaterialIcons 
                          name="schedule" 
                          size={24} 
                          color="#ffffff" 
                          style={{ marginRight: isRTL ? 0 : 12, marginLeft: isRTL ? 12 : 0 }} 
                        />
                        <Text style={{ 
                          fontSize: 18, 
                          fontWeight: '800', 
                          color: '#ffffff',
                          textAlign: 'center',
                        }}>
                          {t('connectDoctor.requestPending')}
                        </Text>
                      </View>
                    ) : (
                      <Pressable
                        onPress={async () => {
                          console.log('🔘 Connect button pressed for doctor:', selectedDoctor.user?.first_name);
                          
                          // Check if already connected or has pending request
                          const doctorId = selectedDoctor.user_id || selectedDoctor.user?.id;
                          const isAlreadyConnected = (connectedDoctors || []).some(
                            cd => cd.doctor_id === doctorId
                          );
                          const hasPendingRequest = (pendingRequests || []).some(
                            pr => pr.doctor_id === doctorId
                          );

                          if (isAlreadyConnected) {
                            Alert.alert(
                              t('connectDoctor.error'),
                              t('connectDoctor.alreadyConnectedMessage'),
                              [{ text: t('common.ok') }]
                            );
                            return;
                          }

                          if (hasPendingRequest) {
                            Alert.alert(
                              t('connectDoctor.error'),
                              t('connectDoctor.requestAlreadyPending'),
                              [
                                { 
                                  text: t('common.ok'),
                                  onPress: () => {
                                    setShowDoctorDetail(false);
                                    setActiveTab('pending');
                                  }
                                }
                              ]
                            );
                            return;
                          }
                          
                          // Double-check role before proceeding - only block if explicitly doctor
                          try {
                            const user = await authService.getCurrentUser();
                            const role = user?.role;
                            
                            console.log('🔘 Button press - role:', role, 'userRole state:', userRole);
                            
                            // Only block if role is explicitly 'doctor'
                            if (role === 'doctor') {
                              Alert.alert(
                                t('connectDoctor.error'),
                                'Only patients can connect to doctors.',
                                [{ text: t('common.ok') }]
                              );
                              return;
                            }
                            
                            // Allow for all other cases (user, patient, null, undefined, etc.)
                            handleConnect(selectedDoctor);
                          } catch (error) {
                            console.error('❌ Error checking role:', error);
                            // Default to allowing if check fails
                            handleConnect(selectedDoctor);
                          }
                        }}
                        style={({ pressed }) => [
                          {
                            backgroundColor: '#6366f1',
                            paddingVertical: 20,
                            paddingHorizontal: 24,
                            borderRadius: 16,
                            alignItems: 'center',
                            flexDirection: isRTL ? 'row-reverse' : 'row',
                            justifyContent: 'center',
                            minHeight: 60,
                            width: '100%',
                          },
                          pressed && {
                            backgroundColor: '#4f46e5',
                            opacity: 0.9,
                          },
                          shadowStyle('#6366f1', 6, 0.3, 12, 4),
                        ]}
                      >
                        <MaterialIcons 
                          name="person-add" 
                          size={24} 
                          color="#ffffff" 
                          style={{ 
                            marginRight: isRTL ? 0 : 12, 
                            marginLeft: isRTL ? 12 : 0,
                          }} 
                        />
                        <Text 
                          style={{ 
                            fontSize: 18, 
                            fontWeight: '800', 
                            color: '#ffffff',
                            textAlign: 'center',
                          }}
                        >
                          {t('connectDoctor.sendConnectionRequest')}
                        </Text>
                      </Pressable>
                    )}
                  </>
                ) : (
                    <View style={{
                      backgroundColor: '#f1f5f9',
                      paddingVertical: 16,
                      borderRadius: 14,
                      alignItems: 'center',
                    }}>
                      <Text style={{ fontSize: 15, color: '#64748b', fontWeight: '600' }}>
                        {t('connectDoctor.patientsOnly')}
                      </Text>
                    </View>
                )}
              </View>
            )}
          </View>
        </View>
      </Modal>

      {/* Connection Request Modal */}
      <Modal
        visible={showConnectionModal}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setShowConnectionModal(false)}
      >
        <View style={{
          flex: 1,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          justifyContent: 'center',
          padding: 24,
        }}>
          <View style={{
            backgroundColor: '#ffffff',
            borderRadius: 24,
            padding: 24,
            ...shadowStyle('#000', 16, 0.2, 32, 8),
          }}>
            <Text style={{ fontSize: 22, fontWeight: '800', color: '#1e293b', marginBottom: 8, textAlign: isRTL ? 'right' : 'left' }}>
              {t('connectDoctor.sendConnectionRequest')}
            </Text>
            {selectedDoctor && (
              <Text style={{ fontSize: 15, color: '#64748b', marginBottom: 24, textAlign: isRTL ? 'right' : 'left' }}>
                {t('connectDoctor.requestTo')} {selectedDoctor.user?.first_name} {selectedDoctor.user?.last_name}
              </Text>
            )}

            {/* Connection Notes */}
            <Text style={{ fontSize: 15, fontWeight: '700', color: '#1e293b', marginBottom: 10, textAlign: isRTL ? 'right' : 'left' }}>
              {t('connectDoctor.connectionNotes')} ({t('connectDoctor.optional')})
            </Text>
            <TextInput
              placeholder={t('connectDoctor.notesPlaceholder')}
              value={connectionNotes}
              onChangeText={setConnectionNotes}
              multiline
              numberOfLines={4}
              style={{
                backgroundColor: '#f8fafc',
                borderRadius: 14,
                padding: 16,
                fontSize: 15,
                borderWidth: 2,
                borderColor: '#e2e8f0',
                marginBottom: 24,
                minHeight: 120,
                textAlignVertical: 'top',
                textAlign: isRTL ? 'right' : 'left',
              }}
              placeholderTextColor="#94a3b8"
            />

            {/* Permissions */}
            <Text style={{ fontSize: 15, fontWeight: '700', color: '#1e293b', marginBottom: 14, textAlign: isRTL ? 'right' : 'left' }}>
              {t('connectDoctor.permissions')}
            </Text>
            {[
              { value: 'full_access', label: t('connectDoctor.fullAccess'), desc: t('connectDoctor.fullAccessDesc') },
              { value: 'limited_access', label: t('connectDoctor.limitedAccess'), desc: t('connectDoctor.limitedAccessDesc') },
              { value: 'emergency_only', label: t('connectDoctor.emergencyOnly'), desc: t('connectDoctor.emergencyOnlyDesc') },
            ].map((perm) => (
              <Pressable
                key={perm.value}
                onPress={() => setConnectionPermissions(perm.value)}
                style={{
                  flexDirection: isRTL ? 'row-reverse' : 'row',
                  alignItems: 'flex-start',
                  padding: 16,
                  borderRadius: 14,
                  backgroundColor: connectionPermissions === perm.value ? '#ede9fe' : '#f8fafc',
                  borderWidth: 2,
                  borderColor: connectionPermissions === perm.value ? '#6366f1' : '#e2e8f0',
                  marginBottom: 12,
                }}
              >
                <View style={{
                  width: 24,
                  height: 24,
                  borderRadius: 12,
                  borderWidth: 2,
                  borderColor: connectionPermissions === perm.value ? '#6366f1' : '#cbd5e1',
                  backgroundColor: connectionPermissions === perm.value ? '#6366f1' : 'transparent',
                  marginRight: isRTL ? 0 : 14,
                  marginLeft: isRTL ? 14 : 0,
                  marginTop: 2,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                  {connectionPermissions === perm.value && (
                    <MaterialIcons name="check" size={16} color="#ffffff" />
                  )}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 15, fontWeight: '700', color: '#1e293b', marginBottom: 6, textAlign: isRTL ? 'right' : 'left' }}>
                    {perm.label}
                  </Text>
                  <Text style={{ fontSize: 13, color: '#64748b', textAlign: isRTL ? 'right' : 'left', lineHeight: 18 }}>
                    {perm.desc}
                  </Text>
                </View>
              </Pressable>
            ))}

            {/* Actions */}
            <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', gap: 12, marginTop: 24 }}>
              <Pressable
                onPress={() => {
                  setShowConnectionModal(false);
                  setConnectionNotes('');
                }}
                style={{
                  flex: 1,
                  paddingVertical: 16,
                  borderRadius: 14,
                  backgroundColor: '#f1f5f9',
                  alignItems: 'center',
                  borderWidth: 2,
                  borderColor: '#e2e8f0',
                }}
              >
                <Text style={{ color: '#64748b', fontWeight: '700', fontSize: 16 }}>
                  {t('common.cancel')}
                </Text>
              </Pressable>
              <Pressable
                onPress={sendConnectionRequest}
                disabled={loading}
                style={{
                  flex: 1,
                  paddingVertical: 16,
                  borderRadius: 14,
                  backgroundColor: '#6366f1',
                  alignItems: 'center',
                  opacity: loading ? 0.6 : 1,
                }}
              >
                {loading ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <Text style={{ color: '#ffffff', fontWeight: '700', fontSize: 16 }}>
                    {t('connectDoctor.sendRequest')}
                  </Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Sort Bottom Sheet */}
      <SortBottomSheet
        visible={showSortModal}
        onClose={() => setShowSortModal(false)}
        options={SORT_OPTIONS}
        selectedSort={sortBy}
        onSelectSort={(sortId) => {
          setSortBy(sortId);
          searchDoctors(1);
        }}
        isRTL={isRTL}
      />

      {/* Filter Bottom Sheet */}
      <FilterBottomSheet
        visible={showSpecialtyFilter}
        onClose={() => setShowSpecialtyFilter(false)}
        specializations={SPECIALIZATIONS}
        selectedSpecializations={selectedSpecializations}
        onToggleSpecialization={toggleSpecialization}
        onApplyFilters={() => searchDoctors(1)}
        onClearFilters={() => {
          setSelectedSpecializations([]);
          setMinExperience('');
          setMaxFee('');
          setSelectedLanguages([]);
        }}
        isRTL={isRTL}
      />

      {/* Sidebar */}
      <Sidebar
        visible={sidebarVisible}
        onClose={() => setSidebarVisible(false)}
        currentScreen="/(tabs)/connect-to-doctor"
      />
    </SafeAreaView>
  );
}
