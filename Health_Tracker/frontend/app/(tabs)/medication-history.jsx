import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  SafeAreaView,
  Pressable,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import medicationService from '../services/medicationService';

export default function MedicationHistory() {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    try {
      setLoading(true);
      const response = await medicationService.getAnalysisHistory();
      if (response.status === 'success') {
        setHistory(response.data);
      } else {
        throw new Error('Failed to load history');
      }
    } catch (error) {
      console.error('Failed to fetch history:', error);
      Alert.alert('Error', 'Failed to load history');
    } finally {
      setLoading(false);
    }
  };

  const deleteHistoryItem = async (itemId) => {
    Alert.alert(
      'Delete Analysis',
      'Are you sure you want to delete this analysis?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            setHistory(history.filter(item => item.id !== itemId));
            // TODO: Call backend API to delete from database when endpoint is created
          }
        }
      ]
    );
  };

  const clearAllHistory = async () => {
    try {
      Alert.alert(
        'Clear All History',
        'Are you sure you want to delete all analysis history? This action cannot be undone.',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Delete All',
            style: 'destructive',
            onPress: async () => {
              setHistory([]);
              // TODO: Call backend API to delete all history when endpoint is created
            }
          }
        ]
      );
    } catch (error) {
      console.error('Failed to clear history:', error);
      Alert.alert('Error', 'Failed to clear history');
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#f8fafc' }}>
      {/* Header */}
      <View style={{
        paddingHorizontal: 20,
        paddingTop: 16,
        paddingBottom: 16,
        backgroundColor: '#ffffff',
        borderBottomWidth: 1,
        borderBottomColor: '#e5e7eb',
      }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Pressable
            onPress={() =>
              router.replace('/(tabs)/medications')
            }
            style={{
              width: 44,
              height: 44,
              borderRadius: 22,
              backgroundColor: '#f1f5f9',
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: 12,
            }}
          >
            <MaterialIcons name="arrow-back" size={24} color="#374151" />
          </Pressable>
          <Text style={{ fontSize: 24, fontWeight: '800', color: '#1e293b' }}>
            Analysis History
          </Text>
          {history.length > 0 && (
            <Pressable
              onPress={clearAllHistory}
              style={{
                paddingHorizontal: 12,
                paddingVertical: 8,
                borderRadius: 10,
                backgroundColor: '#fef2f2',
                marginLeft: 'auto',
              }}
            >
              <Text style={{ color: '#ef4444', fontSize: 13, fontWeight: '600' }}>
                Clear All
              </Text>
            </Pressable>
          )}
        </View>
      </View>

      {/* Content */}
      {loading ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color="#667eea" />
        </View>
      ) : history.length === 0 ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40 }}>
          <MaterialIcons name="history" size={64} color="#cbd5e1" />
          <Text style={{ fontSize: 18, fontWeight: '600', color: '#64748b', marginTop: 16, textAlign: 'center' }}>
            No analysis history yet
          </Text>
          <Text style={{ fontSize: 14, color: '#94a3b8', marginTop: 8, textAlign: 'center' }}>
            Your medication recognition analyses will appear here
          </Text>
        </View>
      ) : (
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 20 }}>
          {history.map((item, index) => {
            const medications = item.medications || [];
            const medCount = medications.length;
            
            return (
              <Pressable 
                key={index}
                onPress={() => {
                  // Navigate to view details
                  router.push({
                    pathname: '/(tabs)/upload-prescription',
                    params: {
                      history_item: JSON.stringify(item),
                      from_history: 'true',
                    }
                  });
                }}
                style={{
                  backgroundColor: '#ffffff',
                  padding: 16,
                  borderRadius: 16,
                  marginBottom: 16,
                  borderLeftWidth: 4,
                  borderLeftColor: '#667eea',
                  shadowColor: '#000',
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.1,
                  shadowRadius: 4,
                  elevation: 2,
                  position: 'relative',
                }}
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 16, fontWeight: '700', color: '#1e293b', marginBottom: 4 }}>
                      {medCount > 0 
                        ? `${medications[0].name}${medCount > 1 ? ` + ${medCount - 1} more` : ''}` 
                        : 'Analysis'}
                    </Text>
                    {item.summary && (
                      <Text style={{ fontSize: 13, color: '#64748b', marginBottom: 8 }} numberOfLines={2}>
                        {item.summary}
                      </Text>
                    )}
                    {medCount > 1 && (
                      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 4 }}>
                        {medications.slice(0, 3).map((med, idx) => (
                          <View 
                            key={idx} 
                            style={{
                              backgroundColor: '#f0f9ff',
                              paddingHorizontal: 8,
                              paddingVertical: 4,
                              borderRadius: 8,
                            }}
                          >
                            <Text style={{ fontSize: 11, color: '#0369a1', fontWeight: '600' }}>
                              {med.name}
                            </Text>
                          </View>
                        ))}
                        {medCount > 3 && (
                          <View 
                            style={{
                              backgroundColor: '#f0f9ff',
                              paddingHorizontal: 8,
                              paddingVertical: 4,
                              borderRadius: 8,
                            }}
                          >
                            <Text style={{ fontSize: 11, color: '#0369a1', fontWeight: '600' }}>
                              +{medCount - 3} more
                            </Text>
                          </View>
                        )}
                      </View>
                    )}
                  </View>
                  <View style={{ flexDirection: 'column', alignItems: 'flex-end', gap: 8 }}>
                    <Pressable
                      onPress={(e) => {
                        e.stopPropagation();
                        deleteHistoryItem(item.id);
                      }}
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: 16,
                        backgroundColor: '#fef2f2',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <MaterialIcons name="delete" size={18} color="#ef4444" />
                    </Pressable>
                    <MaterialIcons name="chevron-right" size={24} color="#9ca3af" />
                  </View>
                </View>
                
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  {medCount > 0 && (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                      <MaterialIcons name="medication" size={16} color="#10b981" />
                      <Text style={{ fontSize: 12, color: '#64748b' }}>
                        {medCount} medication{medCount > 1 ? 's' : ''}
                      </Text>
                    </View>
                  )}
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    <MaterialIcons name="schedule" size={16} color="#6366f1" />
                    <Text style={{ fontSize: 12, color: '#64748b' }}>
                      {new Date(item.created_at).toLocaleDateString()}
                    </Text>
                  </View>
                </View>
              </Pressable>
            );
          })}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}
