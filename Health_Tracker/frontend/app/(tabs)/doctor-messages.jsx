import React, { useEffect, useState } from 'react';
import { View, Text, Pressable, ScrollView, RefreshControl, ActivityIndicator, Image } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import doctorMessageService from '../services/doctorMessageService';
import Sidebar from '../components/Sidebar';

export default function DoctorMessages() {
  const { t } = useTranslation();
  const { patientId } = useLocalSearchParams();
  const insets = useSafeAreaInsets();
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [sidebarVisible, setSidebarVisible] = useState(false);

  useEffect(() => {
    loadConversations();
    // If patientId is provided, navigate directly to chat
    if (patientId) {
      router.push(`/(tabs)/doctor-chat?userId=${patientId}`);
    }
  }, [patientId]);

  const loadConversations = async () => {
    try {
      setLoading(true);
      const response = await doctorMessageService.getConversations();
      if (response.status === 'success') {
        setConversations(response.data || []);
      }
    } catch (error) {
      console.error('Failed to load conversations:', error);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadConversations();
    setRefreshing(false);
  };

  const toggleSidebar = () => {
    setSidebarVisible(!sidebarVisible);
  };

  const formatTime = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return t('doctor.justNow');
    if (diffMins < 60) return t('doctor.minutesAgo', { count: diffMins });
    if (diffHours < 24) return t('doctor.hoursAgo', { count: diffHours });
    if (diffDays < 7) return t('doctor.daysAgo', { count: diffDays });
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  return (
    <SafeAreaView className="flex-1 bg-white" edges={['left', 'right', 'bottom']}>
      <StatusBar style="light" />
      <View className="absolute inset-0">
        <LinearGradient colors={['#06b6d4', '#0891b2']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1 }} />
      </View>

      {/* Header */}
      <View style={{ paddingHorizontal: 24, paddingTop: 20 + (insets.top || 0), paddingBottom: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <Pressable
            onPress={toggleSidebar}
            style={{
              width: 44,
              height: 44,
              borderRadius: 22,
              backgroundColor: 'rgba(255, 255, 255, 0.2)',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <MaterialIcons name="menu" size={24} color="#ffffff" />
          </Pressable>
        </View>

        <Text style={{ fontSize: 32, fontWeight: '800', color: '#ffffff', marginBottom: 8 }}>
          {t('doctor.messages')}
        </Text>
        <Text style={{ fontSize: 14, color: 'rgba(255, 255, 255, 0.7)' }}>
          {t('doctor.chatWithPatients')}
        </Text>
      </View>

      {/* Main Content */}
      <View style={{ flex: 1, backgroundColor: '#f8fafc', borderTopLeftRadius: 32, borderTopRightRadius: 32, paddingTop: 24 }}>
        {loading ? (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 60 }}>
            <ActivityIndicator size="large" color="#6366f1" />
            <Text style={{ color: '#64748b', marginTop: 16 }}>{t('doctor.loadingConversations')}</Text>
          </View>
        ) : conversations.length === 0 ? (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 60, paddingHorizontal: 40 }}>
            <View style={{
              width: 120,
              height: 120,
              borderRadius: 60,
              backgroundColor: '#e2e8f0',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 24,
            }}>
              <MaterialIcons name="message" size={64} color="#94a3b8" />
            </View>
            <Text style={{ fontSize: 24, fontWeight: '800', color: '#1e293b', marginBottom: 8, textAlign: 'center' }}>
              {t('doctor.noMessages')}
            </Text>
            <Text style={{ fontSize: 16, color: '#64748b', textAlign: 'center' }}>
              {t('doctor.startConversation')}
            </Text>
          </View>
        ) : (
          <ScrollView
            contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: Math.max(insets.bottom, 20) + 100 }}
            showsVerticalScrollIndicator={false}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          >
            {conversations.map((conversation) => {
              const user = conversation.user;
              const lastMessage = conversation.last_message;
              return (
                <Pressable
                  key={user?.id}
                  onPress={() => router.push(`/(tabs)/doctor-chat?userId=${user?.id}`)}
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
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <View style={{
                      width: 64,
                      height: 64,
                      borderRadius: 32,
                      backgroundColor: '#cffafe',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginRight: 16,
                    }}>
                      {user?.profile_picture ? (
                        <Image source={{ uri: user.profile_picture }} style={{ width: 64, height: 64, borderRadius: 32 }} />
                      ) : (
                        <MaterialIcons name="person" size={32} color="#06b6d4" />
                      )}
                    </View>
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                        <Text style={{ fontSize: 18, fontWeight: '700', color: '#1e293b' }}>
                          {user?.first_name} {user?.last_name}
                        </Text>
                        {conversation.unread_count > 0 && (
                          <View style={{
                            backgroundColor: '#ef4444',
                            borderRadius: 12,
                            paddingHorizontal: 8,
                            paddingVertical: 4,
                            minWidth: 24,
                            alignItems: 'center',
                          }}>
                            <Text style={{ color: '#ffffff', fontSize: 12, fontWeight: '700' }}>
                              {conversation.unread_count}
                            </Text>
                          </View>
                        )}
                      </View>
                      {lastMessage && (
                        <Text
                          numberOfLines={1}
                          style={{
                            fontSize: 14,
                            color: conversation.unread_count > 0 ? '#1e293b' : '#64748b',
                            fontWeight: conversation.unread_count > 0 ? '600' : '400',
                          }}
                        >
                          {lastMessage.message || 'Attachment'}
                        </Text>
                      )}
                      {conversation.last_message_at && (
                        <Text style={{ fontSize: 12, color: '#94a3b8', marginTop: 4 }}>
                          {formatTime(conversation.last_message_at)}
                        </Text>
                      )}
                    </View>
                    <MaterialIcons name="chevron-right" size={24} color="#cbd5e1" />
                  </View>
                </Pressable>
              );
            })}
          </ScrollView>
        )}
      </View>

      <Sidebar
        visible={sidebarVisible}
        onClose={() => setSidebarVisible(false)}
        currentScreen="/(tabs)/doctor-messages"
      />
    </SafeAreaView>
  );
}
