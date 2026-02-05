import React, { useState } from 'react';
import { View, Text, Pressable, Modal, ScrollView, StyleSheet, TextInput } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const FilterBottomSheet = ({
  visible,
  onClose,
  specializations = [],
  selectedSpecializations = [],
  onToggleSpecialization,
  onApplyFilters,
  onClearFilters,
  isRTL = false,
}) => {
  const insets = useSafeAreaInsets();
  const [searchQuery, setSearchQuery] = useState('');

  const filteredSpecializations = specializations.filter(spec =>
    spec.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <Pressable style={styles.overlay} onPress={onClose}>
        <Pressable style={styles.container} onPress={(e) => e.stopPropagation()}>
          <View style={[styles.header, isRTL && styles.headerRTL]}>
            <Text style={[styles.headerTitle, isRTL && styles.headerTitleRTL]}>
              Filters
            </Text>
            <Pressable onPress={onClose} style={styles.closeButton}>
              <MaterialIcons name="close" size={24} color="#64748b" />
            </Pressable>
          </View>

          {/* Search */}
          <View style={[styles.searchContainer, isRTL && styles.searchContainerRTL]}>
            <MaterialIcons
              name="search"
              size={18}
              color="#64748b"
              style={[styles.searchIcon, isRTL && styles.searchIconRTL]}
            />
            <TextInput
              style={[styles.searchInput, isRTL && styles.searchInputRTL]}
              placeholder="Search specializations..."
              placeholderTextColor="#94a3b8"
              value={searchQuery}
              onChangeText={setSearchQuery}
              textAlign={isRTL ? 'right' : 'left'}
            />
          </View>

          {/* Specializations */}
          <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
            <Text style={[styles.sectionTitle, isRTL && styles.sectionTitleRTL]}>
              Specializations
            </Text>
            <View style={styles.chipsContainer}>
              {filteredSpecializations.map((spec) => {
                const isSelected = selectedSpecializations.includes(spec.id);
                return (
                  <Pressable
                    key={spec.id}
                    onPress={() => onToggleSpecialization(spec.id)}
                    style={({ pressed }) => [
                      styles.chip,
                      isSelected && styles.chipSelected,
                      { opacity: pressed ? 0.7 : 1 },
                    ]}
                  >
                    <MaterialIcons
                      name={spec.icon}
                      size={16}
                      color={isSelected ? '#ffffff' : spec.color}
                    />
                    <Text style={[
                      styles.chipText,
                      isSelected && styles.chipTextSelected,
                    ]}>
                      {spec.name}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>

          {/* Actions */}
          <View style={[styles.actions, isRTL && styles.actionsRTL]}>
            <Pressable
              onPress={() => {
                onClearFilters();
                onClose();
              }}
              style={({ pressed }) => [
                styles.actionButton,
                styles.clearButton,
                { opacity: pressed ? 0.8 : 1 },
              ]}
            >
              <Text style={styles.clearButtonText}>Clear</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                onApplyFilters();
                onClose();
              }}
              style={({ pressed }) => [
                styles.actionButton,
                styles.applyButton,
                { opacity: pressed ? 0.9 : 1 },
              ]}
            >
              <Text style={styles.applyButtonText}>Apply</Text>
            </Pressable>
          </View>

          <View style={{ height: insets.bottom }} />
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  container: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '85%',
    paddingTop: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  headerRTL: {
    flexDirection: 'row-reverse',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#1e293b',
  },
  headerTitleRTL: {
    textAlign: 'right',
  },
  closeButton: {
    padding: 4,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 20,
    marginVertical: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  searchContainerRTL: {
    flexDirection: 'row-reverse',
  },
  searchIcon: {
    marginRight: 10,
  },
  searchIconRTL: {
    marginRight: 0,
    marginLeft: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: '#1e293b',
    padding: 0,
  },
  searchInputRTL: {
    textAlign: 'right',
  },
  scrollView: {
    maxHeight: 400,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1e293b',
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  sectionTitleRTL: {
    textAlign: 'right',
  },
  chipsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 20,
    gap: 10,
    paddingBottom: 20,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 20,
    backgroundColor: '#f8fafc',
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    gap: 6,
  },
  chipSelected: {
    backgroundColor: '#6366f1',
    borderColor: '#6366f1',
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748b',
  },
  chipTextSelected: {
    color: '#ffffff',
  },
  actions: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 16,
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  actionsRTL: {
    flexDirection: 'row-reverse',
  },
  actionButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearButton: {
    backgroundColor: '#f8fafc',
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
  },
  applyButton: {
    backgroundColor: '#6366f1',
  },
  clearButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#64748b',
  },
  applyButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#ffffff',
  },
});

export default FilterBottomSheet;
