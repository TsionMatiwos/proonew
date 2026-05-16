import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { Feather as Icon } from '@expo/vector-icons';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { StudentHeader } from '../components/StudentHeader';
import api from '../services/api';

export const NotificationsScreen = ({ navigation }) => {
  const { lang, L } = useLanguage();
  const { colors, isDark } = useTheme();

  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [readNotifications, setReadNotifications] = useState([]);

  useEffect(() => {
    fetchNotifications();
  }, []);

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const res = await api.get('/student/notifications');
      setNotifications(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const markAsRead = (id) => {
    if (!readNotifications.includes(id)) {
      setReadNotifications([...readNotifications, id]);
    }
  };

  const markAllAsRead = () => {
    const allIds = notifications.map((n, i) => n.id || i);
    setReadNotifications(allIds);
  };

  const getTypeIcon = (type) => {
    switch (type) {
      case 'success': return <Icon name="check-circle" size={20} color="#10B981" />;
      case 'warning': return <Icon name="alert-circle" size={20} color="#F59E0B" />;
      case 'error': return <Icon name="x-circle" size={20} color="#EF4444" />;
      default: return <Icon name="info" size={20} color="#3B82F6" />;
    }
  };

  const getTypeColor = (type) => {
    switch (type) {
      case 'success': return isDark ? 'rgba(16, 185, 129, 0.1)' : '#ECFDF5';
      case 'warning': return isDark ? 'rgba(245, 158, 11, 0.1)' : '#FFFBEB';
      case 'error': return isDark ? 'rgba(239, 68, 68, 0.1)' : '#FEF2F2';
      default: return isDark ? 'rgba(59, 130, 246, 0.1)' : '#EFF6FF';
    }
  };

  const unreadCount = notifications.filter((n, i) => !readNotifications.includes(n.id || i)).length;

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    content: {
      padding: 16,
    },
    headerCard: {
      backgroundColor: colors.card,
      borderRadius: 16,
      padding: 20,
      marginBottom: 20,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      borderWidth: 1,
      borderColor: colors.border,
    },
    headerInfo: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    bellIcon: {
      width: 44,
      height: 44,
      borderRadius: 12,
      backgroundColor: 'rgba(59, 130, 246, 0.1)',
      justifyContent: 'center',
      alignItems: 'center',
    },
    badge: {
      position: 'absolute',
      top: -4,
      right: -4,
      backgroundColor: '#EF4444',
      width: 18,
      height: 18,
      borderRadius: 9,
      justifyContent: 'center',
      alignItems: 'center',
      borderWidth: 2,
      borderColor: colors.card,
    },
    badgeText: {
      color: '#fff',
      fontSize: 9,
      fontWeight: 'bold',
    },
    title: {
      fontSize: 16,
      fontWeight: 'bold',
      color: colors.text,
    },
    subtitle: {
      fontSize: 11,
      color: colors.textSecondary,
    },
    markReadBtn: {
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 8,
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.05)' : '#F1F5F9',
    },
    markReadText: {
      fontSize: 10,
      fontWeight: 'bold',
      color: colors.text,
    },
    notifItem: {
      borderRadius: 12,
      padding: 16,
      marginBottom: 12,
      borderWidth: 1,
      borderColor: colors.border,
      flexDirection: 'row',
      gap: 12,
    },
    notifContent: {
      flex: 1,
    },
    notifType: {
      fontSize: 9,
      fontWeight: 'bold',
      marginBottom: 4,
      textTransform: 'uppercase',
      letterSpacing: 0.5,
    },
    notifMessage: {
      fontSize: 13,
      color: colors.text,
      lineHeight: 18,
      marginBottom: 8,
    },
    notifFooter: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    footerText: {
      fontSize: 9,
      color: colors.textSecondary,
    },
    unreadDot: {
      width: 6,
      height: 6,
      borderRadius: 3,
      backgroundColor: '#3B82F6',
      marginTop: 6,
    },
  });

  return (
    <View style={styles.container}>
      <StudentHeader title={L('Notifications', 'ማሳወቂያዎች')} navigation={navigation} />
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={fetchNotifications} />}
      >
        <View style={styles.headerCard}>
          <View style={styles.headerInfo}>
            <View style={styles.bellIcon}>
              <Icon name="bell" size={20} color="#3B82F6" />
              {unreadCount > 0 && (
                <View style={styles.badge}><Text style={styles.badgeText}>{unreadCount}</Text></View>
              )}
            </View>
            <View>
              <Text style={styles.title}>{L('My Notifications', 'የእኔ ማሳወቂያዎች')}</Text>
              <Text style={styles.subtitle}>{unreadCount > 0 ? L(`${unreadCount} unread`, `${unreadCount} ያልተነበቡ`) : L('All read', 'ሁሉም ተነበዋል')}</Text>
            </View>
          </View>
          {unreadCount > 0 && (
            <TouchableOpacity style={styles.markReadBtn} onPress={markAllAsRead}>
              <Text style={styles.markReadText}>{L('Mark All', 'ሁሉንም')}</Text>
            </TouchableOpacity>
          )}
        </View>

        {loading && !refreshing ? (
          <ActivityIndicator color="#3B82F6" size="large" style={{ marginTop: 40 }} />
        ) : notifications.length === 0 ? (
          <View style={{ alignItems: 'center', marginTop: 60, opacity: 0.5 }}>
            <Icon name="bell-off" size={48} color={colors.textSecondary} />
            <Text style={{ marginTop: 16, color: colors.textSecondary }}>{L('No notifications yet', 'ማሳወቂያዎች የሉም')}</Text>
          </View>
        ) : (
          notifications.map((notif, index) => {
            const id = notif.id || index;
            const isRead = readNotifications.includes(id);
            return (
              <TouchableOpacity
                key={id}
                onPress={() => markAsRead(id)}
                activeOpacity={0.7}
                style={[
                  styles.notifItem,
                  { backgroundColor: getTypeColor(notif.type) },
                  isRead && { opacity: 0.6 }
                ]}
              >
                {getTypeIcon(notif.type)}
                <View style={styles.notifContent}>
                  <Text style={[styles.notifType, { color: colors.textSecondary }]}>{notif.type || 'INFO'}</Text>
                  <Text style={styles.notifMessage}>{notif.message}</Text>
                  <View style={styles.notifFooter}>
                    <Text style={styles.footerText}>
                      <Icon name="clock" size={9} /> {notif.date ? new Date(notif.date).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : L('Recently', 'በቅርቡ')}
                    </Text>
                    <Text style={styles.footerText}>
                      <Icon name="user" size={9} /> {notif.source === 'staff' ? L('Staff', 'ሰራተኛ') : 'System'}
                    </Text>
                  </View>
                </View>
                {!isRead && <View style={styles.unreadDot} />}
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>
    </View>
  );
};
