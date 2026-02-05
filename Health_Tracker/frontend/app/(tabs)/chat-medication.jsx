import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  SafeAreaView,
  Pressable,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TextInput,
  Clipboard,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import medicationService from '../services/medicationService';
import Sidebar from '../components/Sidebar';

export default function ChatMedication() {
  const params = useLocalSearchParams();
  const { t, i18n } = useTranslation();
  const scrollViewRef = useRef(null);
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [sendingMessage, setSendingMessage] = useState(false);
  const [analysis, setAnalysis] = useState(null);
  const isArabic = i18n.language === 'ar';

  // Parse analysis from params if available
  useEffect(() => {
    if (params.analysis) {
      try {
        const parsedAnalysis = JSON.parse(params.analysis);
        setAnalysis(parsedAnalysis);
      } catch (e) {
        console.error('Failed to parse analysis:', e);
      }
    }
  }, [params.analysis]);

  // Initialize chat with welcome message
  useEffect(() => {
    if (chatMessages.length === 0 && analysis) {
      const medCount = analysis.medications?.length || 0;
      let welcomeMessage;
      
      if (isArabic) {
        welcomeMessage = {
          role: 'assistant',
          content: medCount > 0 
            ? `مرحباً! لقد قمت بتحليل صورة الأدوية الخاصة بك ووجدت ${medCount} ${medCount > 1 ? 'أدوية' : 'دواء'}. يمكنني المساعدة في الإجابة على الأسئلة حول ${analysis.medications[0]?.name || 'هذه الأدوية'}، بما في ذلك الاستخدام والآثار الجانبية والتفاعلات. ماذا تريد أن تعرف؟`
            : 'مرحباً! يمكنني مساعدتك في الإجابة على الأسئلة حول تحليل الأدوية الخاص بك. ماذا تريد أن تعرف؟'
        };
      } else {
        welcomeMessage = {
          role: 'assistant',
          content: medCount > 0 
            ? `Hello! I've analyzed your medication image and found ${medCount} medication${medCount > 1 ? 's' : ''}. I can help answer questions about ${analysis.medications[0]?.name || 'them'}, including usage, side effects, and interactions. What would you like to know?`
            : 'Hello! I can help you with questions about your medication analysis. What would you like to know?'
        };
      }
      
      setChatMessages([welcomeMessage]);
    }
  }, [analysis, isArabic]);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 100);
  }, [chatMessages]);

  const getRecommendedQuestions = () => {
    if (!analysis || !analysis.medications || analysis.medications.length === 0) {
      return [];
    }

    const medName = analysis.medications[0].name || 'this medication';
    const medCount = analysis.medications.length;
    
    // Generate more context-aware questions based on the uploaded image analysis
    const questions = [
      `What is ${medName} used for?`,
      `How should I take ${medName}?`,
    ];

    // Add medication-specific questions if available
    if (analysis.medications[0].warnings) {
      questions.push(`Are there any side effects or warnings for ${medName}?`);
    }
    
    if (analysis.medications[0].purpose) {
      questions.push(`Tell me more about what ${medName} treats`);
    }

    if (medCount > 1) {
      questions.push(`Are there any interactions between these medications?`);
    }

    // Add recommendations-based questions
    if (analysis.recommendations) {
      questions.push(`Give me more details about the recommendations`);
    }

    return questions.slice(0, 4); // Limit to 4 questions
  };

  const copyToClipboard = (text) => {
    Clipboard.setString(text);
    Alert.alert(
      t('medicationChat.copied') || 'Copied',
      t('medicationChat.messageCopied') || 'Message copied to clipboard'
    );
  };

  const askQuestion = async (question) => {
    if (!analysis) {
      Alert.alert(
        t('common.error') || 'Error',
        t('medicationChat.noAnalysis') || 'No medication analysis available'
      );
      return;
    }

    const userMessage = question;
    setChatInput('');
    setChatMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    setSendingMessage(true);

    try {
      const response = await medicationService.chatAboutMedication(userMessage, analysis);

      if (response.status === 'success') {
        setChatMessages(prev => [...prev, { role: 'assistant', content: response.data.answer }]);
      } else {
        throw new Error(response.message || 'Failed to get response');
      }
    } catch (error) {
      console.error('Chat error:', error);
      Alert.alert(
        t('common.error') || 'Error',
        t('medicationChat.sendFailed') || 'Failed to send message. Please try again.'
      );
    } finally {
      setSendingMessage(false);
    }
  };

  const sendChatMessage = async () => {
    if (!chatInput.trim()) return;
    await askQuestion(chatInput.trim());
  };

  const toggleSidebar = () => {
    setSidebarVisible(!sidebarVisible);
  };

  const recommendedQuestions = getRecommendedQuestions();

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#F8FAFC' }}>
      {/* Modern Header with Gradient */}
      <View style={{
        paddingHorizontal: 20,
        paddingTop: 16,
        paddingBottom: 16,
        backgroundColor: '#FFFFFF',
        borderBottomWidth: 1,
        borderBottomColor: '#E5E7EB',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 2,
      }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Pressable
            onPress={toggleSidebar}
            style={{
              width: 44,
              height: 44,
              borderRadius: 22,
              backgroundColor: '#F3F4F6',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <MaterialIcons name="menu" size={24} color="#6B7280" />
          </Pressable>

          <View style={{ flex: 1, marginHorizontal: 16, alignItems: 'center' }}>
            <Text style={{ fontSize: 20, fontWeight: '800', color: '#111827' }}>
              💊 {t('medicationChat.title') || 'Medication Assistant'}
            </Text>
            <Text style={{ fontSize: 13, color: '#9CA3AF', marginTop: 2 }}>
              {t('medicationChat.subtitle') || 'AI-powered insights'}
            </Text>
          </View>

          <Pressable
            onPress={() => router.push('/(tabs)/upload-prescription')}
            style={{
              width: 44,
              height: 44,
              borderRadius: 22,
              backgroundColor: '#F3F4F6',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <MaterialIcons name="close" size={24} color="#6B7280" />
          </Pressable>
        </View>
      </View>

      {/* Chat Messages */}
      <ScrollView
        ref={scrollViewRef}
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 20 }}
        showsVerticalScrollIndicator={false}
      >
          {chatMessages.map((msg, index) => (
            <View key={index} style={{
              alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
              maxWidth: '85%',
              marginBottom: 16,
            }}>
              <Pressable
                onLongPress={() => copyToClipboard(msg.content)}
                style={{
                  backgroundColor: msg.role === 'user' ? '#6366F1' : '#FFFFFF',
                  paddingHorizontal: 18,
                  paddingVertical: 14,
                  borderRadius: 20,
                  borderBottomRightRadius: msg.role === 'user' ? 6 : 20,
                  borderBottomLeftRadius: msg.role === 'user' ? 20 : 6,
                  shadowColor: '#000',
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.1,
                  shadowRadius: 8,
                  elevation: 3,
                }}
              >
                <Text style={{
                  fontSize: 15,
                  color: msg.role === 'user' ? '#FFFFFF' : '#1F2937',
                  lineHeight: 22,
                }}>
                  {msg.content}
                </Text>
              </Pressable>
              {msg.role === 'user' && (
                <View style={{ marginTop: 4, alignItems: 'flex-end', paddingRight: 4 }}>
                  <Text style={{ fontSize: 11, color: '#9CA3AF' }}>
                    {t('medicationChat.longPressToCopy') || 'Long press to copy'}
                  </Text>
                </View>
              )}
            </View>
          ))}

          {sendingMessage && (
            <View style={{ alignSelf: 'flex-start', marginBottom: 16 }}>
              <View style={{
                backgroundColor: '#FFFFFF',
                paddingHorizontal: 18,
                paddingVertical: 14,
                borderRadius: 20,
                borderBottomLeftRadius: 6,
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.1,
                shadowRadius: 8,
                elevation: 3,
              }}>
                <ActivityIndicator size="small" color="#6366F1" />
              </View>
            </View>
          )}

          {/* Recommended Questions */}
          {recommendedQuestions.length > 0 && chatMessages.length <= 1 && (
            <View style={{ marginTop: 8 }}>
              <Text style={{ fontSize: 14, fontWeight: '600', color: '#6B7280', marginBottom: 12, marginLeft: 4 }}>
                💡 {t('medicationChat.suggestedQuestions') || 'Suggested Questions:'}
              </Text>
              {recommendedQuestions.map((question, index) => (
                <Pressable
                  key={index}
                  onPress={() => askQuestion(question)}
                  style={{
                    backgroundColor: '#FFFFFF',
                    paddingHorizontal: 18,
                    paddingVertical: 14,
                    borderRadius: 16,
                    marginBottom: 10,
                    borderWidth: 1.5,
                    borderColor: '#E5E7EB',
                    shadowColor: '#6366F1',
                    shadowOffset: { width: 0, height: 2 },
                    shadowOpacity: 0.1,
                    shadowRadius: 8,
                    elevation: 2,
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <MaterialIcons name="lightbulb" size={20} color="#6366F1" />
                    <Text style={{ fontSize: 14, color: '#1F2937', marginLeft: 10, flex: 1, fontWeight: '500' }}>
                      {question}
                    </Text>
                    <MaterialIcons name="arrow-forward" size={18} color="#6366F1" />
                  </View>
                </Pressable>
              ))}
            </View>
          )}
        </ScrollView>

      {/* Modern Chat Input */}
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
      >
        <View style={{
          backgroundColor: '#FFFFFF',
          borderTopWidth: 1,
          borderTopColor: '#E5E7EB',
          paddingHorizontal: 16,
          paddingTop: 14,
          paddingBottom: Platform.OS === 'ios' ? 24 : 14,
        }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 10 }}>
            <View style={{
              flex: 1,
              backgroundColor: '#F9FAFB',
              borderRadius: 26,
              paddingHorizontal: 18,
              borderWidth: 1.5,
              borderColor: '#E5E7EB',
              minHeight: 52,
              maxHeight: 120,
              justifyContent: 'flex-end',
            }}>
              <TextInput
                value={chatInput}
                onChangeText={setChatInput}
                placeholder={t('medicationChat.placeholder') || 'Ask about your medication...'}
                placeholderTextColor="#9CA3AF"
                style={{
                  fontSize: 15,
                  color: '#1F2937',
                  paddingVertical: 12,
                  fontWeight: '400',
                  textAlignVertical: 'top',
                }}
                multiline
                textAlignVertical="top"
                onSubmitEditing={sendChatMessage}
              />
            </View>
            <Pressable
              onPress={sendChatMessage}
              disabled={sendingMessage || !chatInput.trim()}
              style={{
                width: 52,
                height: 52,
                borderRadius: 26,
                backgroundColor: chatInput.trim() ? '#6366F1' : '#E5E7EB',
                alignItems: 'center',
                justifyContent: 'center',
                shadowColor: '#6366F1',
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.3,
                shadowRadius: 8,
                elevation: 4,
              }}
            >
              {sendingMessage ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <MaterialIcons name="send" size={22} color="#FFFFFF" />
              )}
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>

      {/* Sidebar */}
      <Sidebar visible={sidebarVisible} onClose={() => setSidebarVisible(false)} currentScreen="/(tabs)/chat-medication" />
    </SafeAreaView>
  );
}
