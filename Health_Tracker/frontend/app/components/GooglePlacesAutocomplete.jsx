import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TextInput, Pressable, ScrollView, Platform, ActivityIndicator, Alert } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

const GOOGLE_MAPS_API_KEY = 'AIzaSyDbWN-hu7uM5UBSnAQ58oQuXNhAr8aBHT0';

// Palestine cities for filtering
const PALESTINE_CITIES = [
  'Ramallah', 'Nablus', 'Salfeet', 'Jenin', 'Tulkarm', 'Qalqilya',
  'Hebron', 'Bethlehem', 'Jericho', 'Jerusalem', 'Gaza', 'Khan Yunis',
  'Rafah', 'Deir al-Balah', 'Beit Jala', 'Beit Sahour', 'Tubas',
  'Ariha', 'Yatta', 'Dura', 'Halhul', 'Bani Na\'im'
];

export default function GooglePlacesAutocomplete({
  value,
  onChange,
  onSelect,
  placeholder = 'Search for address...',
  isRTL = false,
  style = {},
  restrictToPalestine = true,
}) {
  const [query, setQuery] = useState(value || '');
  const [predictions, setPredictions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const timeoutRef = useRef(null);

  useEffect(() => {
    setQuery(value || '');
  }, [value]);

  useEffect(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    if (query.length < 3) {
      setPredictions([]);
      setShowSuggestions(false);
      return;
    }

    timeoutRef.current = setTimeout(() => {
      searchPlaces(query);
    }, 300);

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [query]);

  const searchPlaces = async (searchQuery) => {
    try {
      setLoading(true);
      
      // Use Google Places Autocomplete API
      const components = restrictToPalestine ? 'country:ps' : '';
      const url = `https://maps.googleapis.com/maps/api/place/autocomplete/json?input=${encodeURIComponent(searchQuery)}&key=${GOOGLE_MAPS_API_KEY}&components=${components}&language=en`;
      
      const response = await fetch(url);
      const data = await response.json();
      
      if (data.status === 'OK' && data.predictions) {
        setPredictions(data.predictions);
        setShowSuggestions(true);
      } else {
        setPredictions([]);
        setShowSuggestions(false);
      }
    } catch (error) {
      console.error('Error searching places:', error);
      setPredictions([]);
      setShowSuggestions(false);
    } finally {
      setLoading(false);
    }
  };

  const getPlaceDetails = async (placeId) => {
    try {
      setLoading(true);
      const url = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${placeId}&fields=formatted_address,geometry,address_components,name&key=${GOOGLE_MAPS_API_KEY}`;
      
      const response = await fetch(url);
      const data = await response.json();
      
      if (data.status === 'OK' && data.result) {
        const place = data.result;
        const address = place.formatted_address;
        const lat = place.geometry.location.lat;
        const lng = place.geometry.location.lng;
        
        // Extract city and area from address components
        let city = '';
        let area = '';
        
        if (place.address_components) {
          for (const component of place.address_components) {
            if (component.types.includes('locality')) {
              city = component.long_name;
            } else if (component.types.includes('sublocality') || component.types.includes('sublocality_level_1')) {
              area = component.long_name;
            } else if (component.types.includes('administrative_area_level_2') && !city) {
              city = component.long_name;
            }
          }
        }
        
        // Check if city is in Palestine cities list
        const matchedCity = PALESTINE_CITIES.find(c => 
          address.toLowerCase().includes(c.toLowerCase()) || 
          city.toLowerCase().includes(c.toLowerCase())
        );
        
        if (matchedCity) {
          city = matchedCity;
        }
        
        const result = {
          address,
          city,
          area,
          latitude: lat,
          longitude: lng,
          placeId,
        };
        
        setQuery(address);
        setShowSuggestions(false);
        setPredictions([]);
        
        if (onChange) onChange(address);
        if (onSelect) onSelect(result);
      }
    } catch (error) {
      console.error('Error getting place details:', error);
      Alert.alert('Error', 'Failed to get address details');
    } finally {
      setLoading(false);
    }
  };

  const handleSelect = (prediction) => {
    getPlaceDetails(prediction.place_id);
  };

  const handleCitySelect = (city) => {
    const result = {
      address: city,
      city: city,
      area: '',
      latitude: null,
      longitude: null,
      placeId: null,
    };
    
    setQuery(city);
    setShowSuggestions(false);
    
    if (onChange) onChange(city);
    if (onSelect) onSelect(result);
  };

  return (
    <View style={{ position: 'relative', zIndex: 1000, ...style }}>
      <View style={{
        flexDirection: isRTL ? 'row-reverse' : 'row',
        backgroundColor: '#ffffff',
        borderRadius: 12,
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderWidth: 2,
        borderColor: '#e2e8f0',
        alignItems: 'center',
      }}>
        <MaterialIcons name="location-on" size={22} color="#6366f1" style={{ marginRight: isRTL ? 0 : 12, marginLeft: isRTL ? 12 : 0 }} />
        <TextInput
          placeholder={placeholder}
          value={query}
          onChangeText={(text) => {
            setQuery(text);
            if (onChange) onChange(text);
          }}
          onFocus={() => {
            if (predictions.length > 0) {
              setShowSuggestions(true);
            }
          }}
          style={{
            flex: 1,
            fontSize: 15,
            color: '#1e293b',
            textAlign: isRTL ? 'right' : 'left',
            fontWeight: '500',
          }}
          placeholderTextColor="#94a3b8"
        />
        {loading && (
          <ActivityIndicator size="small" color="#6366f1" style={{ marginLeft: isRTL ? 0 : 8, marginRight: isRTL ? 8 : 0 }} />
        )}
        {query.length > 0 && !loading && (
          <Pressable
            onPress={() => {
              setQuery('');
              setPredictions([]);
              setShowSuggestions(false);
              if (onChange) onChange('');
            }}
            style={{ marginLeft: isRTL ? 0 : 8, marginRight: isRTL ? 8 : 0 }}
          >
            <MaterialIcons name="close" size={20} color="#64748b" />
          </Pressable>
        )}
      </View>

      {/* Quick City Selection */}
      {query.length === 0 && (
        <View style={{ marginTop: 8 }}>
          <Text style={{ fontSize: 13, fontWeight: '600', color: '#64748b', marginBottom: 8, textAlign: isRTL ? 'right' : 'left' }}>
            Quick Select: Palestine Cities
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ flexDirection: isRTL ? 'row-reverse' : 'row' }}
          >
            {PALESTINE_CITIES.map((city) => (
              <Pressable
                key={city}
                onPress={() => handleCitySelect(city)}
                style={{
                  paddingHorizontal: 14,
                  paddingVertical: 8,
                  borderRadius: 20,
                  backgroundColor: '#f1f5f9',
                  marginRight: isRTL ? 0 : 8,
                  marginLeft: isRTL ? 8 : 0,
                  borderWidth: 1,
                  borderColor: '#e2e8f0',
                }}
              >
                <Text style={{ fontSize: 13, fontWeight: '600', color: '#1e293b' }}>
                  {city}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}

      {/* Suggestions Dropdown */}
      {showSuggestions && predictions.length > 0 && (
        <View style={{
          position: 'absolute',
          top: '100%',
          left: 0,
          right: 0,
          backgroundColor: '#ffffff',
          borderRadius: 12,
          marginTop: 8,
          maxHeight: 300,
          borderWidth: 2,
          borderColor: '#e2e8f0',
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.1,
          shadowRadius: 12,
          elevation: 8,
          zIndex: 1001,
        }}>
          <ScrollView style={{ maxHeight: 300 }}>
            {predictions.map((prediction, index) => (
              <Pressable
                key={prediction.place_id}
                onPress={() => handleSelect(prediction)}
                style={{
                  padding: 16,
                  borderBottomWidth: index < predictions.length - 1 ? 1 : 0,
                  borderBottomColor: '#e2e8f0',
                  flexDirection: isRTL ? 'row-reverse' : 'row',
                  alignItems: 'center',
                }}
              >
                <MaterialIcons name="place" size={20} color="#6366f1" style={{ marginRight: isRTL ? 0 : 12, marginLeft: isRTL ? 12 : 0 }} />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 15, fontWeight: '600', color: '#1e293b', textAlign: isRTL ? 'right' : 'left' }}>
                    {prediction.structured_formatting?.main_text || prediction.description}
                  </Text>
                  {prediction.structured_formatting?.secondary_text && (
                    <Text style={{ fontSize: 13, color: '#64748b', marginTop: 2, textAlign: isRTL ? 'right' : 'left' }}>
                      {prediction.structured_formatting.secondary_text}
                    </Text>
                  )}
                </View>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}
    </View>
  );
}
