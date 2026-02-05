import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  Animated,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
  Dimensions,
  StyleSheet,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import i18n from '../i18n/i18n.config';
import labReportService from '../services/labReportService';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

// Clearance above the tab bar: enough to avoid overlap, not a huge gap
const BOTTOM_CLEAR = 70;

const ReportChatBot = ({ reportId, labContext = null, onClose }) => {
  const { t } = useTranslation();
  const currentLanguage = i18n.language || 'en';
  const [isExpanded, setIsExpanded] = useState(false);
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollViewRef = useRef(null);
  const slideAnim = useRef(new Animated.Value(0)).current;

  // Auto-expand when labContext is provided
  useEffect(() => {
    if (labContext) {
      setIsExpanded(true);
      
      // Always update welcome message when labContext changes
      const labName = labContext.simple_name || labContext.name || labContext.analyte || (currentLanguage === 'ar' ? 'هذه القيمة' : 'this lab value');
      let welcomeContent;
      
      if (currentLanguage === 'ar') {
        const statusText = labContext.flag === 'normal' ? 'طبيعي' : 
                          labContext.flag === 'high' ? 'مرتفع' : 
                          labContext.flag === 'low' ? 'منخفض' : 'غير معروف';
        welcomeContent = `يمكنني مساعدتك في فهم قيمة المختبر هذه: **${labName}**. 

القيمة الحالية: ${labContext.value || 'غير متاح'} ${labContext.unit || ''}
النطاق المرجعي: ${labContext.reference_range || 'غير متاح'}
الحالة: ${statusText}

ماذا تريد أن تعرف عنها؟`;
      } else {
        welcomeContent = `I can help you understand this lab value: **${labName}**. 

Current Value: ${labContext.value || 'N/A'} ${labContext.unit || ''}
Reference Range: ${labContext.reference_range || 'N/A'}
Status: ${labContext.flag || 'Unknown'}

What would you like to know about it?`;
      }
      
      const welcomeMessage = {
        id: Date.now(),
        role: 'assistant',
        content: welcomeContent,
        timestamp: new Date(),
      };
      
      // Always set the welcome message when labContext changes
      // This ensures the correct lab value is shown
      setMessages([welcomeMessage]);
    } else if (messages.length === 0 && isExpanded) {
      // If no lab context and no messages, show general welcome
      const generalWelcome = {
        id: Date.now(),
        role: 'assistant',
        content: currentLanguage === 'ar' 
          ? "مرحباً! أنا ميدجما، ولدي إمكانية الوصول إلى تقرير المختبر الخاص بك. اسألني أي شيء عن نتائجك، وسأشرحها لك بعبارات بسيطة."
          : "Hi! I'm MedGemma, and I have access to your lab report. Ask me anything about your results, and I'll explain them in simple terms.",
        timestamp: new Date(),
      };
      setMessages([generalWelcome]);
    }
  }, [labContext, currentLanguage]);

  useEffect(() => {
    if (isExpanded) {
      Animated.spring(slideAnim, {
        toValue: 1,
        useNativeDriver: true,
        tension: 50,
        friction: 7,
      }).start();
    } else {
      Animated.spring(slideAnim, {
        toValue: 0,
        useNativeDriver: true,
        tension: 50,
        friction: 7,
      }).start();
    }
  }, [isExpanded]);

  const sendMessage = async () => {
    if (!inputText.trim() || loading) return;

    const userMessage = inputText.trim();
    setInputText('');
    
    // Add user message
    const newUserMessage = {
      id: Date.now(),
      role: 'user',
      content: userMessage,
      timestamp: new Date(),
    };
    
    setMessages(prev => [...prev, newUserMessage]);
    setLoading(true);

    try {
      const response = await labReportService.chatAboutReport(
        reportId,
        userMessage,
        labContext,
        currentLanguage
      );

      if (response.status === 'success') {
        const aiMessage = {
          id: Date.now() + 1,
          role: 'assistant',
          content: response.data.answer,
          timestamp: new Date(),
        };
        setMessages(prev => [...prev, aiMessage]);
      } else {
        throw new Error(response.message || 'Failed to get response');
      }
    } catch (error) {
      console.error('Chat error:', error);
      const errorMessage = {
        id: Date.now() + 1,
        role: 'assistant',
        content: currentLanguage === 'ar' 
          ? 'أعتذر، لكنني واجهت خطأ. يرجى المحاولة مرة أخرى.'
          : 'I apologize, but I encountered an error. Please try again.',
        timestamp: new Date(),
        isError: true,
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setLoading(false);
      // Scroll to bottom
      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  };

  const toggleExpanded = () => {
    setIsExpanded(!isExpanded);
    if (!isExpanded) {
      // Add welcome message if first time opening
      if (messages.length === 0) {
        let welcomeContent;
        if (labContext) {
          const labName = labContext.simple_name || labContext.name || labContext.analyte || (currentLanguage === 'ar' ? 'هذه القيمة' : 'this lab value');
          if (currentLanguage === 'ar') {
            const statusText = labContext.flag === 'normal' ? 'طبيعي' : 
                              labContext.flag === 'high' ? 'مرتفع' : 
                              labContext.flag === 'low' ? 'منخفض' : 'غير معروف';
            welcomeContent = `يمكنني مساعدتك في فهم قيمة المختبر هذه: **${labName}**. 

القيمة الحالية: ${labContext.value || 'غير متاح'} ${labContext.unit || ''}
النطاق المرجعي: ${labContext.reference_range || 'غير متاح'}
الحالة: ${statusText}

ماذا تريد أن تعرف عنها؟`;
          } else {
            welcomeContent = `I can help you understand this lab value: **${labName}**. 

Current Value: ${labContext.value || 'N/A'} ${labContext.unit || ''}
Reference Range: ${labContext.reference_range || 'N/A'}
Status: ${labContext.flag || 'Unknown'}

What would you like to know about it?`;
          }
        } else {
          welcomeContent = currentLanguage === 'ar' 
            ? "مرحباً! أنا ميدجما، ولدي إمكانية الوصول إلى تقرير المختبر الخاص بك. اسألني أي شيء عن نتائجك، وسأشرحها لك بعبارات بسيطة."
            : "Hi! I'm MedGemma, and I have access to your lab report. Ask me anything about your results, and I'll explain them in simple terms.";
        }
        
        const welcomeMessage = {
          id: Date.now(),
          role: 'assistant',
          content: welcomeContent,
          timestamp: new Date(),
        };
        setMessages([welcomeMessage]);
      }
    }
  };

  const translateY = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [400, 0],
  });

  if (!isExpanded) {
    // Collapsed state - floating button above tab bar, comfortable spacing from corner
    return (
      <Pressable
        onPress={toggleExpanded}
        style={{
          position: 'absolute',
          bottom: BOTTOM_CLEAR + 24,
          right: 24,
          width: 56,
          height: 56,
          borderRadius: 28,
          backgroundColor: '#3b82f6',
          alignItems: 'center',
          justifyContent: 'center',
          shadowColor: '#3b82f6',
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.3,
          shadowRadius: 8,
          elevation: 8,
          zIndex: 1000,
        }}
      >
        <MaterialIcons name="chat" size={28} color="white" />
        <View
          style={{
            position: 'absolute',
            top: -2,
            right: -2,
            width: 20,
            height: 20,
            borderRadius: 10,
            backgroundColor: '#ef4444',
            alignItems: 'center',
            justifyContent: 'center',
            borderWidth: 2,
            borderColor: 'white',
          }}
        >
          <MaterialIcons name="medical-services" size={12} color="white" />
        </View>
      </Pressable>
    );
  }

  // Expanded state - full chat (above tab bar, minimal gap)
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? BOTTOM_CLEAR : BOTTOM_CLEAR + 20}
      style={[styles.keyboardView, { bottom: BOTTOM_CLEAR }]}
    >
      <Animated.View
        style={[
          styles.expandedContainer,
          {
            transform: [{ translateY }],
          },
        ]}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <View style={styles.headerIcon}>
              <MaterialIcons name="medical-services" size={20} color="white" />
            </View>
            <View>
              <Text style={styles.headerTitle}>MedGemma</Text>
              <Text style={styles.headerSubtitle}>
                {currentLanguage === 'ar' ? 'مساعد تقرير المختبر الخاص بك' : 'Your Lab Report Assistant'}
              </Text>
            </View>
          </View>
          <Pressable onPress={toggleExpanded} style={styles.closeButton}>
            <MaterialIcons name="close" size={20} color="white" />
          </Pressable>
        </View>

        {/* Messages */}
        <ScrollView
          ref={scrollViewRef}
          style={styles.messagesContainer}
          contentContainerStyle={styles.messagesContent}
          showsVerticalScrollIndicator={true}
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={() => {
            setTimeout(() => {
              scrollViewRef.current?.scrollToEnd({ animated: true });
            }, 100);
          }}
        >
          {messages.length === 0 && !loading && (
            <View style={styles.emptyState}>
              <MaterialIcons name="chat-bubble-outline" size={48} color="#d1d5db" />
              <Text style={styles.emptyStateText}>
                {currentLanguage === 'ar' 
                  ? 'اسألني أي شيء عن تقرير المختبر الخاص بك!'
                  : 'Ask me anything about your lab report!'}
              </Text>
            </View>
          )}
          
          {messages.map((message) => (
            <View
              key={message.id}
              style={[
                styles.messageWrapper,
                message.role === 'user' ? styles.userMessageWrapper : styles.assistantMessageWrapper,
              ]}
            >
              {message.role === 'assistant' && (
                <View style={styles.avatarContainer}>
                  <View style={styles.avatar}>
                    <MaterialIcons name="medical-services" size={16} color="white" />
                  </View>
                </View>
              )}
              
              <View
                style={[
                  styles.messageBubble,
                  message.role === 'user' ? styles.userBubble : styles.assistantBubble,
                  message.isError && styles.errorBubble,
                ]}
              >
                <Text
                  style={[
                    styles.messageText,
                    message.role === 'user' ? styles.userMessageText : styles.assistantMessageText,
                    message.isError && styles.errorMessageText,
                  ]}
                  selectable={true}
                >
                  {message.content}
                </Text>
                
                {message.timestamp && (
                  <Text
                    style={[
                      styles.timestamp,
                      message.role === 'user' ? styles.userTimestamp : styles.assistantTimestamp,
                    ]}
                  >
                    {new Date(message.timestamp).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </Text>
                )}
              </View>
              
              {message.role === 'user' && (
                <View style={styles.avatarContainer}>
                  <View style={[styles.avatar, styles.userAvatar]}>
                    <MaterialIcons name="person" size={16} color="white" />
                  </View>
                </View>
              )}
            </View>
          ))}
          
          {loading && (
            <View style={[styles.messageWrapper, styles.assistantMessageWrapper]}>
              <View style={styles.avatarContainer}>
                <View style={styles.avatar}>
                  <MaterialIcons name="medical-services" size={16} color="white" />
                </View>
              </View>
              <View style={[styles.messageBubble, styles.assistantBubble, styles.loadingBubble]}>
                <ActivityIndicator size="small" color="#3b82f6" />
                <Text style={[styles.messageText, styles.assistantMessageText, styles.loadingText]}>
                  {currentLanguage === 'ar' ? 'ميدجما يفكر...' : 'MedGemma is thinking...'}
                </Text>
              </View>
            </View>
          )}
        </ScrollView>

        {/* Input */}
        <View style={styles.inputContainer}>
          <View style={styles.inputWrapper}>
            <TextInput
              value={inputText}
              onChangeText={setInputText}
              placeholder={currentLanguage === 'ar' ? 'اسأل عن تقرير المختبر الخاص بك...' : 'Ask about your lab report...'}
              placeholderTextColor="#9ca3af"
              style={[
                styles.textInput,
                inputText.trim() && styles.textInputActive,
              ]}
              multiline
              maxLength={500}
              onSubmitEditing={sendMessage}
              returnKeyType="send"
              blurOnSubmit={false}
              textAlignVertical="center"
            />
            {inputText.trim().length > 0 && (
              <Text style={styles.charCount}>
                {inputText.trim().length}/500
              </Text>
            )}
          </View>
          <Pressable
            onPress={sendMessage}
            disabled={!inputText.trim() || loading}
            style={[
              styles.sendButton,
              (!inputText.trim() || loading) && styles.sendButtonDisabled,
            ]}
          >
            {loading ? (
              <ActivityIndicator size="small" color="white" />
            ) : (
              <MaterialIcons 
                name="send" 
                size={20} 
                color="white" 
              />
            )}
          </Pressable>
        </View>
      </Animated.View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  keyboardView: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: Math.min(SCREEN_HEIGHT * 0.75, 600),
    maxHeight: 600,
    zIndex: 1000,
  },
  expandedContainer: {
    flex: 1,
    backgroundColor: 'white',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 12,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.2)',
    backgroundColor: '#3b82f6',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  headerIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: 'white',
  },
  headerSubtitle: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  messagesContainer: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  messagesContent: {
    padding: 16,
    paddingBottom: 8,
    flexGrow: 1,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyStateText: {
    marginTop: 16,
    fontSize: 16,
    color: '#9ca3af',
    textAlign: 'center',
  },
  messageWrapper: {
    flexDirection: 'row',
    marginBottom: 16,
    alignItems: 'flex-end',
  },
  userMessageWrapper: {
    justifyContent: 'flex-end',
  },
  assistantMessageWrapper: {
    justifyContent: 'flex-start',
  },
  avatarContainer: {
    width: 32,
    height: 32,
    marginHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#3b82f6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  userAvatar: {
    backgroundColor: '#10b981',
  },
  messageBubble: {
    maxWidth: '75%',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 18,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  userBubble: {
    backgroundColor: '#3b82f6',
    borderBottomRightRadius: 4,
  },
  assistantBubble: {
    backgroundColor: '#f3f4f6',
    borderBottomLeftRadius: 4,
  },
  errorBubble: {
    backgroundColor: '#fef2f2',
    borderLeftWidth: 3,
    borderLeftColor: '#ef4444',
  },
  loadingBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  messageText: {
    fontSize: 15,
    lineHeight: 22,
    flexWrap: 'wrap',
  },
  userMessageText: {
    color: '#ffffff',
  },
  assistantMessageText: {
    color: '#1f2937',
  },
  errorMessageText: {
    color: '#dc2626',
  },
  loadingText: {
    fontSize: 13,
    color: '#6b7280',
    fontStyle: 'italic',
  },
  timestamp: {
    fontSize: 11,
    marginTop: 4,
    opacity: 0.6,
  },
  userTimestamp: {
    color: '#ffffff',
    textAlign: 'right',
  },
  assistantTimestamp: {
    color: '#6b7280',
    textAlign: 'left',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    padding: 12,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    backgroundColor: '#f9fafb',
    paddingBottom: Platform.OS === 'ios' ? 20 : 12,
  },
  inputWrapper: {
    flex: 1,
    marginRight: 8,
    position: 'relative',
  },
  textInput: {
    backgroundColor: 'white',
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingVertical: 12,
    paddingRight: 50,
    fontSize: 15,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    minHeight: 48,
    maxHeight: 120,
    color: '#1f2937',
  },
  textInputActive: {
    borderColor: '#3b82f6',
    borderWidth: 2,
  },
  charCount: {
    position: 'absolute',
    right: 12,
    bottom: 12,
    fontSize: 11,
    color: '#9ca3af',
  },
  sendButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#3b82f6',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#3b82f6',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  sendButtonDisabled: {
    backgroundColor: '#d1d5db',
    shadowOpacity: 0,
    elevation: 0,
  },
});

export default ReportChatBot;

