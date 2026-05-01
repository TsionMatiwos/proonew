import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { StudentHeader } from '../components/StudentHeader';
import api from '../services/api';

export const StudentDashboard = ({ navigation }) => {
  const { user } = useAuth();
  const { t, L } = useLanguage();
  const { colors } = useTheme();
  const [notifications, setNotifications] = useState([]);
  const [mealStatus, setMealStatus] = useState({
    breakfast: false,
    lunch: false,
    dinner: false,
  });
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      // Load notifications
      const notifRes = await api.get('/student/notifications');
      if (notifRes.data) {
        setNotifications(notifRes.data.slice(0, 5));
      }

      // Load meal status
      const today = new Date().toISOString().split('T')[0];
      const mealRes = await api.get(`/student/meal-status?date=${today}`);
      if (mealRes.data) {
        setMealStatus({
          breakfast: mealRes.data.breakfast || false,
          lunch: mealRes.data.lunch || false,
          dinner: mealRes.data.dinner || false,
        });
      }
    } catch (error) {
      // Fallback data
      setNotifications([
        {
          message: L("Your cafe access is active for this semester.", "በዚህ ሴሜስተር ወደ ካፌ መግባትዎ ንቁ ነው።"),
          type: "info",
          date: new Date()
        },
        {
          message: L("Peak lunch time is 12:00–12:45. Come slightly earlier to reduce queue time.", "የምሳ ብዙ ተማሪዎች የሚመጡበት ሰዓት 12:00–12:45 ነው፤ ተራን ለመቀነስ በቀድሞ መመጣት ይመከራል።"),
          type: "info",
          date: new Date()
        },
      ]);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadDashboardData();
    setRefreshing(false);
  };

  const getTodayStatus = () => {
    const meals = [];
    if (mealStatus.breakfast) meals.push(L("Breakfast", "ቁርስ"));
    if (mealStatus.lunch) meals.push(L("Lunch", "ምሳ"));
    if (mealStatus.dinner) meals.push(L("Dinner", "እራት"));
    return meals.length > 0
      ? `${meals.join(", ")} ${L("received", "ተቀብለዋል")}`
      : L("None received", "ምንም አልተቀበለም");
  };

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: '#F1F5F9',
    },
    scrollView: {
      flex: 1,
    },
    content: {
      padding: 16,
    },
    profileCard: {
      backgroundColor: 'rgba(255, 255, 255, 0.7)',
      borderRadius: 16,
      padding: 20,
      marginBottom: 16,
      borderWidth: 1,
      borderColor: 'rgba(148, 163, 184, 0.2)',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.05,
      shadowRadius: 8,
      elevation: 3,
      flexDirection: 'row',
      alignItems: 'center',
    },
    profileIcon: {
      width: 60,
      height: 60,
      borderRadius: 30,
      backgroundColor: '#3B82F6',
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: 16,
    },
    profileIconText: {
      fontSize: 24,
      fontWeight: 'bold',
      color: '#FFFFFF',
    },
    profileInfo: {
      flex: 1,
    },
    profileName: {
      fontSize: 18,
      fontWeight: 'bold',
      color: '#0F172A',
      marginBottom: 4,
    },
    profileEmail: {
      fontSize: 12,
      color: '#64748B',
      marginBottom: 4,
    },
    profileRole: {
      fontSize: 11,
      color: '#3B82F6',
      fontWeight: '600',
      backgroundColor: 'rgba(59, 130, 246, 0.1)',
      paddingHorizontal: 8,
      paddingVertical: 2,
      borderRadius: 4,
      alignSelf: 'flex-start',
    },
    statsContainer: {
      marginBottom: 16,
    },
    statCard: {
      backgroundColor: 'rgba(255, 255, 255, 0.7)',
      borderRadius: 16,
      padding: 16,
      marginBottom: 16,
      borderWidth: 1,
      borderColor: 'rgba(148, 163, 184, 0.2)',
      borderLeftWidth: 4,
      borderLeftColor: '#3B82F6',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.05,
      shadowRadius: 8,
      elevation: 3,
    },
    statLabel: {
      fontSize: 12,
      fontWeight: '600',
      color: '#64748B',
      textTransform: 'uppercase',
      letterSpacing: 0.5,
      marginBottom: 8,
    },
    statValueContainer: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-end',
    },
    statValue: {
      fontSize: 24,
      fontWeight: 'bold',
      color: '#0F172A',
      flex: 1,
    },
    statTrend: {
      fontSize: 10,
      fontWeight: '600',
      backgroundColor: 'rgba(16, 185, 129, 0.1)',
      color: '#059669',
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 9999,
    },
    menuCard: {
      backgroundColor: 'rgba(255, 255, 255, 0.7)',
      borderRadius: 16,
      padding: 16,
      marginBottom: 16,
      borderWidth: 1,
      borderColor: 'rgba(148, 163, 184, 0.2)',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.05,
      shadowRadius: 8,
      elevation: 3,
    },
    menuTitle: {
      fontSize: 14,
      fontWeight: '600',
      color: '#0F172A',
      marginBottom: 8,
    },
    menuItem: {
      fontSize: 12,
      color: '#334155',
      marginBottom: 4,
    },
    menuNote: {
      fontSize: 11,
      marginTop: 8,
      color: '#64748B',
    },
    menuNoteHighlight: {
      fontWeight: '600',
      color: '#334155',
    },
    notificationsCard: {
      backgroundColor: 'rgba(255, 255, 255, 0.7)',
      borderRadius: 16,
      padding: 16,
      marginBottom: 16,
      borderWidth: 1,
      borderColor: 'rgba(148, 163, 184, 0.2)',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.05,
      shadowRadius: 8,
      elevation: 3,
    },
    notificationsHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 8,
    },
    notificationsTitle: {
      fontSize: 14,
      fontWeight: '600',
      color: '#0F172A',
    },
    viewMealStatusButton: {
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 6,
      backgroundColor: 'rgba(59, 130, 246, 0.1)',
    },
    viewMealStatusButtonText: {
      fontSize: 10,
      fontWeight: '600',
      color: '#1D4ED8',
    },
    notificationItem: {
      flexDirection: 'row',
      marginBottom: 8,
    },
    notificationBullet: {
      color: '#64748B',
      marginRight: 8,
      fontSize: 12,
    },
    notificationText: {
      flex: 1,
      fontSize: 12,
      color: '#334155',
      lineHeight: 18,
    },
    warningText: {
      color: '#CA8A04',
    },
    mealStatusCard: {
      backgroundColor: 'rgba(255, 255, 255, 0.7)',
      borderRadius: 16,
      padding: 16,
      borderWidth: 1,
      borderColor: 'rgba(148, 163, 184, 0.2)',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.05,
      shadowRadius: 8,
      elevation: 3,
    },
    mealStatusTitle: {
      fontSize: 14,
      fontWeight: '600',
      color: '#0F172A',
      marginBottom: 8,
    },
    mealStatusRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 8,
    },
    mealStatusLabel: {
      fontSize: 12,
      color: '#334155',
    },
    mealStatusBadge: {
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 9999,
      fontSize: 10,
      fontWeight: '600',
    },
    receivedBadge: {
      backgroundColor: 'rgba(16, 185, 129, 0.1)',
      color: '#059669',
    },
    notReceivedBadge: {
      backgroundColor: 'rgba(148, 163, 184, 0.1)',
      color: '#64748B',
    },
    viewDetailsButton: {
      backgroundColor: '#3B82F6',
      borderRadius: 8,
      paddingVertical: 10,
      alignItems: 'center',
      marginTop: 12,
    },
    viewDetailsButtonText: {
      color: '#FFFFFF',
      fontSize: 12,
      fontWeight: '600',
    },
  });

  return (
    <View style={styles.container}>
      <StudentHeader
        title={L("Student Dashboard", "የተማሪ እይታ")}
        navigation={navigation}
      />
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Profile Card */}
        <View style={styles.profileCard}>
          <View style={styles.profileIcon}>
            <Ionicons name="person" size={28} color="#FFFFFF" />
          </View>
          <View style={styles.profileInfo}>
            <Text style={styles.profileName}>
              {user?.name || L('Student', 'ተማሪ')}
            </Text>
            <Text style={styles.profileEmail}>
              {user?.email || 'student@bdu.edu'}
            </Text>
            <Text style={styles.profileRole}>
              {L('Student', 'ተማሪ')}
            </Text>
          </View>
        </View>

        <View style={styles.statsContainer}>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>{t('dashboard.todayStatus')}</Text>
            <View style={styles.statValueContainer}>
              <Text style={styles.statValue}>{getTodayStatus()}</Text>
              <Text style={styles.statTrend}>{mealStatus.lunch ? L("Lunch received", "ምሳ ተቀብለዋል") : L("Lunch pending", "ምሳ ቀርቷል")}</Text>
            </View>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>{t('dashboard.mealsThisWeek')}</Text>
            <View style={styles.statValueContainer}>
              <Text style={styles.statValue}>12</Text>
              <Text style={styles.statTrend}>{L("Full attendance", "ሙሉ መገኘት")}</Text>
            </View>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>{t('dashboard.accountStatus')}</Text>
            <View style={styles.statValueContainer}>
              <Text style={styles.statValue}>{t('dashboard.active')}</Text>
              <Text style={styles.statTrend}>{L("Cafe access enabled", "ወደ ካፌ መግባት ተከፍቷል")}</Text>
            </View>
          </View>
        </View>

        <View style={styles.menuCard}>
          <Text style={styles.menuTitle}>{t('dashboard.dailyMenu')}</Text>
          <Text style={styles.menuItem}>
            {L("Breakfast: Chechebsa + Milk", "ቁርስ: ቸቸብሳ + ወተት")}
          </Text>
          <Text style={styles.menuItem}>
            {L("Lunch: Rice + Wot", "ምሳ: ሩዝ + ዎት")}
          </Text>
          <Text style={styles.menuItem}>
            {L("Dinner: Pasta + Sauce", "እራት: ፓስታ + ሶስ")}
          </Text>
          <Text style={styles.menuNote}>
            {L("When backend data is available, this card loads from", "ሙሉ እንቅስቃሴ ሲሠራ ይህ ካርድ ዳታን ከ")}{" "}
            <Text style={styles.menuNoteHighlight}>GET /api/student/menu-today</Text>
            {L(" endpoint.", " መጠቀም ይጀምራል።")}
          </Text>
        </View>

        <View style={styles.notificationsCard}>
          <View style={styles.notificationsHeader}>
            <Text style={styles.notificationsTitle}>
              {t('dashboard.notifications')}
            </Text>
            <TouchableOpacity
              style={styles.viewMealStatusButton}
              onPress={() => navigation.navigate('MealStatus')}
            >
              <Text style={styles.viewMealStatusButtonText}>
                {L("View Meal Status", "የምግብ ሁኔታ ማየት")}
              </Text>
            </TouchableOpacity>
          </View>
          {notifications.map((notif, idx) => (
            <View key={idx} style={styles.notificationItem}>
              <Text style={styles.notificationBullet}>•</Text>
              <Text style={[
                styles.notificationText,
                notif.type === 'warning' && styles.warningText
              ]}>{notif.message}</Text>
            </View>
          ))}
        </View>


        <View style={styles.mealStatusCard}>
          <Text style={styles.mealStatusTitle}>
            {t('dashboard.todaysMealStatus')}
          </Text>
          <View style={styles.mealStatusRow}>
            <Text style={styles.mealStatusLabel}>
              {t('dashboard.breakfast')}:
            </Text>
            <Text style={[
              styles.mealStatusBadge,
              mealStatus.breakfast ? styles.receivedBadge : styles.notReceivedBadge
            ]}>
              {mealStatus.breakfast ? t('dashboard.received') : t('dashboard.notReceived')}
            </Text>
          </View>
          <View style={styles.mealStatusRow}>
            <Text style={styles.mealStatusLabel}>
              {t('dashboard.lunch')}:
            </Text>
            <Text style={[
              styles.mealStatusBadge,
              mealStatus.lunch ? styles.receivedBadge : styles.notReceivedBadge
            ]}>
              {mealStatus.lunch ? t('dashboard.received') : t('dashboard.notReceived')}
            </Text>
          </View>
          <View style={styles.mealStatusRow}>
            <Text style={styles.mealStatusLabel}>
              {t('dashboard.dinner')}:
            </Text>
            <Text style={[
              styles.mealStatusBadge,
              mealStatus.dinner ? styles.receivedBadge : styles.notReceivedBadge
            ]}>
              {mealStatus.dinner ? t('dashboard.received') : t('dashboard.notReceived')}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.viewDetailsButton}
            onPress={() => navigation.navigate('MealStatus')}
          >
            <Text style={styles.viewDetailsButtonText}>
              {t('dashboard.viewFullDetails')}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
};
