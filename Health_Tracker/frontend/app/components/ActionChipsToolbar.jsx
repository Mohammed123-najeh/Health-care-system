import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

const ActionChipsToolbar = ({
  onSortPress,
  onFilterPress,
  onLocationPress,
  onAddPress,
  onClearPress,
  onlineOnly,
  onOnlineToggle,
  filterCount = 0,
  sortLabel = 'Sort',
  locationLabel = 'Location',
  clearLabel = 'Reset',
  isRTL = false,
}) => {
  return (
    <View style={styles.container}>
      <View style={[styles.wrap, isRTL && styles.wrapRTL]}>
        {/* Sort Button */}
        <Pressable
          onPress={onSortPress}
          style={({ pressed }) => [
            styles.actionButton,
            styles.sortButton,
            isRTL && styles.buttonRTL,
            { opacity: pressed ? 0.7 : 1 },
          ]}
        >
          <MaterialIcons name="sort" size={18} color="#6366f1" />
          <Text style={styles.buttonText}>{sortLabel}</Text>
          <MaterialIcons name="keyboard-arrow-down" size={16} color="#6366f1" />
        </Pressable>

        {/* Filter Button */}
        <Pressable
          onPress={onFilterPress}
          style={({ pressed }) => [
            styles.actionButton,
            filterCount > 0 ? styles.filterButtonActive : styles.filterButton,
            isRTL && styles.buttonRTL,
            { opacity: pressed ? 0.7 : 1 },
          ]}
        >
          {filterCount > 0 ? (
            <LinearGradient
              colors={['#8b5cf6', '#7c3aed']}
              style={styles.buttonGradient}
            >
              <MaterialIcons name="tune" size={18} color="#ffffff" />
              <Text style={styles.buttonTextActive}>Filters</Text>
              <View style={styles.filterBadge}>
                <Text style={styles.filterBadgeText}>{filterCount}</Text>
              </View>
            </LinearGradient>
          ) : (
            <>
              <MaterialIcons name="tune" size={18} color="#8b5cf6" />
              <Text style={styles.buttonText}>Filters</Text>
            </>
          )}
        </Pressable>

        {/* Online Toggle Button */}
        <Pressable
          onPress={onOnlineToggle}
          style={({ pressed }) => [
            styles.actionButton,
            onlineOnly ? styles.onlineButtonActive : styles.onlineButton,
            isRTL && styles.buttonRTL,
            { opacity: pressed ? 0.7 : 1 },
          ]}
        >
          {onlineOnly ? (
            <LinearGradient
              colors={['#10b981', '#059669']}
              style={styles.buttonGradient}
            >
              <MaterialIcons name="videocam" size={18} color="#ffffff" />
              <Text style={styles.buttonTextActive}>Online</Text>
              <View style={styles.onlineIndicator}>
                <View style={styles.onlineDot} />
              </View>
            </LinearGradient>
          ) : (
            <>
              <MaterialIcons name="videocam" size={18} color="#94a3b8" />
              <Text style={[styles.buttonText, { color: '#94a3b8' }]}>Online</Text>
            </>
          )}
        </Pressable>

        {/* Location Button */}
        <Pressable
          onPress={onLocationPress}
          style={({ pressed }) => [
            styles.actionButton,
            styles.locationButton,
            isRTL && styles.buttonRTL,
            { opacity: pressed ? 0.7 : 1 },
          ]}
        >
          <MaterialIcons name="location-on" size={18} color="#10b981" />
          <Text style={[styles.buttonText, { maxWidth: 90 }]} numberOfLines={1}>
            {locationLabel}
          </Text>
          <MaterialIcons name="keyboard-arrow-down" size={16} color="#10b981" />
        </Pressable>

        {/* Clear / Reset */}
        {onClearPress && filterCount > 0 && (
          <Pressable
            onPress={onClearPress}
            style={({ pressed }) => [
              styles.actionButton,
              styles.clearButton,
              isRTL && styles.buttonRTL,
              { opacity: pressed ? 0.7 : 1 },
            ]}
          >
            <MaterialIcons name="restart-alt" size={18} color="#ef4444" />
            <Text style={[styles.buttonText, { color: '#ef4444' }]} numberOfLines={1}>
              {clearLabel}
            </Text>
          </Pressable>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#ffffff',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  wrap: {
    paddingHorizontal: 16,
    gap: 10,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  wrapRTL: {
    flexDirection: 'row-reverse',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 20,
    gap: 8,
    minHeight: 42,
    justifyContent: 'center',
    flexBasis: '48%',
    flexGrow: 1,
    minWidth: 150,
  },
  buttonRTL: {
    flexDirection: 'row-reverse',
  },
  sortButton: {
    backgroundColor: '#f0f9ff',
    borderWidth: 1.5,
    borderColor: '#bae6fd',
  },
  filterButton: {
    backgroundColor: '#f8fafc',
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
  },
  filterButtonActive: {
    borderWidth: 0,
    overflow: 'hidden',
  },
  buttonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 20,
    gap: 8,
    minHeight: 42,
    justifyContent: 'center',
  },
  onlineButton: {
    backgroundColor: '#f8fafc',
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
  },
  onlineButtonActive: {
    borderWidth: 0,
    overflow: 'hidden',
  },
  locationButton: {
    backgroundColor: '#f0fdf4',
    borderWidth: 1.5,
    borderColor: '#86efac',
  },
  clearButton: {
    backgroundColor: '#fff1f2',
    borderWidth: 1.5,
    borderColor: '#fecdd3',
  },
  buttonText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#475569',
    letterSpacing: 0.2,
  },
  buttonTextActive: {
    fontSize: 13,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: 0.2,
  },
  filterBadge: {
    backgroundColor: '#ffffff',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    marginLeft: 2,
  },
  filterBadgeText: {
    fontSize: 10,
    fontWeight: '900',
    color: '#8b5cf6',
  },
  onlineIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#ffffff',
    marginLeft: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  onlineDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10b981',
  },
});

export default ActionChipsToolbar;
