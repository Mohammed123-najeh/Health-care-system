import React from 'react';
import { View, Text } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';

const SummaryCard = ({ 
  summary, 
  title = "AI Summary",
  icon = "lightbulb",
  gradientColors = ['#10b981', '#059669'],
  iconBackgroundColor = '#d1fae5',
  iconColor = '#10b981',
  badgeText = "Analyzed",
  badgeColor = '#d1fae5',
  badgeTextColor = '#10b981'
}) => {
  if (!summary) return null;

  return (
    <View className="bg-white rounded-3xl p-6 mb-6" style={{
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.1,
      shadowRadius: 12,
      elevation: 5,
    }}>
      <LinearGradient
        colors={gradientColors}
        className="absolute inset-0 rounded-3xl"
        style={{ opacity: 0.1 }}
      />
      
      <View className="flex-row items-center mb-4">
        <View 
          className="w-12 h-12 rounded-full items-center justify-center mr-4"
          style={{ backgroundColor: iconBackgroundColor }}
        >
          <MaterialIcons name={icon} size={24} color={iconColor} />
        </View>
        <Text className="text-xl font-bold text-gray-800 flex-1">{title}</Text>
        {badgeText && (
          <View 
            className="px-3 py-1 rounded-full"
            style={{ backgroundColor: badgeColor }}
          >
            <Text 
              className="text-xs font-medium"
              style={{ color: badgeTextColor }}
            >
              {badgeText}
            </Text>
          </View>
        )}
      </View>

      <Text className="text-gray-700 text-base leading-6">
        {summary}
      </Text>
    </View>
  );
};

export default SummaryCard;
