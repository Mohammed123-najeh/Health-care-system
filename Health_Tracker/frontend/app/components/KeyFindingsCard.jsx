import React, { useState } from 'react';
import { View, Text, Pressable, Animated, FlatList } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

const KeyFindingsCard = ({ findings }) => {
  const [expandedItems, setExpandedItems] = useState({});

  if (!findings || findings.length === 0) {
    return null;
  }

  const toggleExpanded = (index) => {
    setExpandedItems(prev => ({
      ...prev,
      [index]: !prev[index]
    }));
  };

  const getPriorityColor = (priority) => {
    switch (priority?.toLowerCase()) {
      case 'high': return '#ef4444'; // Red
      case 'medium': return '#f59e0b'; // Orange
      case 'low': return '#10b981'; // Green
      default: return '#6b7280'; // Gray
    }
  };

  const getPriorityIcon = (priority) => {
    switch (priority?.toLowerCase()) {
      case 'high': return 'priority-high';
      case 'medium': return 'warning';
      case 'low': return 'info';
      default: return 'info';
    }
  };

  const getPriorityText = (priority) => {
    switch (priority?.toLowerCase()) {
      case 'high': return 'High Priority';
      case 'medium': return 'Medium Priority';
      case 'low': return 'Low Priority';
      default: return 'Information';
    }
  };

  const renderFinding = ({ item: finding, index }) => {
    const isExpanded = expandedItems[index];
    const priorityColor = getPriorityColor(finding.priority);
    const priorityIcon = getPriorityIcon(finding.priority);
    const priorityText = getPriorityText(finding.priority);

    return (
      <View
        style={{
          backgroundColor: '#ffffff',
          borderRadius: 12,
          marginVertical: 6,
          marginHorizontal: 16,
          borderWidth: 1,
          borderColor: priorityColor + '20',
          shadowColor: priorityColor,
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.1,
          shadowRadius: 4,
          elevation: 3,
        }}
      >
        <Pressable
          onPress={() => toggleExpanded(index)}
          style={({ pressed }) => [
            { padding: 16 },
            pressed && { opacity: 0.7 }
          ]}
        >
          {/* Header */}
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
            {/* Priority Icon */}
            <View
              style={{
                width: 32,
                height: 32,
                borderRadius: 16,
                backgroundColor: priorityColor + '15',
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: 12,
              }}
            >
              <MaterialIcons name={priorityIcon} size={18} color={priorityColor} />
            </View>

            {/* Finding Info */}
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 16, fontWeight: '700', color: '#0f172a', marginBottom: 2 }}>
                {finding.finding}
              </Text>
              <Text style={{ fontSize: 12, color: priorityColor, fontWeight: '600' }}>
                {priorityText}
              </Text>
            </View>

            {/* Expand Icon */}
            <MaterialIcons
              name={isExpanded ? 'keyboard-arrow-up' : 'keyboard-arrow-down'}
              size={24}
              color="#64748b"
            />
          </View>

          {/* Brief Description (always visible) */}
          {finding.brief_explanation && (
            <Text style={{ fontSize: 14, color: '#475569', lineHeight: 20, marginBottom: 12 }}>
              {finding.brief_explanation}
            </Text>
          )}

          {/* Quick Stats */}
          {finding.relevant_values && finding.relevant_values.length > 0 && (
            <View style={{ 
              flexDirection: 'row', 
              flexWrap: 'wrap', 
              marginBottom: 12,
              gap: 8,
            }}>
              {finding.relevant_values.slice(0, 3).map((value, idx) => (
                <View
                  key={idx}
                  style={{
                    backgroundColor: priorityColor + '10',
                    borderRadius: 6,
                    paddingHorizontal: 8,
                    paddingVertical: 4,
                  }}
                >
                  <Text style={{ fontSize: 12, color: priorityColor, fontWeight: '600' }}>
                    {value}
                  </Text>
                </View>
              ))}
              {finding.relevant_values.length > 3 && (
                <View
                  style={{
                    backgroundColor: '#f1f5f9',
                    borderRadius: 6,
                    paddingHorizontal: 8,
                    paddingVertical: 4,
                  }}
                >
                  <Text style={{ fontSize: 12, color: '#64748b' }}>
                    +{finding.relevant_values.length - 3} more
                  </Text>
                </View>
              )}
            </View>
          )}
        </Pressable>

        {/* Expanded Content */}
        <Animated.View
          style={{
            height: isExpanded ? 'auto' : 0,
            overflow: 'hidden',
          }}
        >
          <View style={{ paddingHorizontal: 16, paddingBottom: 16 }}>
            {/* Detailed Explanation */}
            {finding.detailed_explanation && (
              <View style={{ marginBottom: 16 }}>
                <Text style={{ fontSize: 14, fontWeight: '600', color: '#0f172a', marginBottom: 8 }}>
                  Detailed Explanation
                </Text>
                <Text style={{ fontSize: 14, color: '#475569', lineHeight: 20 }}>
                  {finding.detailed_explanation}
                </Text>
              </View>
            )}

            {/* All Relevant Values */}
            {finding.relevant_values && finding.relevant_values.length > 0 && (
              <View style={{ marginBottom: 16 }}>
                <Text style={{ fontSize: 14, fontWeight: '600', color: '#0f172a', marginBottom: 8 }}>
                  Relevant Values
                </Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {finding.relevant_values.map((value, idx) => (
                    <View
                      key={idx}
                      style={{
                        backgroundColor: priorityColor + '10',
                        borderRadius: 8,
                        paddingHorizontal: 12,
                        paddingVertical: 6,
                        borderWidth: 1,
                        borderColor: priorityColor + '30',
                      }}
                    >
                      <Text style={{ fontSize: 13, color: priorityColor, fontWeight: '600' }}>
                        {value}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {/* Clinical Significance */}
            {finding.clinical_significance && (
              <View style={{ marginBottom: 16 }}>
                <Text style={{ fontSize: 14, fontWeight: '600', color: '#0f172a', marginBottom: 8 }}>
                  Clinical Significance
                </Text>
                <Text style={{ fontSize: 14, color: '#475569', lineHeight: 20 }}>
                  {finding.clinical_significance}
                </Text>
              </View>
            )}

            {/* Action Items */}
            {finding.action_items && finding.action_items.length > 0 && (
              <View style={{ marginBottom: 16 }}>
                <Text style={{ fontSize: 14, fontWeight: '600', color: '#0f172a', marginBottom: 8 }}>
                  Recommended Actions
                </Text>
                <View style={{ gap: 8 }}>
                  {finding.action_items.map((action, idx) => (
                    <View
                      key={idx}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'flex-start',
                        paddingHorizontal: 12,
                        paddingVertical: 8,
                        backgroundColor: '#f8fafc',
                        borderRadius: 8,
                        borderLeftWidth: 4,
                        borderLeftColor: priorityColor,
                      }}
                    >
                      <MaterialIcons 
                        name="check-circle-outline" 
                        size={16} 
                        color={priorityColor} 
                        style={{ marginRight: 8, marginTop: 2 }}
                      />
                      <Text style={{ fontSize: 13, color: '#475569', flex: 1, lineHeight: 18 }}>
                        {action}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {/* Additional Context */}
            {finding.additional_context && (
              <View style={{ 
                backgroundColor: '#f8fafc', 
                borderRadius: 8, 
                padding: 12,
                borderLeftWidth: 4,
                borderLeftColor: priorityColor,
              }}>
                <Text style={{ fontSize: 12, color: '#64748b', marginBottom: 4, fontWeight: '600' }}>
                  Additional Context
                </Text>
                <Text style={{ fontSize: 13, color: '#475569', lineHeight: 18 }}>
                  {finding.additional_context}
                </Text>
              </View>
            )}
          </View>
        </Animated.View>
      </View>
    );
  };

  return (
    <View>
      <View style={{ paddingHorizontal: 16, marginBottom: 8 }}>
        <Text style={{ fontSize: 18, fontWeight: '700', color: '#0f172a' }}>
          Key Findings
        </Text>
        <Text style={{ fontSize: 14, color: '#64748b', marginTop: 4 }}>
          Important observations from your report
        </Text>
      </View>
      
      <FlatList
        data={findings}
        renderItem={renderFinding}
        keyExtractor={(item, index) => `finding-${index}`}
        showsVerticalScrollIndicator={false}
        scrollEnabled={false} // Let parent handle scrolling
      />
    </View>
  );
};

export default KeyFindingsCard;
