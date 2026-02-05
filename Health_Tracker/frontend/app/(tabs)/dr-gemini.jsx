import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  SafeAreaView,
  Pressable,
  Alert,
  ActivityIndicator,
  Platform,
  FlatList,
  TextInput,
  Linking,
  Image,
  Modal,
  ActionSheetIOS,
  Dimensions,
  TouchableOpacity,
  Keyboard,
  KeyboardAvoidingView,
  Animated,
  ScrollView,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import medicalChatService from '../services/medicalChatService';
import conversationReportService from '../services/conversationReportService';
import conversationSessionService from '../services/conversationSessionService';
import socialService from '../services/socialService';

const { width, height } = Dimensions.get('window');

// Modern Color Palette
const PRIMARY_COLOR = '#009688';
const PRIMARY_DARK = '#00796B';
const PRIMARY_LIGHT = '#4DB6AC';
const BACKGROUND_COLOR = '#F8F9FA';
const USER_BUBBLE_COLOR = '#00796B';
const DOCTOR_BUBBLE_COLOR = '#FFFFFF';
const TEXT_DARK = '#1F2937';
const TEXT_LIGHT = '#6B7280';
const EMERGENCY_RED = '#DC2626';
const GEMINI_COLOR = '#4285F4';
const CHATGPT_COLOR = '#10A37F';

// AI Models Configuration - Ready for future models (Gemini, ChatGPT)
// Currently only MedGemma is active, but UI structure supports easy addition of other models
const AI_MODELS = [
  { id: 'medgemma', name: 'MedGemma', color: PRIMARY_COLOR, icon: 'medical-services', active: true },
  { id: 'gemini', name: 'Gemini', color: GEMINI_COLOR, icon: 'auto-awesome', active: false }, // Future model
  { id: 'chatgpt', name: 'ChatGPT', color: CHATGPT_COLOR, icon: 'smart-toy', active: false }, // Future model
];

// Enhanced Typing Indicator with Animation
const TypingIndicator = () => {
  const [dots, setDots] = useState('');
  const fadeAnim = useRef(new Animated.Value(0.3)).current;
  
  useEffect(() => {
    const interval = setInterval(() => {
      setDots(prev => {
        if (prev === '...') return '';
        return prev + '.';
      });
    }, 500);
    
    Animated.loop(
      Animated.sequence([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 0.3,
          duration: 600,
          useNativeDriver: true,
        }),
      ])
    ).start();
    
    return () => clearInterval(interval);
  }, []);
  
  return (
    <Animated.View style={{
      backgroundColor: DOCTOR_BUBBLE_COLOR,
      paddingHorizontal: 18,
      paddingVertical: 14,
      borderRadius: 20,
      borderBottomLeftRadius: 6,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.08,
      shadowRadius: 8,
      elevation: 3,
      alignSelf: 'flex-start',
      maxWidth: '85%',
      marginBottom: 20,
      opacity: fadeAnim,
    }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={{
          width: 8,
          height: 8,
          borderRadius: 4,
          backgroundColor: PRIMARY_COLOR,
          marginLeft: 4,
        }} />
        <View style={{
          width: 8,
          height: 8,
          borderRadius: 4,
          backgroundColor: PRIMARY_COLOR,
          marginLeft: 4,
        }} />
        <View style={{
          width: 8,
          height: 8,
          borderRadius: 4,
          backgroundColor: PRIMARY_COLOR,
          marginLeft: 4,
        }} />
      </View>
    </Animated.View>
  );
};

export default function DrGemini() {
  const flatListRef = useRef(null);
  const inputRef = useRef(null);
  const [conversationHistoryVisible, setConversationHistoryVisible] = useState(false);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [sendingMessage, setSendingMessage] = useState(false);
  const [sessionStarted, setSessionStarted] = useState(false);
  const [isEmergency, setIsEmergency] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [showImageModal, setShowImageModal] = useState(false);
  const [modalImage, setModalImage] = useState(null);
  const [lastSuggestedActions, setLastSuggestedActions] = useState([]);
  const [generatingReport, setGeneratingReport] = useState(false);
  const [selectedModel] = useState('medgemma'); // Fixed to MedGemma for now, ready for future models
  const [conversationSessions, setConversationSessions] = useState([]);
  const [loadingSessions, setLoadingSessions] = useState(false);
  const [showModelSelector, setShowModelSelector] = useState(false);
  const [sessionId] = useState(() => `session-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`);
  const [showShareModal, setShowShareModal] = useState(false);
  const [shareableUsers, setShareableUsers] = useState([]);
  const [loadingShareableUsers, setLoadingShareableUsers] = useState(false);
  const [shareSearchQuery, setShareSearchQuery] = useState('');
  const insets = useSafeAreaInsets();
  const slideAnim = useRef(new Animated.Value(width)).current;

  // Initialize session on mount
  useEffect(() => {
    if (!sessionStarted) {
      startSession();
    }
    loadConversationSessions();
  }, []);

  // Auto-save conversation after each assistant response
  useEffect(() => {
    // Save when we have at least 2 messages and the last message is from assistant
    if (chatMessages.length >= 2) {
      const lastMessage = chatMessages[chatMessages.length - 1];
      if (lastMessage && lastMessage.role === 'assistant') {
        // Delay to ensure state is fully updated
        const saveTimer = setTimeout(() => {
          autoSaveConversation();
        }, 1000);
        return () => clearTimeout(saveTimer);
      }
    }
  }, [chatMessages.length]);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (chatMessages.length > 0) {
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 300);
    }
  }, [chatMessages]);

  // Handle keyboard show/hide
  useEffect(() => {
    const keyboardWillShow = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      () => {
        setTimeout(() => {
          flatListRef.current?.scrollToEnd({ animated: true });
        }, 100);
      }
    );

    return () => {
      keyboardWillShow.remove();
    };
  }, []);

  // Animate conversation history sidebar
  useEffect(() => {
    Animated.spring(slideAnim, {
      toValue: conversationHistoryVisible ? 0 : width,
      useNativeDriver: true,
      tension: 65,
      friction: 11,
    }).start();
  }, [conversationHistoryVisible]);

  const startSession = async () => {
    try {
      setSendingMessage(true);
      const response = await medicalChatService.startSession();
      
      if (response.status === 'success') {
        const { doctor_reply, suggested_actions, is_emergency } = response.data;
        
        setChatMessages([{
          role: 'assistant',
          content: doctor_reply || 'مرحباً! أنا ميدجما (MedGemma)، مساعدك الطبي الذكي. كيف يمكنني مساعدتك اليوم؟',
          suggestedActions: suggested_actions || [],
          isEmergency: is_emergency || false,
          timestamp: new Date().toISOString(),
        }]);
        
        setIsEmergency(is_emergency || false);
        setLastSuggestedActions(suggested_actions || []);
        setSessionStarted(true);
      } else {
        throw new Error(response.message || 'Failed to start session');
      }
    } catch (error) {
      console.error('Failed to start session:', error);
      Alert.alert('خطأ', 'فشل في بدء الجلسة. يرجى المحاولة مرة أخرى.');
    } finally {
      setSendingMessage(false);
    }
  };

  const loadConversationSessions = async () => {
    try {
      setLoadingSessions(true);
      console.log('📋 Loading conversation sessions...');
      const response = await conversationSessionService.getSessions({ per_page: 50, archived: false });
      console.log('📋 Sessions response:', response);
      
      if (response.status === 'success') {
        const sessions = response.data?.sessions || response.data || [];
        console.log('📋 Loaded sessions:', sessions.length);
        setConversationSessions(sessions);
      } else {
        console.warn('⚠️ Unexpected response format:', response);
        setConversationSessions([]);
      }
    } catch (error) {
      console.error('❌ Failed to load sessions:', error);
      Alert.alert('خطأ', 'فشل في تحميل المحادثات. يرجى المحاولة مرة أخرى.');
      setConversationSessions([]);
    } finally {
      setLoadingSessions(false);
    }
  };

  const autoSaveConversation = async () => {
    if (chatMessages.length < 2) {
      console.log('⏭️ Skipping save: less than 2 messages');
      return;
    }
    
    try {
      console.log('💾 Starting auto-save...', { 
        sessionId, 
        messageCount: chatMessages.length,
        messages: chatMessages.map(m => ({ role: m.role, hasContent: !!m.content }))
      });
      
      const messages = chatMessages.map(msg => ({
        role: msg.role,
        content: msg.content || '',
      }));
      
      const response = await conversationSessionService.saveSession(sessionId, messages, null, selectedModel);
      console.log('✅ Conversation auto-saved successfully:', response);
      
      // Reload sessions list if history sidebar is open
      if (conversationHistoryVisible) {
        loadConversationSessions();
      }
    } catch (error) {
      console.error('❌ Auto-save failed:', error);
      console.error('Error details:', error.message, error.response?.data);
      // Don't show alert for auto-save failures, just log
    }
  };

  const loadConversation = async (session) => {
    try {
      const response = await conversationSessionService.getSession(session.session_id);
      if (response.status === 'success') {
        const sessionData = response.data;
        setChatMessages(sessionData.messages || []);
        // Note: selectedModel is fixed to 'medgemma' for now
        // When other models are added, this can be updated
        setConversationHistoryVisible(false);
        Alert.alert('نجح', 'تم تحميل المحادثة بنجاح');
      }
    } catch (error) {
      console.error('Failed to load conversation:', error);
      Alert.alert('خطأ', 'فشل في تحميل المحادثة');
    }
  };

  const deleteConversation = async (sessionIdToDelete) => {
    Alert.alert(
      'حذف المحادثة',
      'هل أنت متأكد من حذف هذه المحادثة؟',
      [
        { text: 'إلغاء', style: 'cancel' },
        {
          text: 'حذف',
          style: 'destructive',
          onPress: async () => {
            try {
              await conversationSessionService.deleteSession(sessionIdToDelete);
              loadConversationSessions();
              Alert.alert('نجح', 'تم حذف المحادثة');
            } catch (error) {
              console.error('Failed to delete:', error);
              Alert.alert('خطأ', 'فشل في حذف المحادثة');
            }
          },
        },
      ]
    );
  };

  const requestImagePermissions = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert(
        'إذن مطلوب',
        'يحتاج التطبيق إلى إذن الكاميرا لالتقاط الصور للاستشارة الطبية.'
      );
      return false;
    }
    return true;
  };

  const handleImagePicker = () => {
    if (Platform.OS === 'web') {
      pickFromGallery();
      return;
    }
    if (Platform.OS === 'ios' && typeof ActionSheetIOS !== 'undefined') {
      try {
        ActionSheetIOS.showActionSheetWithOptions(
          {
            options: ['إلغاء', 'التقاط صورة', 'اختيار من المعرض'],
            cancelButtonIndex: 0,
          },
          (buttonIndex) => {
            if (buttonIndex === 1) takePhoto();
            else if (buttonIndex === 2) pickFromGallery();
          }
        );
      } catch {
        Alert.alert('اختر صورة', 'اختر خياراً', [
          { text: 'إلغاء', style: 'cancel' },
          { text: 'التقاط صورة', onPress: takePhoto },
          { text: 'اختيار من المعرض', onPress: pickFromGallery },
        ]);
      }
      return;
    }
    Alert.alert('اختر صورة', 'اختر خياراً', [
      { text: 'إلغاء', style: 'cancel' },
      { text: 'التقاط صورة', onPress: takePhoto },
      { text: 'اختيار من المعرض', onPress: pickFromGallery },
    ]);
  };

  const takePhoto = async () => {
    const hasPermission = await requestImagePermissions();
    if (!hasPermission) return;

    try {
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: false,
        quality: 0.9,
      });

      if (!result.canceled && result.assets[0]) {
        setSelectedImage(result.assets[0].uri);
      }
    } catch (error) {
      console.error('Camera error:', error);
      Alert.alert('خطأ', 'فشل في التقاط الصورة');
    }
  };

  const pickFromGallery = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: false,
        quality: 0.9,
      });

      if (!result.canceled && result.assets[0]) {
        setSelectedImage(result.assets[0].uri);
      }
    } catch (error) {
      console.error('Image picker error:', error);
      Alert.alert('خطأ', 'فشل في اختيار الصورة');
    }
  };

  const sendMessage = async (message, imageUri = null) => {
    if (!message.trim() && !imageUri) return;

    const userMessage = message.trim() || 'يرجى تحليل هذه الصورة';
    setChatInput('');
    if (imageUri) {
      setSelectedImage(null);
    }
    Keyboard.dismiss();
    setSendingMessage(true);
    setUploadingImage(!!imageUri);
    setLastSuggestedActions([]);
    
    const newUserMessage = {
      role: 'user',
      content: userMessage,
      imageUri: imageUri || null,
      timestamp: new Date().toISOString(),
    };
    
    const conversationHistory = chatMessages.map(msg => ({
      role: msg.role === 'user' ? 'user' : 'assistant',
      content: msg.content || ''
    })).filter(msg => msg.content.trim() !== '');
    
    setChatMessages(prev => [...prev, newUserMessage]);

    try {
      const response = await medicalChatService.sendMessage(userMessage, conversationHistory, imageUri);

      if (response.status === 'success') {
        const { doctor_reply, suggested_actions, is_emergency } = response.data || {};
        
        setChatMessages(prev => [...prev, {
          role: 'assistant',
          content: doctor_reply || 'لقد تلقيت رسالتك. دعني أساعدك في ذلك.',
          suggestedActions: suggested_actions || [],
          isEmergency: is_emergency || false,
          timestamp: new Date().toISOString(),
        }]);
        
        setIsEmergency(is_emergency || false);
        setLastSuggestedActions(suggested_actions || []);

        // Auto-save after response (with a small delay to ensure state is updated)
        setTimeout(() => {
          autoSaveConversation();
        }, 500);

        if (is_emergency) {
          Alert.alert(
            '🚨 حالة طوارئ',
            'يبدو أن هذه حالة تهدد الحياة. يرجى الاتصال بخدمات الطوارئ (911) فوراً!',
            [
              { text: 'إلغاء', style: 'cancel' },
              { 
                text: 'اتصل بـ 911', 
                style: 'destructive',
                onPress: () => Linking.openURL('tel:911')
              }
            ]
          );
        }
      } else {
        throw new Error(response.message || 'Failed to get response');
      }
    } catch (error) {
      console.error('Chat error:', error);
      Alert.alert('خطأ', 'فشل في إرسال الرسالة. يرجى المحاولة مرة أخرى.');
      setChatMessages(prev => prev.slice(0, -1));
    } finally {
      setSendingMessage(false);
      setUploadingImage(false);
    }
  };

  const handleSuggestedAction = (action) => {
    setLastSuggestedActions([]);
    sendMessage(action);
  };

  const toggleConversationHistory = async () => {
    const willOpen = !conversationHistoryVisible;
    setConversationHistoryVisible(willOpen);
    
    if (willOpen) {
      // First, save current conversation if it exists
      if (chatMessages.length >= 2) {
        console.log('💾 Saving current conversation before opening history...');
        try {
          await autoSaveConversation();
          console.log('✅ Current conversation saved');
        } catch (error) {
          console.error('❌ Failed to save current conversation:', error);
        }
      }
      
      // Then load all sessions
      console.log('📋 Loading conversation sessions...');
      await loadConversationSessions();
    }
  };

  const handleEmergency = () => {
    Alert.alert(
      '🚨 خدمات الطوارئ',
      'هل تريد الاتصال بخدمات الطوارئ (911)؟',
      [
        { text: 'إلغاء', style: 'cancel' },
        { 
          text: 'اتصل بـ 911', 
          style: 'destructive',
          onPress: () => Linking.openURL('tel:911')
        }
      ]
    );
  };

  const openImageModal = (imageUri) => {
    setModalImage(imageUri);
    setShowImageModal(true);
  };

  const formatTime = (timestamp) => {
    if (!timestamp) return '';
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now - date;
    const minutes = Math.floor(diff / 60000);
    
    if (minutes < 1) return 'الآن';
    if (minutes < 60) return `منذ ${minutes} دقيقة`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `منذ ${hours} ساعة`;
    return date.toLocaleDateString('ar-SA', { month: 'short', day: 'numeric' });
  };

  const formatSessionDate = (timestamp) => {
    if (!timestamp) return '';
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now - date;
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    
    if (days === 0) return 'اليوم';
    if (days === 1) return 'أمس';
    if (days < 7) return `منذ ${days} أيام`;
    return date.toLocaleDateString('ar-SA', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const loadShareableUsers = async (searchQuery = '') => {
    try {
      setLoadingShareableUsers(true);
      const response = await socialService.getShareableUsers(searchQuery);
      if (response.status === 'success') {
        setShareableUsers(response.data || []);
      }
    } catch (error) {
      console.error('Failed to load shareable users:', error);
      Alert.alert('خطأ', 'فشل في تحميل المستخدمين');
    } finally {
      setLoadingShareableUsers(false);
    }
  };

  const handleShareConversation = async (receiverId) => {
    try {
      const response = await socialService.shareConversation(sessionId, receiverId);
      if (response.status === 'success') {
        Alert.alert('نجح', 'تم مشاركة المحادثة بنجاح');
        setShowShareModal(false);
        setShareSearchQuery('');
      } else {
        throw new Error(response.message || 'Failed to share');
      }
    } catch (error) {
      console.error('Failed to share conversation:', error);
      Alert.alert('خطأ', 'فشل في مشاركة المحادثة');
    }
  };

  const openShareModal = async () => {
    if (chatMessages.length < 2) {
      Alert.alert('تنبيه', 'يجب أن يكون هناك محادثة على الأقل قبل المشاركة.');
      return;
    }
    setShowShareModal(true);
    await loadShareableUsers();
  };

  const handleGenerateReport = async () => {
    if (chatMessages.length < 2) {
      Alert.alert('تنبيه', 'يجب أن يكون هناك محادثة على الأقل قبل إنشاء التقرير.');
      return;
    }

    Alert.alert(
      'إنشاء تقرير',
      'هل تريد إنشاء تقرير شامل من هذه المحادثة؟ سيتضمن التقرير ملخصاً بالعربية وتنسيق FHIR للمستشفيات.',
      [
        { text: 'إلغاء', style: 'cancel' },
        {
          text: 'إنشاء',
          onPress: async () => {
            try {
              setGeneratingReport(true);

              const conversationData = chatMessages.map(msg => ({
                role: msg.role === 'user' ? 'user' : 'assistant',
                content: msg.content || '',
              }));

              const response = await conversationReportService.generateReport(conversationData, sessionId);

              if (response.status === 'success') {
                Alert.alert(
                  'نجح!',
                  'تم إنشاء التقرير بنجاح. يمكنك عرضه من صفحة التقارير.',
                  [
                    { text: 'حسناً' },
                    {
                      text: 'عرض التقارير',
                      onPress: () => router.push('/(tabs)/conversation-reports'),
                    },
                  ]
                );
              } else {
                throw new Error(response.message || 'Failed to generate report');
              }
            } catch (error) {
              console.error('Failed to generate report:', error);
              Alert.alert('خطأ', 'فشل في إنشاء التقرير. يرجى المحاولة مرة أخرى.');
            } finally {
              setGeneratingReport(false);
            }
          },
        },
      ]
    );
  };

  const renderMessage = ({ item: msg, index }) => {
    const isUser = msg.role === 'user';
    const showSuggestedActions = !isUser && index === chatMessages.length - 1 && lastSuggestedActions.length > 0;
    const currentModel = AI_MODELS.find(m => m.id === selectedModel);

    return (
      <View style={{ marginBottom: 20 }}>
        <View style={{
          flexDirection: 'row',
          alignSelf: isUser ? 'flex-end' : 'flex-start',
          maxWidth: '85%',
          alignItems: 'flex-end',
        }}>
          {/* AI Avatar with Gradient */}
          {!isUser && (
            <LinearGradient
              colors={[currentModel?.color || PRIMARY_COLOR, currentModel?.color + 'DD' || PRIMARY_DARK]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: 8,
                marginBottom: 4,
                shadowColor: currentModel?.color || PRIMARY_COLOR,
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.3,
                shadowRadius: 4,
                elevation: 3,
              }}
            >
              <MaterialIcons name={currentModel?.icon || 'medical-services'} size={22} color="#FFFFFF" />
            </LinearGradient>
          )}

          {/* Message Bubble */}
          <View style={{ flex: 1 }}>
            <Pressable
              style={{
                backgroundColor: isUser ? USER_BUBBLE_COLOR : DOCTOR_BUBBLE_COLOR,
                paddingHorizontal: 18,
                paddingVertical: 14,
                borderRadius: 20,
                borderTopRightRadius: isUser ? 6 : 20,
                borderTopLeftRadius: isUser ? 20 : 6,
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: isUser ? 0.1 : 0.08,
                shadowRadius: 8,
                elevation: 3,
              }}
            >
              {/* Image Display */}
              {msg.imageUri && (
                <TouchableOpacity
                  activeOpacity={0.9}
                  onPress={() => openImageModal(msg.imageUri)}
                  style={{
                    marginBottom: 12,
                    borderRadius: 12,
                    overflow: 'hidden',
                    backgroundColor: isUser ? 'rgba(255,255,255,0.2)' : '#f3f4f6',
                    borderWidth: 1,
                    borderColor: isUser ? 'rgba(255,255,255,0.3)' : '#e5e7eb',
                  }}
                >
                  <Image
                    source={{ uri: msg.imageUri }}
                    style={{
                      width: Math.min(width * 0.6, 250),
                      height: Math.min(width * 0.6 * 0.75, 187),
                      resizeMode: 'cover',
                    }}
                  />
                  <View style={{
                    position: 'absolute',
                    bottom: 0,
                    left: 0,
                    right: 0,
                    backgroundColor: 'rgba(0,0,0,0.6)',
                    padding: 8,
                    flexDirection: 'row',
                    alignItems: 'center',
                  }}>
                    <MaterialIcons name="zoom-in" size={16} color="#ffffff" style={{ marginRight: 6 }} />
                    <Text style={{ color: '#ffffff', fontSize: 11, fontWeight: '600' }}>
                      اضغط لعرض الصورة كاملة
                    </Text>
                  </View>
                </TouchableOpacity>
              )}

              <Text style={{
                fontSize: 15,
                color: isUser ? '#FFFFFF' : TEXT_DARK,
                lineHeight: 22,
                fontWeight: isUser ? '500' : '400',
                textAlign: 'right',
              }}>
                {msg.content}
              </Text>

              {msg.timestamp && (
                <Text style={{
                  fontSize: 11,
                  color: isUser ? 'rgba(255,255,255,0.7)' : TEXT_LIGHT,
                  marginTop: 6,
                  textAlign: 'right',
                }}>
                  {formatTime(msg.timestamp)}
                </Text>
              )}
            </Pressable>

            {/* Suggested Actions Chips */}
            {showSuggestedActions && (
              <View style={{ marginTop: 12 }}>
                <FlatList
                  data={lastSuggestedActions}
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ paddingRight: 8 }}
                  keyExtractor={(item, idx) => `action-${idx}`}
                  renderItem={({ item: action }) => (
                    <Pressable
                      onPress={() => handleSuggestedAction(action)}
                      style={{
                        backgroundColor: '#E0F2F1',
                        paddingHorizontal: 16,
                        paddingVertical: 10,
                        borderRadius: 20,
                        borderWidth: 1.5,
                        borderColor: PRIMARY_COLOR,
                        marginRight: 8,
                        shadowColor: PRIMARY_COLOR,
                        shadowOffset: { width: 0, height: 2 },
                        shadowOpacity: 0.1,
                        shadowRadius: 4,
                        elevation: 2,
                      }}
                    >
                      <Text style={{ fontSize: 13, color: PRIMARY_DARK, fontWeight: '600' }}>
                        {action}
                      </Text>
                    </Pressable>
                  )}
                />
              </View>
            )}
          </View>
        </View>
      </View>
    );
  };

  const renderConversationSession = ({ item: session }) => {
    const modelInfo = AI_MODELS.find(m => m.id === session.ai_model) || AI_MODELS[0];
    const preview = session.messages && session.messages.length > 0
      ? (session.messages[session.messages.length - 1]?.content || '').substring(0, 50)
      : 'لا توجد رسائل';

    return (
      <Pressable
        onPress={() => loadConversation(session)}
        style={{
          backgroundColor: '#FFFFFF',
          padding: 16,
          borderRadius: 16,
          marginBottom: 12,
          borderWidth: 1,
          borderColor: '#E5E7EB',
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.05,
          shadowRadius: 4,
          elevation: 2,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
            <LinearGradient
              colors={[modelInfo.color, modelInfo.color + 'DD']}
              style={{
                width: 36,
                height: 36,
                borderRadius: 18,
                alignItems: 'center',
                justifyContent: 'center',
                marginLeft: 12,
              }}
            >
              <MaterialIcons name={modelInfo.icon} size={18} color="#FFFFFF" />
            </LinearGradient>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 15, fontWeight: '700', color: TEXT_DARK, marginBottom: 4 }}>
                {session.title || 'محادثة جديدة'}
              </Text>
              <Text style={{ fontSize: 12, color: TEXT_LIGHT }}>
                {formatSessionDate(session.last_message_at || session.created_at)}
              </Text>
            </View>
          </View>
          <Pressable
            onPress={() => deleteConversation(session.session_id)}
            style={{
              width: 32,
              height: 32,
              borderRadius: 16,
              backgroundColor: '#FEE2E2',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <MaterialIcons name="delete-outline" size={18} color={EMERGENCY_RED} />
          </Pressable>
        </View>
        <Text style={{ fontSize: 13, color: TEXT_LIGHT, textAlign: 'right' }} numberOfLines={2}>
          {preview}...
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 }}>
          <Text style={{ fontSize: 11, color: TEXT_LIGHT }}>
            {session.message_count || 0} رسالة
          </Text>
          <View style={{
            width: 4,
            height: 4,
            borderRadius: 2,
            backgroundColor: TEXT_LIGHT,
            marginHorizontal: 8,
          }} />
          <Text style={{ fontSize: 11, color: modelInfo.color, fontWeight: '600' }}>
            {modelInfo.name}
          </Text>
        </View>
      </Pressable>
    );
  };

  const currentModel = AI_MODELS.find(m => m.id === selectedModel) || AI_MODELS[0];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: BACKGROUND_COLOR }}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
      >
        {/* Modern Gradient Header */}
        <LinearGradient
          colors={[currentModel.color, currentModel.color + 'DD']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{
            paddingTop: insets.top,
            paddingHorizontal: 20,
            paddingBottom: 16,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.15,
            shadowRadius: 8,
            elevation: 6,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Pressable
                onPress={() => router.replace('/(tabs)/home')}
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 22,
                  backgroundColor: 'rgba(255,255,255,0.2)',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <MaterialIcons name="arrow-back" size={24} color="#FFFFFF" />
              </Pressable>
              <Pressable
                onPress={toggleConversationHistory}
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 22,
                  backgroundColor: 'rgba(255,255,255,0.2)',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <MaterialIcons name="history" size={24} color="#FFFFFF" />
              </Pressable>
            </View>

            <View style={{ flex: 1, marginHorizontal: 16, alignItems: 'center' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontSize: 22, fontWeight: '800', color: '#FFFFFF', marginRight: 8 }}>
                  Dr. {currentModel.name}
                </Text>
                <View style={{
                  width: 10,
                  height: 10,
                  borderRadius: 5,
                  backgroundColor: '#10B981',
                  borderWidth: 2,
                  borderColor: '#FFFFFF',
                }} />
              </View>
              <Text style={{ fontSize: 12, color: 'rgba(255,255,255,0.9)', marginTop: 4, fontWeight: '500' }}>
                مساعد طبي ذكي
              </Text>
              {/* Future: Model switcher will appear here when other models are added */}
              {/* <Pressable
                onPress={() => setShowModelSelector(!showModelSelector)}
                style={{ marginTop: 4 }}
              >
                <Text style={{ fontSize: 10, color: 'rgba(255,255,255,0.7)' }}>
                  تبديل النموذج
                </Text>
              </Pressable> */}
            </View>

            <Pressable
              onPress={() => router.push('/(tabs)/conversation-reports')}
              style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                backgroundColor: PRIMARY_COLOR,
                alignItems: 'center',
                justifyContent: 'center',
                shadowColor: PRIMARY_COLOR,
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.3,
                shadowRadius: 8,
                elevation: 6,
              }}
            >
              <MaterialIcons name="description" size={24} color="#FFFFFF" />
            </Pressable>
          </View>

          {/* Model Selector Dropdown - Ready for future models */}
          {/* When Gemini/ChatGPT are added, uncomment and activate this section */}
          {false && showModelSelector && (
            <View style={{
              marginTop: 12,
              backgroundColor: '#FFFFFF',
              borderRadius: 16,
              padding: 8,
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.1,
              shadowRadius: 8,
              elevation: 4,
            }}>
              {AI_MODELS.filter(m => m.active).map((model) => (
                <Pressable
                  key={model.id}
                  onPress={() => {
                    // setSelectedModel(model.id);
                    setShowModelSelector(false);
                    // Alert.alert('تنبيه', `تم التبديل إلى ${model.name}`);
                  }}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    padding: 12,
                    borderRadius: 12,
                    backgroundColor: selectedModel === model.id ? model.color + '15' : 'transparent',
                    marginBottom: 4,
                  }}
                >
                  <LinearGradient
                    colors={[model.color, model.color + 'DD']}
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 16,
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginLeft: 12,
                    }}
                  >
                    <MaterialIcons name={model.icon} size={18} color="#FFFFFF" />
                  </LinearGradient>
                  <Text style={{
                    fontSize: 15,
                    fontWeight: selectedModel === model.id ? '700' : '500',
                    color: TEXT_DARK,
                    flex: 1,
                  }}>
                    {model.name}
                  </Text>
                  {selectedModel === model.id && (
                    <MaterialIcons name="check-circle" size={20} color={model.color} />
                  )}
                </Pressable>
              ))}
            </View>
          )}
        </LinearGradient>

        {/* Emergency Banner */}
        {isEmergency && (
          <View style={{
            backgroundColor: '#FEE2E2',
            borderLeftWidth: 4,
            borderLeftColor: EMERGENCY_RED,
            padding: 16,
            marginHorizontal: 20,
            marginTop: 12,
            marginBottom: 8,
            borderRadius: 12,
            shadowColor: EMERGENCY_RED,
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.2,
            shadowRadius: 8,
            elevation: 4,
          }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <MaterialIcons name="warning" size={28} color={EMERGENCY_RED} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={{ color: '#991B1B', fontWeight: '800', fontSize: 15, marginBottom: 4, textAlign: 'right' }}>
                  🚨 تنبيه: هذه حالة قد تكون طارئة
                </Text>
                <Text style={{ color: '#B91C1C', fontWeight: '600', fontSize: 13, textAlign: 'right' }}>
                  يرجى التوجه للمشفى فوراً
                </Text>
              </View>
              <Pressable
                onPress={handleEmergency}
                style={{
                  backgroundColor: EMERGENCY_RED,
                  paddingHorizontal: 16,
                  paddingVertical: 10,
                  borderRadius: 20,
                  marginLeft: 8,
                }}
              >
                <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 14 }}>اتصل بـ 911</Text>
              </Pressable>
            </View>
          </View>
        )}

        {/* Chat Messages */}
        {!sessionStarted && sendingMessage ? (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 60 }}>
            <LinearGradient
              colors={[currentModel.color, currentModel.color + 'DD']}
              style={{
                width: 80,
                height: 80,
                borderRadius: 40,
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 20,
              }}
            >
              <ActivityIndicator size="large" color="#FFFFFF" />
            </LinearGradient>
            <Text style={{ marginTop: 16, color: TEXT_LIGHT, fontSize: 15, fontWeight: '600' }}>
              Starting {currentModel.name} session...
            </Text>
          </View>
        ) : (
          <FlatList
            ref={flatListRef}
            data={chatMessages}
            renderItem={renderMessage}
            keyExtractor={(item, index) => `msg-${index}`}
            contentContainerStyle={{ padding: 20, paddingBottom: 100 }}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="interactive"
            ListFooterComponent={
              sendingMessage ? <TypingIndicator /> : null
            }
          />
        )}

        {/* Action Buttons: Share & Generate Report */}
        {chatMessages.length >= 2 && (
          <View style={{
            backgroundColor: '#FFFFFF',
            borderTopWidth: 1,
            borderTopColor: '#E5E7EB',
            paddingVertical: 12,
            paddingHorizontal: 20,
            flexDirection: 'row',
            gap: 12,
          }}>
            <Pressable
              onPress={openShareModal}
              style={{
                flex: 1,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: PRIMARY_LIGHT,
                paddingVertical: 14,
                paddingHorizontal: 20,
                borderRadius: 16,
                shadowColor: PRIMARY_COLOR,
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.2,
                shadowRadius: 4,
                elevation: 3,
              }}
            >
              <MaterialIcons name="share" size={20} color="#FFFFFF" style={{ marginRight: 8 }} />
              <Text style={{ color: '#FFFFFF', fontWeight: '600', fontSize: 15 }}>
                مشاركة
              </Text>
            </Pressable>
            
            <Pressable
              onPress={handleGenerateReport}
              disabled={generatingReport}
              style={{
                flex: 1,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: PRIMARY_COLOR,
                paddingVertical: 14,
                paddingHorizontal: 20,
                borderRadius: 16,
                shadowColor: PRIMARY_COLOR,
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.3,
                shadowRadius: 8,
                elevation: 5,
                opacity: generatingReport ? 0.6 : 1,
              }}
            >
              {generatingReport ? (
                <>
                  <ActivityIndicator size="small" color="#FFFFFF" style={{ marginRight: 8 }} />
                  <Text style={{ color: '#FFFFFF', fontSize: 15, fontWeight: '700' }}>
                    جاري الإنشاء...
                  </Text>
                </>
              ) : (
                <>
                  <MaterialIcons name="description" size={20} color="#FFFFFF" style={{ marginRight: 8 }} />
                  <Text style={{ color: '#FFFFFF', fontSize: 15, fontWeight: '700' }}>
                    إنشاء تقرير
                  </Text>
                </>
              )}
            </Pressable>
          </View>
        )}

        {/* Modern Chat Input */}
        <View style={{
          backgroundColor: '#FFFFFF',
          borderTopWidth: 1,
          borderTopColor: '#E5E7EB',
          paddingTop: 12,
          paddingBottom: insets.bottom + 12,
          paddingHorizontal: 16,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: -2 },
          shadowOpacity: 0.05,
          shadowRadius: 8,
          elevation: 8,
        }}>
          {selectedImage && (
            <View style={{
              marginBottom: 12,
              borderRadius: 12,
              overflow: 'hidden',
              backgroundColor: '#f3f4f6',
              position: 'relative',
              borderWidth: 2,
              borderColor: PRIMARY_COLOR,
            }}>
              <Image
                source={{ uri: selectedImage }}
                style={{
                  width: '100%',
                  height: 150,
                  resizeMode: 'cover',
                }}
              />
              <Pressable
                onPress={() => setSelectedImage(null)}
                style={{
                  position: 'absolute',
                  top: 8,
                  right: 8,
                  width: 32,
                  height: 32,
                  borderRadius: 16,
                  backgroundColor: 'rgba(0,0,0,0.6)',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <MaterialIcons name="close" size={20} color="#FFFFFF" />
              </Pressable>
            </View>
          )}

          <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
            <Pressable
              onPress={handleImagePicker}
              disabled={uploadingImage || sendingMessage || !sessionStarted}
              style={{
                width: 48,
                height: 48,
                borderRadius: 24,
                backgroundColor: '#F3F4F6',
                alignItems: 'center',
                justifyContent: 'center',
                borderWidth: 1.5,
                borderColor: '#E5E7EB',
                marginRight: 10,
              }}
            >
              {uploadingImage ? (
                <ActivityIndicator size="small" color={PRIMARY_COLOR} />
              ) : (
                <MaterialIcons name="attach-file" size={22} color={PRIMARY_COLOR} />
              )}
            </Pressable>

            <View style={{
              flex: 1,
              backgroundColor: '#F9FAFB',
              borderRadius: 26,
              paddingHorizontal: 18,
              borderWidth: 1.5,
              borderColor: chatInput.trim() ? PRIMARY_COLOR : '#E5E7EB',
              minHeight: 48,
              maxHeight: 120,
              justifyContent: 'center',
            }}>
              <TextInput
                ref={inputRef}
                value={chatInput}
                onChangeText={setChatInput}
                placeholder="وصف أعراضك أو ارفع صورة..."
                placeholderTextColor={TEXT_LIGHT}
                style={{
                  fontSize: 15,
                  color: TEXT_DARK,
                  paddingVertical: 12,
                  fontWeight: '400',
                  textAlignVertical: 'center',
                  maxHeight: 96,
                  textAlign: 'right',
                }}
                multiline
                textAlignVertical="center"
                onSubmitEditing={() => {
                  if (chatInput.trim() && !sendingMessage) {
                    sendMessage(chatInput);
                  }
                }}
                editable={sessionStarted && !sendingMessage && !uploadingImage}
                blurOnSubmit={false}
              />
            </View>

            <Pressable
              onPress={() => {
                const messageToSend = chatInput.trim() || (selectedImage ? 'يرجى تحليل هذه الصورة' : '');
                sendMessage(messageToSend, selectedImage || null);
              }}
              disabled={sendingMessage || (!chatInput.trim() && !selectedImage) || !sessionStarted || uploadingImage}
              style={{
                width: 48,
                height: 48,
                borderRadius: 24,
                backgroundColor: (chatInput.trim() || selectedImage) && sessionStarted && !uploadingImage ? PRIMARY_COLOR : '#E5E7EB',
                alignItems: 'center',
                justifyContent: 'center',
                marginLeft: 10,
                shadowColor: PRIMARY_COLOR,
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.3,
                shadowRadius: 8,
                elevation: 4,
              }}
            >
              {sendingMessage || uploadingImage ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <MaterialIcons name="send" size={22} color="#FFFFFF" />
              )}
            </Pressable>
          </View>
        </View>

        {/* Conversation History Sidebar */}
        <Animated.View
          style={{
            position: 'absolute',
            top: 0,
            right: 0,
            bottom: 0,
            width: width * 0.85,
            backgroundColor: '#FFFFFF',
            transform: [{ translateX: slideAnim }],
            shadowColor: '#000',
            shadowOffset: { width: -2, height: 0 },
            shadowOpacity: 0.25,
            shadowRadius: 8,
            elevation: 10,
            zIndex: 1000,
          }}
        >
          <LinearGradient
            colors={[PRIMARY_COLOR, PRIMARY_DARK]}
            style={{
              paddingTop: insets.top + 20,
              paddingBottom: 20,
              paddingHorizontal: 20,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text style={{ fontSize: 22, fontWeight: '800', color: '#FFFFFF' }}>
                سجل المحادثات
              </Text>
              <Pressable
                onPress={toggleConversationHistory}
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 18,
                  backgroundColor: 'rgba(255,255,255,0.2)',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <MaterialIcons name="close" size={24} color="#FFFFFF" />
              </Pressable>
            </View>
          </LinearGradient>

          {loadingSessions ? (
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 60 }}>
              <ActivityIndicator size="large" color={PRIMARY_COLOR} />
            </View>
          ) : conversationSessions.length === 0 ? (
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 60 }}>
              <MaterialIcons name="chat-bubble-outline" size={64} color={TEXT_LIGHT} />
              <Text style={{ fontSize: 16, color: TEXT_LIGHT, marginTop: 16, textAlign: 'center' }}>
                لا توجد محادثات محفوظة
              </Text>
            </View>
          ) : (
            <FlatList
              data={conversationSessions}
              renderItem={renderConversationSession}
              keyExtractor={(item) => item.session_id}
              contentContainerStyle={{ padding: 20 }}
              showsVerticalScrollIndicator={false}
            />
          )}
        </Animated.View>

        {/* Backdrop for Conversation History */}
        {conversationHistoryVisible && (
          <Pressable
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: 'rgba(0,0,0,0.5)',
              zIndex: 999,
            }}
            onPress={toggleConversationHistory}
          />
        )}

        {/* Image Preview Modal */}
        <Modal
          visible={showImageModal}
          transparent={true}
          animationType="fade"
          onRequestClose={() => setShowImageModal(false)}
        >
          <View style={{
            flex: 1,
            backgroundColor: 'rgba(0,0,0,0.9)',
            justifyContent: 'center',
            alignItems: 'center',
          }}>
            <Pressable
              style={{
                position: 'absolute',
                top: insets.top + 20,
                right: 20,
                width: 44,
                height: 44,
                borderRadius: 22,
                backgroundColor: 'rgba(255,255,255,0.2)',
                alignItems: 'center',
                justifyContent: 'center',
              }}
              onPress={() => setShowImageModal(false)}
            >
              <MaterialIcons name="close" size={28} color="#ffffff" />
            </Pressable>
            
            {modalImage && (
              <Image
                source={{ uri: modalImage }}
                style={{
                  width: width - 40,
                  height: width - 40,
                  resizeMode: 'contain',
                  borderRadius: 12,
                }}
              />
            )}
          </View>
        </Modal>

        {/* Share Conversation Modal */}
        <Modal
          visible={showShareModal}
          animationType="slide"
          transparent={true}
          onRequestClose={() => setShowShareModal(false)}
        >
          <View style={{
            flex: 1,
            backgroundColor: 'rgba(0,0,0,0.5)',
            justifyContent: 'flex-end',
          }}>
            <View style={{
              backgroundColor: '#FFFFFF',
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
              maxHeight: height * 0.8,
              paddingTop: 20,
            }}>
              {/* Header */}
              <View style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingHorizontal: 20,
                paddingBottom: 16,
                borderBottomWidth: 1,
                borderBottomColor: '#E5E7EB',
              }}>
                <Text style={{ fontSize: 20, fontWeight: '700', color: TEXT_DARK }}>
                  مشاركة المحادثة
                </Text>
                <Pressable onPress={() => setShowShareModal(false)}>
                  <MaterialIcons name="close" size={28} color={TEXT_DARK} />
                </Pressable>
              </View>

              {/* Search Bar */}
              <View style={{ paddingHorizontal: 20, paddingVertical: 12 }}>
                <View style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  backgroundColor: '#F3F4F6',
                  borderRadius: 12,
                  paddingHorizontal: 16,
                  paddingVertical: 12,
                }}>
                  <MaterialIcons name="search" size={20} color={TEXT_LIGHT} />
                  <TextInput
                    placeholder="ابحث برقم الهاتف أو الاسم..."
                    value={shareSearchQuery}
                    onChangeText={(text) => {
                      setShareSearchQuery(text);
                      loadShareableUsers(text);
                    }}
                    style={{
                      flex: 1,
                      marginLeft: 12,
                      fontSize: 15,
                      color: TEXT_DARK,
                    }}
                  />
                </View>
              </View>

              {/* Users List */}
              <FlatList
                data={shareableUsers}
                keyExtractor={(item) => item.id.toString()}
                style={{ maxHeight: height * 0.5 }}
                renderItem={({ item: user }) => (
                  <Pressable
                    onPress={() => handleShareConversation(user.id)}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      paddingHorizontal: 20,
                      paddingVertical: 16,
                      borderBottomWidth: 1,
                      borderBottomColor: '#F3F4F6',
                    }}
                  >
                    <View style={{
                      width: 50,
                      height: 50,
                      borderRadius: 25,
                      backgroundColor: PRIMARY_LIGHT,
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginRight: 12,
                    }}>
                      {user.profile_picture ? (
                        <Image
                          source={{ uri: user.profile_picture }}
                          style={{ width: 50, height: 50, borderRadius: 25 }}
                        />
                      ) : (
                        <MaterialIcons name="person" size={28} color="#FFFFFF" />
                      )}
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 16, fontWeight: '600', color: TEXT_DARK }}>
                        {user.first_name} {user.last_name}
                      </Text>
                      <Text style={{ fontSize: 14, color: TEXT_LIGHT, marginTop: 2 }}>
                        {user.phone_number || user.email}
                      </Text>
                    </View>
                    <MaterialIcons name="chevron-right" size={24} color={TEXT_LIGHT} />
                  </Pressable>
                )}
                ListEmptyComponent={
                  loadingShareableUsers ? (
                    <View style={{ padding: 40, alignItems: 'center' }}>
                      <ActivityIndicator size="large" color={PRIMARY_COLOR} />
                    </View>
                  ) : (
                    <View style={{ padding: 40, alignItems: 'center' }}>
                      <Text style={{ color: TEXT_LIGHT, fontSize: 15 }}>
                        {shareSearchQuery ? 'لا توجد نتائج' : 'ابدأ البحث عن مستخدم'}
                      </Text>
                    </View>
                  )
                }
              />
            </View>
          </View>
        </Modal>

      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
