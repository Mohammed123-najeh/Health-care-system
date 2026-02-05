import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  Alert,
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  FlatList,
  Modal,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import * as ImagePicker from 'expo-image-picker';
import doctorMessageService from '../services/doctorMessageService';
import authService from '../services/authService';
import chatSocketService from '../services/chatSocketService';
import Sidebar from '../components/Sidebar';
import { fixImageUrl } from '../utils/imageUrl';

export default function DoctorChat() {
  const { t } = useTranslation();
  const { userId, patientId, doctorId } = useLocalSearchParams();
  const insets = useSafeAreaInsets();
  const [messages, setMessages] = useState([]);
  const [messageText, setMessageText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [otherUser, setOtherUser] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [otherTyping, setOtherTyping] = useState(false);
  const listRef = useRef(null);
  const unsubWsRef = useRef(null);
  const typingStopTimerRef = useRef(null);
  const typingStateRef = useRef(false);
  const lastTypingSentAtRef = useRef(0);
  const seenMessageIdsRef = useRef(new Set());
  const [pendingImage, setPendingImage] = useState(null); // { uri, type, name }
  const [imageViewerUri, setImageViewerUri] = useState(null);

  const chatUserId = userId || patientId || doctorId;

  const chatUserIdNumber = useMemo(() => {
    const n = parseInt(String(chatUserId || ''), 10);
    return Number.isFinite(n) ? n : null;
  }, [chatUserId]);

  useEffect(() => {
    // Load current user for sender detection
    const loadCurrentUser = async () => {
      try {
        const user = await authService.getCurrentUser();
        setCurrentUser(user);
      } catch (error) {
        console.error('Failed to load current user:', error);
      }
    };
    loadCurrentUser();
  }, []);

  useEffect(() => {
    if (chatUserId) {
      loadConversation();
    }
  }, [chatUserId]);

  useEffect(() => {
    // Auto-scroll to bottom when messages change
    setTimeout(() => {
      listRef.current?.scrollToOffset?.({ offset: 0, animated: true }); // inverted list
    }, 80);
  }, [messages]);

  const mergeMessages = (incoming = []) => {
    if (!Array.isArray(incoming) || incoming.length === 0) return;
    setMessages((prev) => {
      const seen = seenMessageIdsRef.current;
      const next = [...prev];

      for (const m of incoming) {
        if (!m) continue;
        if (m.id != null && seen.has(m.id)) continue;
        if (m.id != null) seen.add(m.id);
        next.push(m);
      }

      next.sort((a, b) => {
        const ta = a?.created_at ? new Date(a.created_at).getTime() : 0;
        const tb = b?.created_at ? new Date(b.created_at).getTime() : 0;
        return ta - tb;
      });

      return next;
    });
  };

  const loadConversation = async ({ silent = false } = {}) => {
    try {
      if (!silent) setLoading(true);
      const response = await doctorMessageService.getConversation(chatUserId);
      if (response.status === 'success') {
        const msgs = response.data?.messages || [];
        const usr = response.data?.user || {};
        setOtherUser(usr);
        if (!silent) {
          // full replace on first load
          seenMessageIdsRef.current = new Set(msgs.map(m => m?.id).filter(Boolean));
          setMessages(msgs);
        } else {
          mergeMessages(msgs);
        }
      }
    } catch (error) {
      if (!silent) {
        console.error('Failed to load conversation:', error);
        Alert.alert(t('doctor.error'), t('doctor.failedToLoad'));
      }
    } finally {
      if (!silent) setLoading(false);
    }
  };

  // Mark conversation as read when opened
  useEffect(() => {
    if (chatUserId && messages.length > 0) {
      doctorMessageService.markConversationAsRead(chatUserId).catch(console.error);
    }
  }, [chatUserId, messages.length]);

  // WebSocket: new messages + typing (instant when Reverb/Pusher is available)
  useEffect(() => {
    if (!chatUserIdNumber || !currentUser?.id) {
      setOtherTyping(false);
      return;
    }
    setOtherTyping(false);

    let cancelled = false;
    (async () => {
      try {
        const unsub = await chatSocketService.subscribe(
          currentUser.id,
          chatUserIdNumber,
          {
            onMessage: (msg) => {
              if (!cancelled) mergeMessages([msg]);
            },
            onTyping: (isTyping) => {
              if (!cancelled) setOtherTyping(isTyping);
            },
          }
        );
        if (!cancelled) unsubWsRef.current = unsub;
      } catch (e) {
        if (!cancelled) console.warn('ChatSocket subscribe failed:', e?.message || e);
      }
    })();

    return () => {
      cancelled = true;
      if (typeof unsubWsRef.current === 'function') {
        unsubWsRef.current();
        unsubWsRef.current = null;
      }
    };
  }, [chatUserIdNumber, currentUser?.id]);

  // Polling fallback: new messages + typing when WebSocket is not available (no Reverb, etc.)
  useEffect(() => {
    if (!chatUserId || !chatUserIdNumber) return;
    let cancelled = false;

    const pollMessages = () => {
      if (cancelled) return;
      loadConversation({ silent: true }).catch(() => {});
    };
    const pollTyping = async () => {
      if (cancelled) return;
      try {
        const r = await doctorMessageService.getTyping(chatUserIdNumber);
        if (!cancelled && r?.status === 'success' && r?.data?.is_typing != null) {
          setOtherTyping(!!r.data.is_typing);
        }
      } catch (_) {}
    };

    // First run after a short delay so initial load can finish
    const start = setTimeout(() => {
      pollMessages();
      pollTyping();
    }, 1000);
    const idMsgs = setInterval(pollMessages, 3000);
    const idTyping = setInterval(pollTyping, 1500);

    return () => {
      cancelled = true;
      clearTimeout(start);
      clearInterval(idMsgs);
      clearInterval(idTyping);
    };
  }, [chatUserId, chatUserIdNumber]);

  const setTyping = async (isTyping) => {
    if (!chatUserIdNumber) return;
    const now = Date.now();
    // Throttle typing "true" spam
    if (isTyping && now - lastTypingSentAtRef.current < 700) return;
    lastTypingSentAtRef.current = now;
    typingStateRef.current = isTyping;
    await doctorMessageService.setTyping(chatUserIdNumber, isTyping);
  };

  const onChangeMessageText = (text) => {
    setMessageText(text);
    if (!chatUserIdNumber) return;

    // Start typing
    if (!typingStateRef.current && text.trim().length > 0) {
      setTyping(true);
    }

    // Reset stop-typing timer
    if (typingStopTimerRef.current) clearTimeout(typingStopTimerRef.current);
    typingStopTimerRef.current = setTimeout(() => {
      setTyping(false);
    }, 1200);
  };

  // Ensure we clear typing on unmount
  useEffect(() => {
    return () => {
      if (typingStopTimerRef.current) clearTimeout(typingStopTimerRef.current);
      if (chatUserIdNumber) {
        doctorMessageService.setTyping(chatUserIdNumber, false);
      }
    };
  }, [chatUserIdNumber]);

  const pickImageFromLibrary = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(t('doctor.error') || 'Error', 'Permission to access photos is required.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.8,
      });

      if (result.canceled) return;
      const asset = result.assets?.[0];
      if (!asset?.uri) return;

      setPendingImage({
        uri: asset.uri,
        type: asset.mimeType || 'image/jpeg',
        name: asset.fileName || `chat_${Date.now()}.jpg`,
      });
    } catch (e) {
      Alert.alert(t('doctor.error') || 'Error', e?.message || 'Failed to pick image');
    }
  };

  const removePendingImage = () => setPendingImage(null);

  const sendMessage = async () => {
    const text = messageText.trim();
    if (!text && !pendingImage) return;

    setMessageText('');
    setTyping(false);

    const tempId = Date.now();
    const tempMessage = {
      id: tempId,
      message: text || '',
      message_type: pendingImage ? 'image' : 'text',
      attachment_url: pendingImage ? pendingImage.uri : null,
      sender_id: null, // Will be set by backend
      receiver_id: chatUserId,
      created_at: new Date().toISOString(),
      is_sender: true,
      _is_temp: true,
    };

    const imageToSend = pendingImage;
    setPendingImage(null);

    setMessages(prev => [...prev, tempMessage]);
    setSending(true);

    try {
      const payload = imageToSend
        ? {
            receiver_id: chatUserId,
            message: text || undefined, // caption optional
            message_type: 'image',
            attachment: imageToSend,
          }
        : {
            receiver_id: chatUserId,
            message: text,
          };

      const response = await doctorMessageService.sendMessage(payload);

      if (response.status === 'success') {
        if (response?.data?.id != null) {
          seenMessageIdsRef.current.add(response.data.id);
        }
        setMessages(prev => prev.filter(m => m.id !== tempId).concat([response.data]));
      } else {
        setMessages(prev => prev.filter(m => m.id !== tempId));
        Alert.alert(t('doctor.error'), response.message || t('doctor.failedToSendMessage'));
      }
    } catch (error) {
      console.error('Failed to send message:', error);
      setMessages(prev => prev.filter(m => m.id !== tempId));
      Alert.alert(t('doctor.error'), error.message || t('doctor.failedToSendMessage'));
    } finally {
      setSending(false);
    }
  };

  const formatTime = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  };

  const messagesDesc = useMemo(() => {
    const list = Array.isArray(messages) ? messages : [];
    return [...list].sort((a, b) => {
      const ta = a?.created_at ? new Date(a.created_at).getTime() : 0;
      const tb = b?.created_at ? new Date(b.created_at).getTime() : 0;
      return tb - ta;
    });
  }, [messages]);

  const renderMessage = ({ item: message }) => {
    const isSender = message.is_sender !== undefined
      ? message.is_sender
      : (currentUser && message.sender_id && message.sender_id === currentUser.id);

    const attachmentUrl = message?.attachment_url ? (fixImageUrl(message.attachment_url) || message.attachment_url) : null;
    const isImage = message?.message_type === 'image' || (attachmentUrl && /\.(png|jpe?g|webp|gif)(\?|$)/i.test(attachmentUrl));

    return (
      <View
        style={{
          alignSelf: isSender ? 'flex-end' : 'flex-start',
          maxWidth: '82%',
          marginBottom: 12,
        }}
      >
        <View style={{
          backgroundColor: isSender ? '#06b6d4' : '#ffffff',
          paddingHorizontal: 14,
          paddingVertical: 10,
          borderRadius: 18,
          borderBottomRightRadius: isSender ? 4 : 18,
          borderBottomLeftRadius: isSender ? 18 : 4,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.08,
          shadowRadius: 4,
          elevation: 2,
          borderWidth: !isSender ? 1 : 0,
          borderColor: !isSender ? '#e2e8f0' : 'transparent',
        }}>
          {isImage && attachmentUrl ? (
            <Pressable
              onPress={() => setImageViewerUri(attachmentUrl)}
              style={{ borderRadius: 14, overflow: 'hidden', marginBottom: message?.message ? 8 : 0 }}
            >
              <Image
                source={{ uri: attachmentUrl }}
                style={{ width: 220, height: 220, backgroundColor: '#f1f5f9' }}
                resizeMode="cover"
              />
            </Pressable>
          ) : null}

          {!!message?.message && (
            <Text style={{
              fontSize: 15,
              color: isSender ? '#ffffff' : '#1e293b',
              lineHeight: 20,
            }}>
              {message.message}
            </Text>
          )}
        </View>

        <Text style={{
          fontSize: 11,
          color: '#94a3b8',
          marginTop: 4,
          textAlign: isSender ? 'right' : 'left',
          paddingHorizontal: 4,
        }}>
          {formatTime(message.created_at)}
        </Text>
      </View>
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: '#f8fafc' }}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator size="large" color="#6366f1" />
          <Text style={{ marginTop: 16, color: '#64748b' }}>{t('doctor.loading')}</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#f8fafc' }} edges={['left', 'right', 'bottom']}>
      <StatusBar style="light" />
      <View style={{ position: 'absolute', inset: 0 }}>
        <LinearGradient colors={['#06b6d4', '#0891b2']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1 }} />
      </View>

      {/* Header */}
      <View style={{ paddingHorizontal: 24, paddingTop: 20 + (insets.top || 0), paddingBottom: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <Pressable
            onPress={() => router.replace('/(tabs)/connect-to-doctor')}
            style={{
              width: 44,
              height: 44,
              borderRadius: 22,
              backgroundColor: 'rgba(255, 255, 255, 0.2)',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <MaterialIcons name="arrow-back" size={24} color="#ffffff" />
          </Pressable>
          <Pressable
            onPress={() => setSidebarVisible(true)}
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

        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          {otherUser?.profile_picture && (
            <Image
              source={{ uri: fixImageUrl(otherUser.profile_picture) || otherUser.profile_picture }}
              style={{ width: 48, height: 48, borderRadius: 24, marginRight: 12 }}
            />
          )}
          <View>
            <Text style={{ fontSize: 24, fontWeight: '800', color: '#ffffff', marginBottom: 4 }}>
              {otherUser?.first_name} {otherUser?.last_name}
            </Text>
            <Text style={{ fontSize: 14, color: 'rgba(255, 255, 255, 0.7)' }}>
              {otherTyping ? (t('doctor.typing') || 'Typing…') : t('doctor.chat')}
            </Text>
          </View>
        </View>
      </View>

      {/* Messages */}
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        <FlatList
          ref={listRef}
          style={{ flex: 1, backgroundColor: '#f8fafc' }}
          contentContainerStyle={{ padding: 20, paddingBottom: 16 }}
          data={messagesDesc}
          renderItem={renderMessage}
          keyExtractor={(item) => String(item?.id ?? Math.random())}
          inverted
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={
            otherTyping ? (
              <View style={{ alignSelf: 'flex-start', maxWidth: '82%', marginBottom: 12 }}>
                <View style={{
                  backgroundColor: '#ffffff',
                  paddingHorizontal: 14,
                  paddingVertical: 10,
                  borderRadius: 18,
                  borderBottomLeftRadius: 4,
                  borderWidth: 1,
                  borderColor: '#e2e8f0',
                }}>
                  <Text style={{ fontSize: 16, color: '#64748b', fontWeight: '700' }}>…</Text>
                </View>
              </View>
            ) : null
          }
        />

        {/* Input */}
        <View style={{
          backgroundColor: '#ffffff',
          borderTopWidth: 1,
          borderTopColor: '#e2e8f0',
          paddingHorizontal: 16,
          paddingTop: 12,
          paddingBottom: Math.max(insets.bottom, 12),
          flexDirection: 'row',
          alignItems: 'flex-end',
          gap: 10,
        }}>
          <Pressable
            onPress={pickImageFromLibrary}
            disabled={sending}
            style={{
              width: 44,
              height: 44,
              borderRadius: 22,
              backgroundColor: sending ? '#e2e8f0' : '#f1f5f9',
              alignItems: 'center',
              justifyContent: 'center',
              borderWidth: 1,
              borderColor: '#e2e8f0',
            }}
          >
            <MaterialIcons name="photo" size={20} color={sending ? '#94a3b8' : '#475569'} />
          </Pressable>

          <TextInput
            style={{
              flex: 1,
              backgroundColor: '#f8fafc',
              borderRadius: 24,
              paddingHorizontal: 16,
              paddingVertical: 12,
              fontSize: 15,
              maxHeight: 100,
              borderWidth: 1,
              borderColor: '#e2e8f0',
            }}
            placeholder={t('doctor.typeMessage')}
            value={messageText}
            onChangeText={onChangeMessageText}
            multiline
            textAlignVertical="top"
          />
          <Pressable
            onPress={sendMessage}
            disabled={sending || (!messageText.trim() && !pendingImage)}
            style={{
              width: 44,
              height: 44,
              borderRadius: 22,
              backgroundColor: sending || (!messageText.trim() && !pendingImage) ? '#cbd5e1' : '#06b6d4',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {sending ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <MaterialIcons name="send" size={20} color="#ffffff" />
            )}
          </Pressable>
        </View>

        {/* Pending image preview (above composer) */}
        {pendingImage?.uri ? (
          <View style={{
            position: 'absolute',
            left: 16,
            right: 16,
            bottom: Math.max(insets.bottom, 12) + 70,
            backgroundColor: '#ffffff',
            borderRadius: 16,
            padding: 10,
            borderWidth: 1,
            borderColor: '#e2e8f0',
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 6 },
            shadowOpacity: 0.12,
            shadowRadius: 14,
            elevation: 6,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
          }}>
            <Image
              source={{ uri: pendingImage.uri }}
              style={{ width: 56, height: 56, borderRadius: 12, backgroundColor: '#f1f5f9' }}
            />
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 13, fontWeight: '800', color: '#1e293b' }}>
                Image ready
              </Text>
              <Text style={{ fontSize: 12, color: '#64748b' }} numberOfLines={1}>
                {pendingImage.name || pendingImage.uri}
              </Text>
            </View>
            <Pressable
              onPress={removePendingImage}
              style={{
                width: 36,
                height: 36,
                borderRadius: 18,
                backgroundColor: '#fff1f2',
                borderWidth: 1,
                borderColor: '#fecdd3',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <MaterialIcons name="close" size={18} color="#ef4444" />
            </Pressable>
          </View>
        ) : null}
      </KeyboardAvoidingView>

      {/* Image viewer */}
      <Modal visible={!!imageViewerUri} transparent animationType="fade" onRequestClose={() => setImageViewerUri(null)}>
        <Pressable
          onPress={() => setImageViewerUri(null)}
          style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.92)', alignItems: 'center', justifyContent: 'center' }}
        >
          {imageViewerUri ? (
            <Image
              source={{ uri: imageViewerUri }}
              style={{ width: '92%', height: '70%', borderRadius: 16 }}
              resizeMode="contain"
            />
          ) : null}
        </Pressable>
      </Modal>

      <Sidebar
        visible={sidebarVisible}
        onClose={() => setSidebarVisible(false)}
        currentScreen="/(tabs)/doctor-chat"
      />
    </SafeAreaView>
  );
}
