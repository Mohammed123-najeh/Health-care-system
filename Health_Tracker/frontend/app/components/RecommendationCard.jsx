import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import labReportService from '../services/labReportService';

const RecommendationCard = ({ 
  recommendations = [], 
  title = "Recommendations",
  onRecommendationPress,
  showActionButtons = false
}) => {
  if (!recommendations || !Array.isArray(recommendations) || recommendations.length === 0) {
    return null;
  }

  const getPriorityColor = (priority) => {
    return labReportService.getPriorityColor(priority);
  };

  const getPriorityIcon = (priority) => {
    return labReportService.getPriorityIcon(priority);
  };

  const renderRecommendation = (recommendation, index) => (
    <Pressable
      key={index}
      onPress={() => onRecommendationPress?.(recommendation)}
      className="mb-4 last:mb-0"
      disabled={!onRecommendationPress}
    >
      <View className="flex-row items-start">
        <View 
          className="w-8 h-8 rounded-full items-center justify-center mr-3 mt-1"
          style={{ 
            backgroundColor: `${getPriorityColor(recommendation.priority)}20` 
          }}
        >
          <MaterialIcons 
            name={getPriorityIcon(recommendation.priority)} 
            size={16} 
            color={getPriorityColor(recommendation.priority)} 
          />
        </View>
        
        <View className="flex-1">
          <Text className="text-gray-800 font-medium mb-1">
            {recommendation.title}
          </Text>
          <Text className="text-gray-600 text-sm leading-5 mb-2">
            {recommendation.description}
          </Text>
          
          <View className="flex-row items-center justify-between">
            <View 
              className="px-2 py-1 rounded-full"
              style={{ 
                backgroundColor: `${getPriorityColor(recommendation.priority)}20` 
              }}
            >
              <Text 
                className="text-xs font-medium capitalize"
                style={{ color: getPriorityColor(recommendation.priority) }}
              >
                {recommendation.priority} priority
              </Text>
            </View>

            {showActionButtons && (
              <View className="flex-row items-center space-x-2">
                <Pressable className="p-1 rounded-full bg-blue-50">
                  <MaterialIcons name="bookmark-border" size={16} color="#3b82f6" />
                </Pressable>
                <Pressable className="p-1 rounded-full bg-green-50">
                  <MaterialIcons name="share" size={16} color="#10b981" />
                </Pressable>
              </View>
            )}
          </View>
        </View>
      </View>
    </Pressable>
  );

  return (
    <View className="bg-white rounded-3xl p-6 mb-6" style={{
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.1,
      shadowRadius: 12,
      elevation: 5,
    }}>
      <View className="flex-row items-center mb-4">
        <View className="w-12 h-12 rounded-full items-center justify-center mr-4" style={{ backgroundColor: '#fef3c7' }}>
          <MaterialIcons name="recommend" size={24} color="#f59e0b" />
        </View>
        <Text className="text-xl font-bold text-gray-800 flex-1">{title}</Text>
        <View className="px-3 py-1 rounded-full bg-blue-100">
          <Text className="text-blue-700 text-xs font-medium">
            {recommendations.length} item{recommendations.length !== 1 ? 's' : ''}
          </Text>
        </View>
      </View>

      {recommendations.map(renderRecommendation)}

      {/* Summary Footer */}
      <View className="mt-4 pt-4 border-t border-gray-100">
        <Text className="text-gray-500 text-xs text-center">
          These recommendations are based on AI analysis and should be discussed with your healthcare provider.
        </Text>
      </View>
    </View>
  );
};

export default RecommendationCard;
