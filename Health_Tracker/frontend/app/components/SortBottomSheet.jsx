import React from 'react';
import { View, Text, Pressable, Modal, StyleSheet } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const SortBottomSheet = ({
  visible,
  onClose,
  options,
  selectedSort,
  onSelectSort,
  isRTL = false,
}) => {
  const insets = useSafeAreaInsets();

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
              Sort By
            </Text>
            <Pressable onPress={onClose} style={styles.closeButton}>
              <MaterialIcons name="close" size={24} color="#64748b" />
            </Pressable>
          </View>

          <View style={styles.optionsContainer}>
            {options.map((option) => {
              const isSelected = selectedSort === option.id;
              return (
                <Pressable
                  key={option.id}
                  onPress={() => {
                    onSelectSort(option.id);
                    onClose();
                  }}
                  style={({ pressed }) => [
                    styles.option,
                    isSelected && styles.optionSelected,
                    isRTL && styles.optionRTL,
                    { opacity: pressed ? 0.7 : 1 },
                  ]}
                >
                  <MaterialIcons
                    name={option.icon}
                    size={20}
                    color={isSelected ? '#6366f1' : '#64748b'}
                    style={[styles.optionIcon, isRTL && styles.optionIconRTL]}
                  />
                  <Text style={[
                    styles.optionText,
                    isSelected && styles.optionTextSelected,
                  ]}>
                    {option.label}
                  </Text>
                  {isSelected && (
                    <MaterialIcons name="check" size={20} color="#6366f1" />
                  )}
                </Pressable>
              );
            })}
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
    maxHeight: '80%',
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
  optionsContainer: {
    paddingVertical: 8,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
    gap: 12,
  },
  optionRTL: {
    flexDirection: 'row-reverse',
  },
  optionSelected: {
    backgroundColor: '#f0f9ff',
  },
  optionIcon: {
    marginRight: 0,
  },
  optionIconRTL: {
    marginLeft: 0,
  },
  optionText: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: '#64748b',
  },
  optionTextSelected: {
    color: '#6366f1',
    fontWeight: '800',
  },
});

export default SortBottomSheet;
