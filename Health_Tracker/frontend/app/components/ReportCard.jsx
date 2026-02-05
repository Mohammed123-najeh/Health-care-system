import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import labReportService from '../services/labReportService';

const ReportCard = ({ 
  report, 
  onPress, 
  onDelete, 
  showActions = true 
}) => {
  const getStatusColor = (status) => {
    return labReportService.getStatusColor(status);
  };

  const getStatusText = (status) => {
    return labReportService.getStatusText(status);
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  return (
    <Pressable
      onPress={() => onPress?.(report)}
      className="bg-white rounded-2xl p-4 mb-4"
      style={{
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
      }}
    >
      <View className="flex-row items-center justify-between mb-3">
        <View className="flex-row items-center flex-1">
          <View 
            className="w-12 h-12 rounded-full items-center justify-center mr-3"
            style={{ backgroundColor: `${getStatusColor(report.status)}20` }}
          >
            <MaterialIcons 
              name="assignment" 
              size={24} 
              color={getStatusColor(report.status)} 
            />
          </View>
          <View className="flex-1">
            <Text className="text-gray-800 font-medium text-base">
              Lab Report
            </Text>
            <Text className="text-gray-500 text-sm">
              {formatDate(report.created_at)}
            </Text>
          </View>
        </View>
        
        <View className="items-end">
          <View 
            className="px-3 py-1 rounded-full"
            style={{ backgroundColor: `${getStatusColor(report.status)}20` }}
          >
            <Text 
              className="text-xs font-medium"
              style={{ color: getStatusColor(report.status) }}
            >
              {getStatusText(report.status)}
            </Text>
          </View>
        </View>
      </View>

      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center">
          <MaterialIcons name="description" size={16} color="#6b7280" />
          <Text className="text-gray-500 text-sm ml-1">
            {report.file_type?.toUpperCase() || 'FILE'} • {report.file_size_formatted || 'Unknown size'}
          </Text>
        </View>
        
        {showActions && (
          <View className="flex-row items-center">
            <Pressable
              onPress={() => onPress?.(report)}
              className="p-2 rounded-full bg-blue-50 mr-2"
            >
              <MaterialIcons name="visibility" size={16} color="#3b82f6" />
            </Pressable>
            
            {onDelete && (
              <Pressable
                onPress={() => onDelete?.(report)}
                className="p-2 rounded-full bg-red-50"
              >
                <MaterialIcons name="delete" size={16} color="#ef4444" />
              </Pressable>
            )}
          </View>
        )}
      </View>

      {report.simplified_summary && (
        <View className="mt-3 p-3 bg-green-50 rounded-lg">
          <Text className="text-green-700 text-sm font-medium mb-1">
            Summary Available
          </Text>
          <Text className="text-green-600 text-xs" numberOfLines={2}>
            {report.simplified_summary}
          </Text>
        </View>
      )}

      {report.recommendations && Array.isArray(report.recommendations) && report.recommendations.length > 0 && (
        <View className="mt-2 p-2 bg-blue-50 rounded-lg">
          <Text className="text-blue-700 text-xs font-medium">
            {report.recommendations.length} recommendation{report.recommendations.length !== 1 ? 's' : ''} available
          </Text>
        </View>
      )}
    </Pressable>
  );
};

export default ReportCard;
