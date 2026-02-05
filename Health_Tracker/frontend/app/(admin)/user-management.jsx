import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  SafeAreaView,
  ScrollView,
  Pressable,
  ActivityIndicator,
  Alert,
  TextInput,
  Modal,
  RefreshControl,
  Platform,
  Dimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import i18n from '../i18n/i18n.config';
import adminService from '../services/adminService';
import Button from '../components/Button';

const { width: screenWidth } = Dimensions.get('window');
const isWeb = Platform.OS === 'web';

export default function UserManagement() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const currentLanguage = i18n.language || 'en';
  const isRTL = currentLanguage === 'ar';
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [filters, setFilters] = useState({
    search: '',
    role: '',
    status: '',
    sort: 'created_at',
    order: 'desc',
    per_page: 20,
    page: 1,
  });
  const [selectedUser, setSelectedUser] = useState(null);
  const [showUserDetails, setShowUserDetails] = useState(false);
  const [showSuspendModal, setShowSuspendModal] = useState(false);
  const [suspendReason, setSuspendReason] = useState('');
  const [showRoleModal, setShowRoleModal] = useState(false);
  const [newRole, setNewRole] = useState('user');

  useEffect(() => {
    loadUsers();
  }, [filters]);

  const loadUsers = async () => {
    try {
      setLoading(true);
      const response = await adminService.getUsers(filters);
      if (response.status === 'success') {
        setUsers(response.data.users.data || response.data.users || []);
        setPagination(response.data.pagination || response.data.users);
      }
    } catch (error) {
      Alert.alert(t('admin.userManagement.error'), t('admin.userManagement.failedToLoad'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadUsers();
  };

  const handleSearch = (text) => {
    setFilters({ ...filters, search: text, page: 1 });
  };

  const handleFilterChange = (key, value) => {
    setFilters({ ...filters, [key]: value, page: 1 });
  };

  const handleViewUser = async (userId) => {
    try {
      const response = await adminService.getUserDetails(userId);
      if (response.status === 'success') {
        setSelectedUser(response.data);
        setShowUserDetails(true);
      }
    } catch (error) {
      Alert.alert(t('admin.userManagement.error'), t('admin.userManagement.failedToLoadDetails'));
    }
  };

  const handleSuspend = async () => {
    if (!suspendReason.trim()) {
      Alert.alert(t('admin.userManagement.error'), t('admin.userManagement.reasonRequired'));
      return;
    }

    try {
      const response = await adminService.suspendUser(selectedUser.basic_info.id, suspendReason);
      if (response.status === 'success') {
        Alert.alert(t('admin.userManagement.success'), t('admin.userManagement.userSuspended'));
        setShowSuspendModal(false);
        setSuspendReason('');
        loadUsers();
      }
    } catch (error) {
      Alert.alert(t('admin.userManagement.error'), error.message || t('admin.userManagement.failedToSuspend'));
    }
  };

  const handleActivate = async (userId) => {
    Alert.alert(
      t('admin.userManagement.activateUser'),
      t('admin.userManagement.activateUserConfirm'),
      [
        { text: t('admin.userManagement.cancel'), style: 'cancel' },
        {
          text: t('admin.userManagement.activateUser'),
          onPress: async () => {
            try {
              const response = await adminService.activateUser(userId);
              if (response.status === 'success') {
                Alert.alert(t('admin.userManagement.success'), t('admin.userManagement.userActivated'));
                loadUsers();
              }
            } catch (error) {
              Alert.alert(t('admin.userManagement.error'), error.message || t('admin.userManagement.failedToActivate'));
            }
          },
        },
      ]
    );
  };

  const handleUpdateRole = async () => {
    try {
      const response = await adminService.updateUserRole(selectedUser.basic_info.id, newRole);
      if (response.status === 'success') {
        Alert.alert(t('admin.userManagement.success'), t('admin.userManagement.roleUpdated'));
        setShowRoleModal(false);
        loadUsers();
        if (showUserDetails) {
          handleViewUser(selectedUser.basic_info.id);
        }
      }
    } catch (error) {
      Alert.alert(t('admin.userManagement.error'), error.message || t('admin.userManagement.failedToUpdateRole'));
    }
  };

  const handleDelete = (userId, userName) => {
    Alert.alert(
      t('admin.userManagement.deleteUser'),
      t('admin.userManagement.deleteUserConfirm', { name: userName }),
      [
        { text: t('admin.userManagement.cancel'), style: 'cancel' },
        {
          text: t('admin.userManagement.deleteUser'),
          style: 'destructive',
          onPress: async () => {
            try {
              const response = await adminService.deleteUser(userId);
              if (response.status === 'success') {
                Alert.alert(t('admin.userManagement.success'), t('admin.userManagement.userDeleted'));
                loadUsers();
              }
            } catch (error) {
              Alert.alert(t('admin.userManagement.error'), error.message || t('admin.userManagement.failedToDelete'));
            }
          },
        },
      ]
    );
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'active':
        return '#10b981';
      case 'suspended':
        return '#ef4444';
      default:
        return '#64748b';
    }
  };

  const getRoleColor = (role) => {
    switch (role) {
      case 'admin':
        return '#8b5cf6';
      case 'doctor':
        return '#3b82f6';
      default:
        return '#64748b';
    }
  };

  // Web Layout - Modern Data Table
  if (isWeb) {
    return (
      <View style={{ flex: 1, flexDirection: 'row', backgroundColor: '#f8fafc' }}>
        {/* Sidebar Navigation */}
        <View style={{
          width: 280,
          backgroundColor: '#ffffff',
          borderRightWidth: 1,
          borderRightColor: '#e2e8f0',
          paddingTop: 24,
          paddingBottom: 24,
          shadowColor: '#000',
          shadowOffset: { width: 2, height: 0 },
          shadowOpacity: 0.05,
          shadowRadius: 8,
          elevation: 3,
        }}>
          <View style={{ paddingHorizontal: 24, marginBottom: 32 }}>
            <Text style={{ fontSize: 24, fontWeight: '800', color: '#1e293b', marginBottom: 4 }}>
              Admin Panel
            </Text>
            <Text style={{ fontSize: 13, color: '#64748b' }}>
              System Management
            </Text>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            <Pressable
              onPress={() => router.push('/(admin)/dashboard')}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                paddingVertical: 14,
                paddingHorizontal: 24,
                marginHorizontal: 12,
                borderRadius: 12,
                marginBottom: 8,
                backgroundColor: pressed ? '#f1f5f9' : 'transparent',
                opacity: pressed ? 0.8 : 1,
              })}
            >
              <MaterialIcons name="dashboard" size={20} color="#64748b" />
              <Text style={{ fontSize: 15, fontWeight: '600', color: '#1e293b', marginLeft: 12 }}>
                Dashboard
              </Text>
            </Pressable>

            <Pressable
              onPress={() => router.push('/(admin)/user-management')}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                paddingVertical: 14,
                paddingHorizontal: 24,
                backgroundColor: '#6366f1',
                marginHorizontal: 12,
                borderRadius: 12,
                marginBottom: 8,
                opacity: pressed ? 0.8 : 1,
              })}
            >
              <MaterialIcons name="people" size={20} color="#ffffff" />
              <Text style={{ fontSize: 15, fontWeight: '600', color: '#ffffff', marginLeft: 12 }}>
                {t('admin.userManagement.title')}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => router.push('/(admin)/analytics')}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                paddingVertical: 14,
                paddingHorizontal: 24,
                marginHorizontal: 12,
                borderRadius: 12,
                marginBottom: 8,
                backgroundColor: pressed ? '#f1f5f9' : 'transparent',
                opacity: pressed ? 0.8 : 1,
              })}
            >
              <MaterialIcons name="analytics" size={20} color="#64748b" />
              <Text style={{ fontSize: 15, fontWeight: '600', color: '#1e293b', marginLeft: 12 }}>
                Analytics
              </Text>
            </Pressable>
          </ScrollView>

          <View style={{ paddingHorizontal: 24, paddingTop: 24, borderTopWidth: 1, borderTopColor: '#e2e8f0', marginTop: 'auto' }}>
            <Pressable
              onPress={() => router.push('/(tabs)/home')}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                paddingVertical: 12,
                paddingHorizontal: 16,
                borderRadius: 10,
                backgroundColor: pressed ? '#f1f5f9' : 'transparent',
                marginBottom: 8,
              })}
            >
              <MaterialIcons name="home" size={18} color="#64748b" />
              <Text style={{ fontSize: 14, fontWeight: '600', color: '#64748b', marginLeft: 10 }}>
                Back to App
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Main Content Area */}
        <View style={{ flex: 1, flexDirection: 'column' }}>
          {/* Header */}
          <View style={{
            backgroundColor: '#ffffff',
            borderBottomWidth: 1,
            borderBottomColor: '#e2e8f0',
            padding: 24,
          }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <View>
                <Text style={{ fontSize: 28, fontWeight: '800', color: '#1e293b', marginBottom: 4 }}>
                  {t('admin.userManagement.title')}
                </Text>
                <Text style={{ fontSize: 14, color: '#64748b' }}>
                  {pagination?.total || 0} {t('admin.userManagement.totalUsers')}
                </Text>
              </View>
            </View>

            {/* Search and Filters */}
            <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
              <View style={{ flex: 1, position: 'relative' }}>
                <MaterialIcons 
                  name="search" 
                  size={20} 
                  color="#94a3b8" 
                  style={{ position: 'absolute', left: 16, top: 14, zIndex: 1 }}
                />
                <TextInput
                  placeholder={t('admin.userManagement.searchUsers')}
                  value={filters.search}
                  onChangeText={handleSearch}
                  style={{
                    backgroundColor: '#f8fafc',
                    borderRadius: 10,
                    paddingHorizontal: 16,
                    paddingLeft: 48,
                    paddingVertical: 12,
                    fontSize: 14,
                    borderWidth: 1,
                    borderColor: '#e2e8f0',
                    width: '100%',
                  }}
                />
              </View>
              <Pressable
                onPress={() => {
                  const options = ['', 'user', 'doctor', 'admin'];
                  const currentIndex = options.indexOf(filters.role);
                  const nextIndex = (currentIndex + 1) % options.length;
                  handleFilterChange('role', options[nextIndex]);
                }}
                style={{
                  paddingVertical: 12,
                  paddingHorizontal: 20,
                  borderRadius: 10,
                  backgroundColor: filters.role ? '#dbeafe' : '#f8fafc',
                  borderWidth: 1,
                  borderColor: filters.role ? '#3b82f6' : '#e2e8f0',
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <MaterialIcons name="filter-list" size={18} color={filters.role ? '#3b82f6' : '#64748b'} />
                <Text style={{
                  fontSize: 14,
                  fontWeight: '600',
                  color: filters.role ? '#1e40af' : '#64748b',
                }}>
                  {filters.role ? t('admin.userManagement.role', { role: filters.role }) : 'All Roles'}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  const options = ['', 'active', 'suspended'];
                  const currentIndex = options.indexOf(filters.status);
                  const nextIndex = (currentIndex + 1) % options.length;
                  handleFilterChange('status', options[nextIndex]);
                }}
                style={{
                  paddingVertical: 12,
                  paddingHorizontal: 20,
                  borderRadius: 10,
                  backgroundColor: filters.status ? '#fef3c7' : '#f8fafc',
                  borderWidth: 1,
                  borderColor: filters.status ? '#f59e0b' : '#e2e8f0',
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <MaterialIcons name="filter-list" size={18} color={filters.status ? '#f59e0b' : '#64748b'} />
                <Text style={{
                  fontSize: 14,
                  fontWeight: '600',
                  color: filters.status ? '#92400e' : '#64748b',
                }}>
                  {filters.status ? t('admin.userManagement.status', { status: filters.status }) : 'All Status'}
                </Text>
              </Pressable>
            </View>
          </View>

          {/* Data Table */}
          {loading && !refreshing ? (
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
              <ActivityIndicator size="large" color="#6366f1" />
            </View>
          ) : (
            <ScrollView
              style={{ flex: 1 }}
              contentContainerStyle={{ padding: 24 }}
              refreshControl={
                <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
              }
            >
              {/* Table Header */}
              <View style={{
                backgroundColor: '#ffffff',
                borderRadius: 12,
                borderWidth: 1,
                borderColor: '#e2e8f0',
                overflow: 'hidden',
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.05,
                shadowRadius: 8,
                elevation: 2,
              }}>
                {/* Table Header Row */}
                <View style={{
                  flexDirection: 'row',
                  backgroundColor: '#f8fafc',
                  paddingVertical: 16,
                  paddingHorizontal: 20,
                  borderBottomWidth: 1,
                  borderBottomColor: '#e2e8f0',
                }}>
                  <Text style={{ flex: 2, fontSize: 13, fontWeight: '700', color: '#64748b', textTransform: 'uppercase' }}>
                    User
                  </Text>
                  <Text style={{ flex: 1, fontSize: 13, fontWeight: '700', color: '#64748b', textTransform: 'uppercase' }}>
                    Role
                  </Text>
                  <Text style={{ flex: 1, fontSize: 13, fontWeight: '700', color: '#64748b', textTransform: 'uppercase' }}>
                    Status
                  </Text>
                  <Text style={{ flex: 1, fontSize: 13, fontWeight: '700', color: '#64748b', textTransform: 'uppercase' }}>
                    Activity
                  </Text>
                  <Text style={{ flex: 1, fontSize: 13, fontWeight: '700', color: '#64748b', textTransform: 'uppercase', textAlign: 'right' }}>
                    Actions
                  </Text>
                </View>

                {/* Table Rows */}
                {users.map((user) => (
                  <Pressable
                    key={user.id}
                    onPress={() => handleViewUser(user.id)}
                    style={({ pressed }) => ({
                      flexDirection: 'row',
                      paddingVertical: 16,
                      paddingHorizontal: 20,
                      borderBottomWidth: 1,
                      borderBottomColor: '#f1f5f9',
                      backgroundColor: pressed ? '#f8fafc' : '#ffffff',
                      alignItems: 'center',
                    })}
                  >
                    <View style={{ flex: 2 }}>
                      <Text style={{ fontSize: 15, fontWeight: '700', color: '#1e293b', marginBottom: 4 }}>
                        {user.name}
                      </Text>
                      <Text style={{ fontSize: 13, color: '#64748b' }}>
                        {user.email}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <View style={{
                        backgroundColor: getRoleColor(user.role) + '20',
                        paddingHorizontal: 10,
                        paddingVertical: 6,
                        borderRadius: 6,
                        alignSelf: 'flex-start',
                      }}>
                        <Text style={{
                          fontSize: 12,
                          fontWeight: '600',
                          color: getRoleColor(user.role),
                          textTransform: 'capitalize',
                        }}>
                          {user.role}
                        </Text>
                      </View>
                    </View>
                    <View style={{ flex: 1 }}>
                      <View style={{
                        backgroundColor: getStatusColor(user.status) + '20',
                        paddingHorizontal: 10,
                        paddingVertical: 6,
                        borderRadius: 6,
                        alignSelf: 'flex-start',
                      }}>
                        <Text style={{
                          fontSize: 12,
                          fontWeight: '600',
                          color: getStatusColor(user.status),
                          textTransform: 'capitalize',
                        }}>
                          {user.status}
                        </Text>
                      </View>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 13, color: '#64748b', marginBottom: 2 }}>
                        Reports: {user.total_reports || 0}
                      </Text>
                      <Text style={{ fontSize: 13, color: '#64748b' }}>
                        Meds: {user.total_medications || 0}
                      </Text>
                    </View>
                    <View style={{ flex: 1, flexDirection: 'row', justifyContent: 'flex-end', gap: 8 }}>
                      <Pressable
                        onPress={(e) => {
                          e.stopPropagation();
                          handleViewUser(user.id);
                        }}
                        style={{
                          padding: 8,
                          borderRadius: 8,
                          backgroundColor: '#f1f5f9',
                        }}
                      >
                        <MaterialIcons name="visibility" size={18} color="#6366f1" />
                      </Pressable>
                      {user.status === 'suspended' ? (
                        <Pressable
                          onPress={(e) => {
                            e.stopPropagation();
                            handleActivate(user.id);
                          }}
                          style={{
                            padding: 8,
                            borderRadius: 8,
                            backgroundColor: '#d1fae5',
                          }}
                        >
                          <MaterialIcons name="check-circle" size={18} color="#10b981" />
                        </Pressable>
                      ) : (
                        <Pressable
                          onPress={(e) => {
                            e.stopPropagation();
                            setSelectedUser({ basic_info: user });
                            setShowSuspendModal(true);
                          }}
                          style={{
                            padding: 8,
                            borderRadius: 8,
                            backgroundColor: '#fee2e2',
                          }}
                        >
                          <MaterialIcons name="block" size={18} color="#ef4444" />
                        </Pressable>
                      )}
                    </View>
                  </Pressable>
                ))}

                {users.length === 0 && !loading && (
                  <View style={{ padding: 40, alignItems: 'center' }}>
                    <MaterialIcons name="people-outline" size={48} color="#cbd5e1" />
                    <Text style={{ fontSize: 16, color: '#64748b', marginTop: 12 }}>
                      {t('admin.userManagement.noUsersFound')}
                    </Text>
                  </View>
                )}
              </View>

              {/* Pagination */}
              {pagination && pagination.last_page > 1 && (
                <View style={{
                  flexDirection: 'row',
                  justifyContent: 'center',
                  alignItems: 'center',
                  marginTop: 24,
                  gap: 12,
                }}>
                  <Pressable
                    onPress={() => {
                      if (pagination.current_page > 1) {
                        handleFilterChange('page', pagination.current_page - 1);
                      }
                    }}
                    disabled={pagination.current_page === 1}
                    style={{
                      paddingHorizontal: 20,
                      paddingVertical: 10,
                      borderRadius: 8,
                      backgroundColor: pagination.current_page === 1 ? '#f1f5f9' : '#6366f1',
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 8,
                    }}
                  >
                    <MaterialIcons 
                      name="chevron-left" 
                      size={18} 
                      color={pagination.current_page === 1 ? '#94a3b8' : '#ffffff'} 
                    />
                    <Text style={{
                      color: pagination.current_page === 1 ? '#94a3b8' : '#ffffff',
                      fontWeight: '600',
                    }}>
                      Previous
                    </Text>
                  </Pressable>

                  <Text style={{ color: '#64748b', fontWeight: '600', paddingHorizontal: 16 }}>
                    Page {pagination.current_page} of {pagination.last_page}
                  </Text>

                  <Pressable
                    onPress={() => {
                      if (pagination.current_page < pagination.last_page) {
                        handleFilterChange('page', pagination.current_page + 1);
                      }
                    }}
                    disabled={pagination.current_page === pagination.last_page}
                    style={{
                      paddingHorizontal: 20,
                      paddingVertical: 10,
                      borderRadius: 8,
                      backgroundColor: pagination.current_page === pagination.last_page ? '#f1f5f9' : '#6366f1',
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 8,
                    }}
                  >
                    <Text style={{
                      color: pagination.current_page === pagination.last_page ? '#94a3b8' : '#ffffff',
                      fontWeight: '600',
                    }}>
                      Next
                    </Text>
                    <MaterialIcons 
                      name="chevron-right" 
                      size={18} 
                      color={pagination.current_page === pagination.last_page ? '#94a3b8' : '#ffffff'} 
                    />
                  </Pressable>
                </View>
              )}
            </ScrollView>
          )}
        </View>

        {/* User Details Modal - Web */}
        <Modal
          visible={showUserDetails}
          animationType="fade"
          transparent={true}
          onRequestClose={() => setShowUserDetails(false)}
        >
          <View style={{
            flex: 1,
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            justifyContent: 'center',
            alignItems: 'center',
            padding: 24,
          }}>
            <View style={{
              backgroundColor: '#ffffff',
              borderRadius: 16,
              width: '90%',
              maxWidth: 600,
              maxHeight: '90%',
              padding: 24,
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.2,
              shadowRadius: 16,
              elevation: 8,
            }}>
              <ScrollView showsVerticalScrollIndicator={true}>
                {selectedUser && (
                  <>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
                      <Text style={{ fontSize: 24, fontWeight: '800', color: '#1e293b' }}>
                        {t('admin.userManagement.userDetails')}
                      </Text>
                      <Pressable onPress={() => setShowUserDetails(false)}>
                        <MaterialIcons name="close" size={28} color="#64748b" />
                      </Pressable>
                    </View>

                    {/* Basic Info */}
                    <View style={{ marginBottom: 24 }}>
                      <Text style={{ fontSize: 18, fontWeight: '700', color: '#1e293b', marginBottom: 12 }}>
                        {t('admin.userManagement.basicInformation')}
                      </Text>
                      <View style={{
                        backgroundColor: '#f8fafc',
                        borderRadius: 12,
                        padding: 16,
                        gap: 12,
                      }}>
                        <View>
                          <Text style={{ fontSize: 12, color: '#64748b', marginBottom: 4 }}>{t('admin.userManagement.name')}</Text>
                          <Text style={{ fontSize: 16, fontWeight: '600', color: '#1e293b' }}>
                            {selectedUser.basic_info.name}
                          </Text>
                        </View>
                        <View>
                          <Text style={{ fontSize: 12, color: '#64748b', marginBottom: 4 }}>{t('admin.userManagement.email')}</Text>
                          <Text style={{ fontSize: 16, fontWeight: '600', color: '#1e293b' }}>
                            {selectedUser.basic_info.email}
                          </Text>
                        </View>
                        <View style={{ flexDirection: 'row', gap: 12 }}>
                          <View style={{ flex: 1 }}>
                            <Text style={{ fontSize: 12, color: '#64748b', marginBottom: 4 }}>Role</Text>
                            <View style={{
                              backgroundColor: getRoleColor(selectedUser.basic_info.role) + '20',
                              paddingHorizontal: 8,
                              paddingVertical: 6,
                              borderRadius: 6,
                              alignSelf: 'flex-start',
                            }}>
                              <Text style={{
                                fontSize: 13,
                                fontWeight: '600',
                                color: getRoleColor(selectedUser.basic_info.role),
                                textTransform: 'capitalize',
                              }}>
                                {selectedUser.basic_info.role}
                              </Text>
                            </View>
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text style={{ fontSize: 12, color: '#64748b', marginBottom: 4 }}>Status</Text>
                            <View style={{
                              backgroundColor: getStatusColor(selectedUser.basic_info.status) + '20',
                              paddingHorizontal: 8,
                              paddingVertical: 6,
                              borderRadius: 6,
                              alignSelf: 'flex-start',
                            }}>
                              <Text style={{
                                fontSize: 13,
                                fontWeight: '600',
                                color: getStatusColor(selectedUser.basic_info.status),
                                textTransform: 'capitalize',
                              }}>
                                {selectedUser.basic_info.status}
                              </Text>
                            </View>
                          </View>
                        </View>
                      </View>
                    </View>

                    {/* Statistics */}
                    <View style={{ marginBottom: 24 }}>
                      <Text style={{ fontSize: 18, fontWeight: '700', color: '#1e293b', marginBottom: 12 }}>
                        {t('admin.userManagement.statistics')}
                      </Text>
                      <View style={{
                        backgroundColor: '#f8fafc',
                        borderRadius: 12,
                        padding: 16,
                        flexDirection: 'row',
                        flexWrap: 'wrap',
                        gap: 16,
                      }}>
                        <View style={{ flex: 1, minWidth: 120 }}>
                          <Text style={{ fontSize: 12, color: '#64748b', marginBottom: 4 }}>Medications</Text>
                          <Text style={{ fontSize: 24, fontWeight: '800', color: '#1e293b' }}>
                            {selectedUser.statistics?.total_medications || 0}
                          </Text>
                        </View>
                        <View style={{ flex: 1, minWidth: 120 }}>
                          <Text style={{ fontSize: 12, color: '#64748b', marginBottom: 4 }}>Lab Reports</Text>
                          <Text style={{ fontSize: 24, fontWeight: '800', color: '#1e293b' }}>
                            {selectedUser.statistics?.total_lab_reports || 0}
                          </Text>
                        </View>
                        <View style={{ flex: 1, minWidth: 120 }}>
                          <Text style={{ fontSize: 12, color: '#64748b', marginBottom: 4 }}>Doctor Visits</Text>
                          <Text style={{ fontSize: 24, fontWeight: '800', color: '#1e293b' }}>
                            {selectedUser.statistics?.total_doctor_visits || 0}
                          </Text>
                        </View>
                        <View style={{ flex: 1, minWidth: 120 }}>
                          <Text style={{ fontSize: 12, color: '#64748b', marginBottom: 4 }}>Conversations</Text>
                          <Text style={{ fontSize: 24, fontWeight: '800', color: '#1e293b' }}>
                            {selectedUser.statistics?.total_conversations || 0}
                          </Text>
                        </View>
                      </View>
                    </View>

                    {/* Actions */}
                    <View style={{ gap: 12 }}>
                      {selectedUser.basic_info.status === 'suspended' ? (
                        <Pressable
                          onPress={() => {
                            setShowUserDetails(false);
                            handleActivate(selectedUser.basic_info.id);
                          }}
                          style={{
                            paddingVertical: 14,
                            borderRadius: 10,
                            backgroundColor: '#10b981',
                            alignItems: 'center',
                          }}
                        >
                          <Text style={{ color: '#ffffff', fontWeight: '600', fontSize: 15 }}>
                            {t('admin.userManagement.activateUser')}
                          </Text>
                        </Pressable>
                      ) : (
                        <Pressable
                          onPress={() => {
                            setShowSuspendModal(true);
                          }}
                          style={{
                            paddingVertical: 14,
                            borderRadius: 10,
                            backgroundColor: '#ffffff',
                            borderWidth: 1,
                            borderColor: '#ef4444',
                            alignItems: 'center',
                          }}
                        >
                          <Text style={{ color: '#ef4444', fontWeight: '600', fontSize: 15 }}>
                            {t('admin.userManagement.suspendUser')}
                          </Text>
                        </Pressable>
                      )}

                      <Pressable
                        onPress={() => {
                          setNewRole(selectedUser.basic_info.role);
                          setShowRoleModal(true);
                        }}
                        style={{
                          paddingVertical: 14,
                          borderRadius: 10,
                          backgroundColor: '#ffffff',
                          borderWidth: 1,
                          borderColor: '#e2e8f0',
                          alignItems: 'center',
                        }}
                      >
                        <Text style={{ color: '#1e293b', fontWeight: '600', fontSize: 15 }}>
                          {t('admin.userManagement.changeRole')}
                        </Text>
                      </Pressable>
                    </View>
                  </>
                )}
              </ScrollView>
            </View>
          </View>
        </Modal>

        {/* Suspend Modal - Web */}
        <Modal
          visible={showSuspendModal}
          transparent={true}
          animationType="fade"
          onRequestClose={() => setShowSuspendModal(false)}
        >
          <View style={{
            flex: 1,
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            justifyContent: 'center',
            alignItems: 'center',
            padding: 24,
          }}>
            <View style={{
              backgroundColor: '#ffffff',
              borderRadius: 16,
              padding: 24,
              width: '90%',
              maxWidth: 500,
            }}>
              <Text style={{ fontSize: 20, fontWeight: '700', color: '#1e293b', marginBottom: 8 }}>
                {t('admin.userManagement.suspendUser')}
              </Text>
              <Text style={{ fontSize: 14, color: '#64748b', marginBottom: 16 }}>
                {t('admin.userManagement.suspendUserDesc')}
              </Text>
              <TextInput
                placeholder={t('admin.userManagement.enterReason')}
                value={suspendReason}
                onChangeText={setSuspendReason}
                style={{
                  backgroundColor: '#f8fafc',
                  borderRadius: 10,
                  padding: 12,
                  fontSize: 14,
                  borderWidth: 1,
                  borderColor: '#e2e8f0',
                  marginBottom: 16,
                  minHeight: 100,
                  textAlignVertical: 'top',
                }}
                multiline
                numberOfLines={4}
              />
              <View style={{ flexDirection: 'row', gap: 12 }}>
                <Pressable
                  onPress={() => {
                    setShowSuspendModal(false);
                    setSuspendReason('');
                  }}
                  style={{
                    flex: 1,
                    paddingVertical: 12,
                    borderRadius: 10,
                    backgroundColor: '#f1f5f9',
                    alignItems: 'center',
                  }}
                >
                  <Text style={{ color: '#64748b', fontWeight: '600' }}>{t('admin.userManagement.cancel')}</Text>
                </Pressable>
                <Pressable
                  onPress={handleSuspend}
                  style={{
                    flex: 1,
                    paddingVertical: 12,
                    borderRadius: 10,
                    backgroundColor: '#ef4444',
                    alignItems: 'center',
                  }}
                >
                  <Text style={{ color: '#ffffff', fontWeight: '600' }}>{t('admin.userManagement.suspend')}</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </Modal>

        {/* Role Change Modal - Web */}
        <Modal
          visible={showRoleModal}
          transparent={true}
          animationType="fade"
          onRequestClose={() => setShowRoleModal(false)}
        >
          <View style={{
            flex: 1,
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            justifyContent: 'center',
            alignItems: 'center',
            padding: 24,
          }}>
            <View style={{
              backgroundColor: '#ffffff',
              borderRadius: 16,
              padding: 24,
              width: '90%',
              maxWidth: 400,
            }}>
              <Text style={{ fontSize: 20, fontWeight: '700', color: '#1e293b', marginBottom: 16 }}>
                {t('admin.userManagement.changeRole')}
              </Text>
              {['user', 'doctor', 'admin'].map((role) => (
                <Pressable
                  key={role}
                  onPress={() => setNewRole(role)}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    paddingVertical: 12,
                    paddingHorizontal: 16,
                    borderRadius: 10,
                    backgroundColor: newRole === role ? '#dbeafe' : '#f8fafc',
                    marginBottom: 8,
                    borderWidth: 1,
                    borderColor: newRole === role ? '#3b82f6' : '#e2e8f0',
                  }}
                >
                  <View style={{
                    width: 20,
                    height: 20,
                    borderRadius: 10,
                    borderWidth: 2,
                    borderColor: newRole === role ? '#3b82f6' : '#cbd5e1',
                    backgroundColor: newRole === role ? '#3b82f6' : 'transparent',
                    marginRight: 12,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                    {newRole === role && (
                      <View style={{
                        width: 8,
                        height: 8,
                        borderRadius: 4,
                        backgroundColor: '#ffffff',
                      }} />
                    )}
                  </View>
                  <Text style={{
                    fontSize: 16,
                    fontWeight: '600',
                    color: newRole === role ? '#1e40af' : '#1e293b',
                    textTransform: 'capitalize',
                  }}>
                    {role}
                  </Text>
                </Pressable>
              ))}
              <View style={{ flexDirection: 'row', gap: 12, marginTop: 16 }}>
                <Pressable
                  onPress={() => setShowRoleModal(false)}
                  style={{
                    flex: 1,
                    paddingVertical: 12,
                    borderRadius: 10,
                    backgroundColor: '#f1f5f9',
                    alignItems: 'center',
                  }}
                >
                  <Text style={{ color: '#64748b', fontWeight: '600' }}>{t('admin.userManagement.cancel')}</Text>
                </Pressable>
                <Pressable
                  onPress={handleUpdateRole}
                  style={{
                    flex: 1,
                    paddingVertical: 12,
                    borderRadius: 10,
                    backgroundColor: '#6366f1',
                    alignItems: 'center',
                  }}
                >
                  <Text style={{ color: '#ffffff', fontWeight: '600' }}>{t('admin.userManagement.update')}</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </Modal>
      </View>
    );
  }

  // Mobile Layout - Keep Original
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#ffffff' }}>
      {/* Background */}
      <View style={{ position: 'absolute', inset: 0 }}>
        <LinearGradient
          colors={['#f0f9ff', '#e0e7ff']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{ flex: 1 }}
        />
      </View>

      {/* Header */}
      <View style={{
        paddingHorizontal: 24,
        paddingTop: Math.max(insets.top, 12),
        paddingBottom: 20,
        flexDirection: isRTL ? 'row-reverse' : 'row',
        alignItems: 'center',
        backgroundColor: '#ffffff',
        borderBottomWidth: 1,
        borderBottomColor: '#e2e8f0',
      }}>
        <Pressable
          onPress={() => router.back()}
          style={{
            width: 40,
            height: 40,
            borderRadius: 10,
            backgroundColor: '#f1f5f9',
            alignItems: 'center',
            justifyContent: 'center',
            marginRight: isRTL ? 0 : 12,
            marginLeft: isRTL ? 12 : 0,
          }}
        >
          <MaterialIcons name={isRTL ? "arrow-forward" : "arrow-back"} size={24} color="#1e293b" />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 24, fontWeight: '800', color: '#1e293b', textAlign: isRTL ? 'right' : 'left' }}>
            {t('admin.userManagement.title')}
          </Text>
          <Text style={{ fontSize: 13, color: '#64748b', textAlign: isRTL ? 'right' : 'left' }}>
            {pagination?.total || 0} {t('admin.userManagement.totalUsers')}
          </Text>
        </View>
        <Pressable
          onPress={() => router.push('/(tabs)/home')}
          style={{
            width: 40,
            height: 40,
            borderRadius: 10,
            backgroundColor: '#f1f5f9',
            alignItems: 'center',
            justifyContent: 'center',
            marginLeft: isRTL ? 0 : 8,
            marginRight: isRTL ? 8 : 0,
          }}
        >
          <MaterialIcons name="home" size={24} color="#6366f1" />
        </Pressable>
      </View>

      {/* Filters */}
      <View style={{
        padding: 16,
        backgroundColor: '#ffffff',
        borderBottomWidth: 1,
        borderBottomColor: '#e2e8f0',
      }}>
        <View style={{
          flexDirection: isRTL ? 'row-reverse' : 'row',
          marginBottom: 12,
          gap: 8,
        }}>
          <View style={{ flex: 1 }}>
            <TextInput
              placeholder={t('admin.userManagement.searchUsers')}
              value={filters.search}
              onChangeText={handleSearch}
              style={{
                backgroundColor: '#f8fafc',
                borderRadius: 10,
                paddingHorizontal: 16,
                paddingVertical: 12,
                fontSize: 14,
                borderWidth: 1,
                borderColor: '#e2e8f0',
                textAlign: isRTL ? 'right' : 'left',
              }}
            />
          </View>
        </View>

        <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', gap: 8 }}>
          <Pressable
            onPress={() => {
              const options = ['', 'user', 'doctor', 'admin'];
              const currentIndex = options.indexOf(filters.role);
              const nextIndex = (currentIndex + 1) % options.length;
              handleFilterChange('role', options[nextIndex]);
            }}
            style={{
              flex: 1,
              backgroundColor: filters.role ? '#dbeafe' : '#f8fafc',
              borderRadius: 10,
              paddingVertical: 10,
              paddingHorizontal: 12,
              alignItems: 'center',
              borderWidth: 1,
              borderColor: filters.role ? '#3b82f6' : '#e2e8f0',
            }}
          >
            <Text style={{
              fontSize: 12,
              fontWeight: '600',
              color: filters.role ? '#1e40af' : '#64748b',
            }}>
              {filters.role ? t('admin.userManagement.role', { role: filters.role }) : t('admin.userManagement.allRoles')}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => {
              const options = ['', 'active', 'suspended'];
              const currentIndex = options.indexOf(filters.status);
              const nextIndex = (currentIndex + 1) % options.length;
              handleFilterChange('status', options[nextIndex]);
            }}
            style={{
              flex: 1,
              backgroundColor: filters.status ? '#fef3c7' : '#f8fafc',
              borderRadius: 10,
              paddingVertical: 10,
              paddingHorizontal: 12,
              alignItems: 'center',
              borderWidth: 1,
              borderColor: filters.status ? '#f59e0b' : '#e2e8f0',
            }}
          >
            <Text style={{
              fontSize: 12,
              fontWeight: '600',
              color: filters.status ? '#92400e' : '#64748b',
            }}>
              {filters.status ? t('admin.userManagement.status', { status: filters.status }) : t('admin.userManagement.allStatus')}
            </Text>
          </Pressable>
        </View>
      </View>

      {/* User List */}
      {loading && !refreshing ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color="#6366f1" />
        </View>
      ) : (
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 16 }}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
        >
          {users.map((user) => (
            <Pressable
              key={user.id}
              onPress={() => handleViewUser(user.id)}
              style={{
                backgroundColor: '#ffffff',
                borderRadius: 12,
                padding: 16,
                marginBottom: 12,
                borderWidth: 1,
                borderColor: '#e2e8f0',
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 1 },
                shadowOpacity: 0.05,
                shadowRadius: 2,
                elevation: 2,
              }}
            >
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 16, fontWeight: '700', color: '#1e293b', marginBottom: 4 }}>
                    {user.name}
                  </Text>
                  <Text style={{ fontSize: 13, color: '#64748b', marginBottom: 8 }}>
                    {user.email}
                  </Text>
                  <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                    <View style={{
                      backgroundColor: getRoleColor(user.role) + '20',
                      paddingHorizontal: 8,
                      paddingVertical: 4,
                      borderRadius: 6,
                    }}>
                      <Text style={{
                        fontSize: 11,
                        fontWeight: '600',
                        color: getRoleColor(user.role),
                        textTransform: 'capitalize',
                      }}>
                        {user.role}
                      </Text>
                    </View>
                    <View style={{
                      backgroundColor: getStatusColor(user.status) + '20',
                      paddingHorizontal: 8,
                      paddingVertical: 4,
                      borderRadius: 6,
                    }}>
                      <Text style={{
                        fontSize: 11,
                        fontWeight: '600',
                        color: getStatusColor(user.status),
                        textTransform: 'capitalize',
                      }}>
                        {user.status}
                      </Text>
                    </View>
                  </View>
                </View>
                <MaterialIcons name="chevron-right" size={24} color="#94a3b8" />
              </View>

              <View style={{
                flexDirection: 'row',
                marginTop: 12,
                paddingTop: 12,
                borderTopWidth: 1,
                borderTopColor: '#f1f5f9',
                gap: 8,
              }}>
                <Text style={{ fontSize: 12, color: '#64748b' }}>
                  {t('admin.userManagement.reports')}: {user.total_reports || 0}
                </Text>
                <Text style={{ fontSize: 12, color: '#64748b' }}>
                  • {t('admin.userManagement.meds')}: {user.total_medications || 0}
                </Text>
                {user.last_login && (
                  <Text style={{ fontSize: 12, color: '#64748b' }}>
                    • {t('admin.userManagement.last')}: {new Date(user.last_login).toLocaleDateString()}
                  </Text>
                )}
              </View>
            </Pressable>
          ))}

          {users.length === 0 && !loading && (
            <View style={{ alignItems: 'center', paddingVertical: 40 }}>
              <MaterialIcons name="people-outline" size={48} color="#cbd5e1" />
              <Text style={{ fontSize: 16, color: '#64748b', marginTop: 12 }}>
                {t('admin.userManagement.noUsersFound')}
              </Text>
            </View>
          )}

          {/* Pagination */}
          {pagination && pagination.last_page > 1 && (
            <View style={{
              flexDirection: 'row',
              justifyContent: 'center',
              alignItems: 'center',
              marginTop: 20,
              gap: 12,
            }}>
              <Pressable
                onPress={() => {
                  if (pagination.current_page > 1) {
                    handleFilterChange('page', pagination.current_page - 1);
                  }
                }}
                disabled={pagination.current_page === 1}
                style={{
                  paddingHorizontal: 16,
                  paddingVertical: 8,
                  borderRadius: 8,
                  backgroundColor: pagination.current_page === 1 ? '#f1f5f9' : '#6366f1',
                }}
              >
              <Text style={{
                color: pagination.current_page === 1 ? '#94a3b8' : '#ffffff',
                fontWeight: '600',
              }}>
                {t('admin.userManagement.previous')}
              </Text>
              </Pressable>

              <Text style={{ color: '#64748b', fontWeight: '600' }}>
                {t('admin.userManagement.page', { current: pagination.current_page, total: pagination.last_page })}
              </Text>

              <Pressable
                onPress={() => {
                  if (pagination.current_page < pagination.last_page) {
                    handleFilterChange('page', pagination.current_page + 1);
                  }
                }}
                disabled={pagination.current_page === pagination.last_page}
                style={{
                  paddingHorizontal: 16,
                  paddingVertical: 8,
                  borderRadius: 8,
                  backgroundColor: pagination.current_page === pagination.last_page ? '#f1f5f9' : '#6366f1',
                }}
              >
                <Text style={{
                  color: pagination.current_page === pagination.last_page ? '#94a3b8' : '#ffffff',
                  fontWeight: '600',
                }}>
                  {t('admin.userManagement.next')}
                </Text>
              </Pressable>
            </View>
          )}
        </ScrollView>
      )}

      {/* User Details Modal */}
      <Modal
        visible={showUserDetails}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowUserDetails(false)}
      >
        <View style={{
          flex: 1,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          justifyContent: 'flex-end',
        }}>
          <View style={{
            backgroundColor: '#ffffff',
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            maxHeight: '90%',
            paddingTop: 20,
          }}>
            <ScrollView style={{ padding: 24 }}>
              {selectedUser && (
                <>
                  <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
                    <Text style={{ fontSize: 24, fontWeight: '800', color: '#1e293b', textAlign: isRTL ? 'right' : 'left' }}>
                      {t('admin.userManagement.userDetails')}
                    </Text>
                    <Pressable onPress={() => setShowUserDetails(false)}>
                      <MaterialIcons name="close" size={28} color="#64748b" />
                    </Pressable>
                  </View>

                  {/* Basic Info */}
                  <View style={{ marginBottom: 24 }}>
                    <Text style={{ fontSize: 18, fontWeight: '700', color: '#1e293b', marginBottom: 12, textAlign: isRTL ? 'right' : 'left' }}>
                      {t('admin.userManagement.basicInformation')}
                    </Text>
                    <View style={{
                      backgroundColor: '#f8fafc',
                      borderRadius: 12,
                      padding: 16,
                      gap: 12,
                    }}>
                      <View>
                        <Text style={{ fontSize: 12, color: '#64748b', marginBottom: 4, textAlign: isRTL ? 'right' : 'left' }}>{t('admin.userManagement.name')}</Text>
                        <Text style={{ fontSize: 16, fontWeight: '600', color: '#1e293b', textAlign: isRTL ? 'right' : 'left' }}>
                          {selectedUser.basic_info.name}
                        </Text>
                      </View>
                      <View>
                        <Text style={{ fontSize: 12, color: '#64748b', marginBottom: 4, textAlign: isRTL ? 'right' : 'left' }}>{t('admin.userManagement.email')}</Text>
                        <Text style={{ fontSize: 16, fontWeight: '600', color: '#1e293b', textAlign: isRTL ? 'right' : 'left' }}>
                          {selectedUser.basic_info.email}
                        </Text>
                      </View>
                      <View>
                        <Text style={{ fontSize: 12, color: '#64748b', marginBottom: 4, textAlign: isRTL ? 'right' : 'left' }}>{t('admin.userManagement.phone')}</Text>
                        <Text style={{ fontSize: 16, fontWeight: '600', color: '#1e293b', textAlign: isRTL ? 'right' : 'left' }}>
                          {selectedUser.basic_info.phone || 'N/A'}
                        </Text>
                      </View>
                      <View style={{ flexDirection: 'row', gap: 12 }}>
                        <View style={{ flex: 1 }}>
                          <Text style={{ fontSize: 12, color: '#64748b', marginBottom: 4 }}>Role</Text>
                          <View style={{
                            backgroundColor: getRoleColor(selectedUser.basic_info.role) + '20',
                            paddingHorizontal: 8,
                            paddingVertical: 6,
                            borderRadius: 6,
                            alignSelf: 'flex-start',
                          }}>
                            <Text style={{
                              fontSize: 13,
                              fontWeight: '600',
                              color: getRoleColor(selectedUser.basic_info.role),
                              textTransform: 'capitalize',
                            }}>
                              {selectedUser.basic_info.role}
                            </Text>
                          </View>
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={{ fontSize: 12, color: '#64748b', marginBottom: 4 }}>Status</Text>
                          <View style={{
                            backgroundColor: getStatusColor(selectedUser.basic_info.status) + '20',
                            paddingHorizontal: 8,
                            paddingVertical: 6,
                            borderRadius: 6,
                            alignSelf: 'flex-start',
                          }}>
                            <Text style={{
                              fontSize: 13,
                              fontWeight: '600',
                              color: getStatusColor(selectedUser.basic_info.status),
                              textTransform: 'capitalize',
                            }}>
                              {selectedUser.basic_info.status}
                            </Text>
                          </View>
                        </View>
                      </View>
                    </View>
                  </View>

                  {/* Statistics */}
                  <View style={{ marginBottom: 24 }}>
                    <Text style={{ fontSize: 18, fontWeight: '700', color: '#1e293b', marginBottom: 12, textAlign: isRTL ? 'right' : 'left' }}>
                      {t('admin.userManagement.statistics')}
                    </Text>
                    <View style={{
                      backgroundColor: '#f8fafc',
                      borderRadius: 12,
                      padding: 16,
                      flexDirection: 'row',
                      flexWrap: 'wrap',
                      gap: 12,
                    }}>
                      <View style={{ flex: 1, minWidth: '45%' }}>
                        <Text style={{ fontSize: 12, color: '#64748b' }}>Medications</Text>
                        <Text style={{ fontSize: 24, fontWeight: '800', color: '#1e293b' }}>
                          {selectedUser.statistics.total_medications || 0}
                        </Text>
                      </View>
                      <View style={{ flex: 1, minWidth: '45%' }}>
                        <Text style={{ fontSize: 12, color: '#64748b' }}>Lab Reports</Text>
                        <Text style={{ fontSize: 24, fontWeight: '800', color: '#1e293b' }}>
                          {selectedUser.statistics.total_lab_reports || 0}
                        </Text>
                      </View>
                      <View style={{ flex: 1, minWidth: '45%' }}>
                        <Text style={{ fontSize: 12, color: '#64748b' }}>Doctor Visits</Text>
                        <Text style={{ fontSize: 24, fontWeight: '800', color: '#1e293b' }}>
                          {selectedUser.statistics.total_doctor_visits || 0}
                        </Text>
                      </View>
                      <View style={{ flex: 1, minWidth: '45%' }}>
                        <Text style={{ fontSize: 12, color: '#64748b' }}>Conversations</Text>
                        <Text style={{ fontSize: 24, fontWeight: '800', color: '#1e293b' }}>
                          {selectedUser.statistics.total_conversations || 0}
                        </Text>
                      </View>
                    </View>
                  </View>

                  {/* Actions */}
                  <View style={{ gap: 12, marginBottom: 24 }}>
                    {selectedUser.basic_info.status === 'suspended' ? (
                      <Button
                        title={t('admin.userManagement.activateUser')}
                        variant="gradient"
                        gradientColors={['#10b981', '#059669']}
                        onPress={() => {
                          setShowUserDetails(false);
                          handleActivate(selectedUser.basic_info.id);
                        }}
                      />
                    ) : (
                      <Button
                        title={t('admin.userManagement.suspendUser')}
                        variant="outline"
                        textClassName="text-red-600"
                        onPress={() => {
                          setShowSuspendModal(true);
                        }}
                      />
                    )}

                    <Button
                      title={t('admin.userManagement.changeRole')}
                      variant="outline"
                      onPress={() => {
                        setNewRole(selectedUser.basic_info.role);
                        setShowRoleModal(true);
                      }}
                    />

                    <Button
                      title={t('admin.userManagement.deleteUser')}
                      variant="outline"
                      textClassName="text-red-600"
                      onPress={() => {
                        setShowUserDetails(false);
                        handleDelete(selectedUser.basic_info.id, selectedUser.basic_info.name);
                      }}
                    />
                  </View>
                </>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Suspend Modal */}
      <Modal
        visible={showSuspendModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowSuspendModal(false)}
      >
        <View style={{
          flex: 1,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          justifyContent: 'center',
          padding: 24,
        }}>
          <View style={{
            backgroundColor: '#ffffff',
            borderRadius: 16,
            padding: 24,
          }}>
            <Text style={{ fontSize: 20, fontWeight: '700', color: '#1e293b', marginBottom: 8, textAlign: isRTL ? 'right' : 'left' }}>
              {t('admin.userManagement.suspendUser')}
            </Text>
            <Text style={{ fontSize: 14, color: '#64748b', marginBottom: 16, textAlign: isRTL ? 'right' : 'left' }}>
              {t('admin.userManagement.suspendUserDesc')}
            </Text>
            <TextInput
              placeholder={t('admin.userManagement.enterReason')}
              value={suspendReason}
              onChangeText={setSuspendReason}
              style={{
                ...{
                  backgroundColor: '#f8fafc',
                  borderRadius: 10,
                  padding: 12,
                  fontSize: 14,
                  borderWidth: 1,
                  borderColor: '#e2e8f0',
                  marginBottom: 16,
                  minHeight: 100,
                  textAlignVertical: 'top',
                },
                textAlign: isRTL ? 'right' : 'left',
              }}
              multiline
              numberOfLines={4}
            />
            <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', gap: 12 }}>
              <Pressable
                onPress={() => {
                  setShowSuspendModal(false);
                  setSuspendReason('');
                }}
                style={{
                  flex: 1,
                  paddingVertical: 12,
                  borderRadius: 10,
                  backgroundColor: '#f1f5f9',
                  alignItems: 'center',
                }}
              >
                <Text style={{ color: '#64748b', fontWeight: '600' }}>{t('admin.userManagement.cancel')}</Text>
              </Pressable>
              <Pressable
                onPress={handleSuspend}
                style={{
                  flex: 1,
                  paddingVertical: 12,
                  borderRadius: 10,
                  backgroundColor: '#ef4444',
                  alignItems: 'center',
                }}
              >
                <Text style={{ color: '#ffffff', fontWeight: '600' }}>{t('admin.userManagement.suspend')}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Role Change Modal */}
      <Modal
        visible={showRoleModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowRoleModal(false)}
      >
        <View style={{
          flex: 1,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          justifyContent: 'center',
          padding: 24,
        }}>
          <View style={{
            backgroundColor: '#ffffff',
            borderRadius: 16,
            padding: 24,
          }}>
            <Text style={{ fontSize: 20, fontWeight: '700', color: '#1e293b', marginBottom: 16, textAlign: isRTL ? 'right' : 'left' }}>
              {t('admin.userManagement.changeRole')}
            </Text>
            {['user', 'doctor', 'admin'].map((role) => (
              <Pressable
                key={role}
                onPress={() => setNewRole(role)}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingVertical: 12,
                  paddingHorizontal: 16,
                  borderRadius: 10,
                  backgroundColor: newRole === role ? '#dbeafe' : '#f8fafc',
                  marginBottom: 8,
                  borderWidth: 1,
                  borderColor: newRole === role ? '#3b82f6' : '#e2e8f0',
                }}
              >
                <View style={{
                  width: 20,
                  height: 20,
                  borderRadius: 10,
                  borderWidth: 2,
                  borderColor: newRole === role ? '#3b82f6' : '#cbd5e1',
                  backgroundColor: newRole === role ? '#3b82f6' : 'transparent',
                  marginRight: 12,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                  {newRole === role && (
                    <View style={{
                      width: 8,
                      height: 8,
                      borderRadius: 4,
                      backgroundColor: '#ffffff',
                    }} />
                  )}
                </View>
                <Text style={{
                  fontSize: 16,
                  fontWeight: '600',
                  color: newRole === role ? '#1e40af' : '#1e293b',
                  textTransform: 'capitalize',
                }}>
                  {role}
                </Text>
              </Pressable>
            ))}
            <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', gap: 12, marginTop: 16 }}>
              <Pressable
                onPress={() => setShowRoleModal(false)}
                style={{
                  flex: 1,
                  paddingVertical: 12,
                  borderRadius: 10,
                  backgroundColor: '#f1f5f9',
                  alignItems: 'center',
                }}
              >
                <Text style={{ color: '#64748b', fontWeight: '600' }}>{t('admin.userManagement.cancel')}</Text>
              </Pressable>
              <Pressable
                onPress={handleUpdateRole}
                style={{
                  flex: 1,
                  paddingVertical: 12,
                  borderRadius: 10,
                  backgroundColor: '#6366f1',
                  alignItems: 'center',
                }}
              >
                <Text style={{ color: '#ffffff', fontWeight: '600' }}>{t('admin.userManagement.update')}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
