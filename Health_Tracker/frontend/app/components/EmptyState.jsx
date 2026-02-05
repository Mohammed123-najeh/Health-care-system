import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

const EmptyState = ({
  icon = 'search-off',
  title,
  message,
  actionLabel,
  onAction,
  isRTL = false,
}) => {
  return (
    <View style={[styles.container, isRTL && styles.containerRTL]}>
      <LinearGradient
        colors={['#f1f5f9', '#e2e8f0']}
        style={styles.iconContainer}
      >
        <MaterialIcons name={icon} size={64} color="#94a3b8" />
      </LinearGradient>
      
      <Text style={[styles.title, isRTL && styles.titleRTL]}>
        {title}
      </Text>
      
      {message && (
        <Text style={[styles.message, isRTL && styles.messageRTL]}>
          {message}
        </Text>
      )}
      
      {onAction && actionLabel && (
        <Pressable
          onPress={onAction}
          style={({ pressed }) => [
            styles.actionButton,
            { opacity: pressed ? 0.8 : 1 },
          ]}
        >
          <LinearGradient
            colors={['#6366f1', '#4f46e5']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.actionGradient}
          >
            <Text style={styles.actionText}>{actionLabel}</Text>
          </LinearGradient>
        </Pressable>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 80,
    paddingHorizontal: 32,
  },
  containerRTL: {
    direction: 'rtl',
  },
  iconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: '#1e293b',
    marginBottom: 12,
    textAlign: 'center',
  },
  titleRTL: {
    textAlign: 'center',
  },
  message: {
    fontSize: 14,
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 32,
  },
  messageRTL: {
    textAlign: 'center',
  },
  actionButton: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  actionGradient: {
    paddingVertical: 14,
    paddingHorizontal: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#ffffff',
  },
});

export default EmptyState;
