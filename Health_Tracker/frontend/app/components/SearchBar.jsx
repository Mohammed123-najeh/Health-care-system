import React, { useState, useEffect } from 'react';
import { View, TextInput, Pressable, StyleSheet } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

const SearchBar = ({ 
  placeholder, 
  value, 
  onChangeText, 
  onSearch,
  isRTL = false,
  debounceMs = 400 
}) => {
  const [localValue, setLocalValue] = useState(value || '');

  useEffect(() => {
    setLocalValue(value || '');
  }, [value]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (onSearch && localValue !== value) {
        onSearch(localValue);
      }
    }, debounceMs);

    return () => clearTimeout(timer);
  }, [localValue, debounceMs, onSearch, value]);

  const handleChange = (text) => {
    setLocalValue(text);
    if (onChangeText) {
      onChangeText(text);
    }
  };

  const handleClear = () => {
    setLocalValue('');
    if (onChangeText) {
      onChangeText('');
    }
    if (onSearch) {
      onSearch('');
    }
  };

  return (
    <View style={[styles.container, isRTL && styles.containerRTL]}>
      <View style={[styles.searchContainer, isRTL && styles.searchContainerRTL]}>
        <MaterialIcons 
          name="search" 
          size={20} 
          color="#64748b" 
          style={[styles.searchIcon, isRTL && styles.searchIconRTL]} 
        />
        <TextInput
          style={[styles.input, isRTL && styles.inputRTL]}
          placeholder={placeholder}
          placeholderTextColor="#94a3b8"
          value={localValue}
          onChangeText={handleChange}
          textAlign={isRTL ? 'right' : 'left'}
        />
        {localValue.length > 0 && (
          <Pressable
            onPress={handleClear}
            style={({ pressed }) => [
              styles.clearButton,
              { opacity: pressed ? 0.6 : 1 },
            ]}
          >
            <MaterialIcons name="close" size={18} color="#64748b" />
          </Pressable>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#ffffff',
  },
  containerRTL: {
    direction: 'rtl',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1.5,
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
  input: {
    flex: 1,
    fontSize: 15,
    fontWeight: '500',
    color: '#1e293b',
    padding: 0,
  },
  inputRTL: {
    textAlign: 'right',
  },
  clearButton: {
    padding: 4,
    marginLeft: 8,
  },
});

export default SearchBar;
