import React from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

const SegmentTabs = ({ tabs, activeTab, onTabChange, isRTL = false, layout = 'scroll' }) => {
  const isWrap = layout === 'wrap';

  return (
    <View style={styles.container}>
      {isWrap ? (
        <View style={[styles.wrap, isRTL && styles.wrapRTL]}>
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <Pressable
                key={tab.id}
                onPress={() => onTabChange(tab.id)}
                style={({ pressed }) => [
                  styles.tab,
                  styles.tabWrap,
                  isActive && styles.tabActiveWrap,
                  isRTL && styles.tabRTL,
                  { transform: [{ scale: pressed ? 0.98 : 1 }] },
                ]}
              >
                <MaterialIcons
                  name={tab.icon}
                  size={20}
                  color={isActive ? (tab.color || '#6366f1') : '#94a3b8'}
                  style={[styles.icon, isRTL && styles.iconRTL]}
                />
                <Text
                  numberOfLines={1}
                  style={[
                    styles.label,
                    isActive && styles.labelActive,
                    isActive && { color: tab.color || '#6366f1' },
                  ]}
                >
                  {tab.label}
                </Text>
                {tab.badge > 0 && (
                  <View style={[styles.badge, isRTL && styles.badgeRTL]}>
                    <Text style={styles.badgeText}>{tab.badge}</Text>
                  </View>
                )}
              </Pressable>
            );
          })}
        </View>
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={[styles.scrollContent, isRTL && styles.scrollContentRTL]}
          style={isRTL && styles.scrollRTL}
        >
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <Pressable
                key={tab.id}
                onPress={() => onTabChange(tab.id)}
                style={({ pressed }) => [
                  styles.tab,
                  isActive && styles.tabActive,
                  isRTL && styles.tabRTL,
                  { transform: [{ scale: pressed ? 0.95 : 1 }] },
                ]}
              >
                <MaterialIcons
                  name={tab.icon}
                  size={20}
                  color={isActive ? (tab.color || '#6366f1') : '#94a3b8'}
                  style={[styles.icon, isRTL && styles.iconRTL]}
                />
                <Text
                  style={[
                    styles.label,
                    isActive && styles.labelActive,
                    isActive && { color: tab.color || '#6366f1' },
                  ]}
                >
                  {tab.label}
                </Text>
                {tab.badge > 0 && (
                  <View style={[styles.badge, isRTL && styles.badgeRTL]}>
                    <Text style={styles.badgeText}>{tab.badge}</Text>
                  </View>
                )}
              </Pressable>
            );
          })}
        </ScrollView>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 12,
    paddingBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
  },
  scrollContent: {
    paddingHorizontal: 16,
    gap: 8,
  },
  scrollContentRTL: {
    flexDirection: 'row-reverse',
  },
  scrollRTL: {
    direction: 'rtl',
  },
  wrap: {
    paddingHorizontal: 16,
    paddingBottom: 8,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    justifyContent: 'space-between',
  },
  wrapRTL: {
    flexDirection: 'row-reverse',
  },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: 'transparent',
    minWidth: 100,
    justifyContent: 'center',
    gap: 6,
  },
  tabWrap: {
    flexBasis: '48%',
    flexGrow: 1,
    minWidth: 0,
    paddingVertical: 12,
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    backgroundColor: '#ffffff',
  },
  tabRTL: {
    flexDirection: 'row-reverse',
  },
  tabActive: {
    backgroundColor: '#f0f9ff',
    borderBottomWidth: 3,
    borderBottomColor: '#6366f1',
  },
  tabActiveWrap: {
    backgroundColor: '#f0f9ff',
    borderColor: '#93c5fd',
  },
  icon: {
    marginRight: 4,
  },
  iconRTL: {
    marginRight: 0,
    marginLeft: 4,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: '#94a3b8',
  },
  labelActive: {
    fontWeight: '800',
    color: '#6366f1',
  },
  badge: {
    backgroundColor: '#ef4444',
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 2,
    minWidth: 20,
    alignItems: 'center',
    marginLeft: 4,
  },
  badgeRTL: {
    marginLeft: 0,
    marginRight: 4,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#ffffff',
  },
});

export default SegmentTabs;
