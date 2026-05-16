import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { Feather as Icon, MaterialIcons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { StudentHeader } from '../components/StudentHeader';
import api from '../services/api';

export const StudentDashboard = ({ navigation }) => {
  const { user } = useAuth();
  const { t, L } = useLanguage();
  const { colors, isDark } = useTheme();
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
      const notifRes = await api.get('/student/notifications');
      if (notifRes.data) setNotifications(notifRes.data.slice(0, 5));
      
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
      setNotifications([]);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadDashboardData();
    setRefreshing(false);
  };

  const getTodayStatusText = () => {
    const meals = [];
    if (mealStatus.breakfast) meals.push(L("Breakfast", "ቁርስ"));
    if (mealStatus.lunch) meals.push(L("Lunch", "ምሳ"));
    if (mealStatus.dinner) meals.push(L("Dinner", "እራት"));
    return meals.length > 0 ? meals.join(", ") : L("None received", "ምንም አልተቀበለም");
  };

  const StatCard = ({ label, value, trend, trendColor }) => (
    <View style={styles.statCard}>
      <Text style={styles.statLabel}>{label}</Text>
      <View style={styles.statValueRow}>
        <Text style={styles.statValue}>{value}</Text>
        {trend && (
          <View style={[styles.trendBadge, { backgroundColor: trendColor || '#ECFDF5' }]}>
            <Text style={[styles.trendText, { color: trendColor === '#F1F5F9' ? '#64748B' : '#059669' }]}>{trend}</Text>
          </View>
        )}
      </View>
    </View>
  );

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    content: {
      padding: 16,
      paddingBottom: 40,
    },
    // Summary Stats - Match Frontend
    statCard: {
      backgroundColor: colors.card,
      borderRadius: 16,
      padding: 20,
      marginBottom: 12,
      borderWidth: 1,
      borderColor: colors.border,
    },
    statLabel: {
      fontSize: 10,
      fontWeight: 'bold',
      color: colors.textSecondary,
      textTransform: 'uppercase',
      letterSpacing: 1.2,
      marginBottom: 8,
    },
    statValueRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-end',
    },
    statValue: {
      fontSize: 24,
      fontWeight: 'bold',
      color: colors.text,
      flex: 1,
    },
    trendBadge: {
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 999,
    },
    trendText: {
      fontSize: 10,
      fontWeight: 'bold',
    },
    // Panels - Match Frontend Glass Effect
    panel: {
      backgroundColor: colors.card,
      borderRadius: 16,
      padding: 16,
      marginBottom: 16,
      borderWidth: 1,
      borderColor: colors.border,
    },
    sectionTitle: {
      fontSize: 14,
      fontWeight: 'bold',
      color: colors.text,
      marginBottom: 16,
    },
    // Biometric Grid - Match Frontend exactly
    biometricGrid: {
      flexDirection: 'row',
      gap: 12,
    },
    biometricButton: {
      flex: 1,
      paddingVertical: 16,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
    },
    faceBtn: {
      backgroundColor: isDark ? 'rgba(59, 130, 246, 0.2)' : '#EFF6FF',
    },
    fingerBtn: {
      backgroundColor: isDark ? 'rgba(16, 185, 129, 0.2)' : '#ECFDF5',
    },
    biometricIcon: {
      fontSize: 24,
      marginBottom: 6,
    },
    biometricButtonText: {
      fontSize: 12,
      fontWeight: 'bold',
    },
    biometricDesc: {
      fontSize: 10,
      color: colors.textSecondary,
      marginTop: 12,
    },
    // Status List
    statusItem: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 12,
    },
    statusInfo: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    statusDot: {
      marginRight: 8,
      fontSize: 14,
    },
    statusText: {
      fontSize: 12,
      color: colors.text,
    },
    regBtn: {
      backgroundColor: isDark ? 'rgba(16, 185, 129, 0.2)' : '#D1FAE5',
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 6,
    },
    regBtnText: {
      fontSize: 10,
      fontWeight: 'bold',
      color: '#059669',
    },
    // Meal Row
    mealRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 12,
    },
    mealLabel: {
      fontSize: 12,
      color: colors.text,
    },
    mealBadge: {
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 999,
    },
    receivedBadge: {
      backgroundColor: isDark ? 'rgba(16, 185, 129, 0.2)' : '#ECFDF5',
    },
    notReceivedBadge: {
      backgroundColor: isDark ? 'rgba(148, 163, 184, 0.1)' : '#F1F5F9',
    },
    receivedText: {
      fontSize: 10,
      fontWeight: 'bold',
      color: '#059669',
    },
    notReceivedText: {
      fontSize: 10,
      fontWeight: 'bold',
      color: '#64748B',
    },
    // Full Details Button - Match "btn-primary"
    primaryBtn: {
      backgroundColor: '#3B82F6',
      borderRadius: 8,
      paddingVertical: 12,
      alignItems: 'center',
      marginTop: 8,
    },
    primaryBtnText: {
      color: '#FFFFFF',
      fontSize: 12,
      fontWeight: 'bold',
    },
  });

  return (
    <View style={styles.container}>
      <StudentHeader title={L("Student Dashboard", "የተማሪ እይታ")} navigation={navigation} />
      <ScrollView contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        
        {/* 1. Stats - Match Frontend */}
        <StatCard label={L("Today Status", "ዛሬ ሁኔታ")} value={getTodayStatusText()} trend={mealStatus.lunch ? L("Lunch received", "ምሳ ተቀብለዋል") : L("Lunch pending", "ምሳ ቀርቷል")} trendColor={mealStatus.lunch ? '#ECFDF5' : '#F1F5F9'} />
        <StatCard label={L("Meals This Week", "በዚህ ሳምንት")} value="12" trend={L("Full attendance", "ሙሉ መገኘት")} trendColor="#ECFDF5" />
        <StatCard label={L("Account Status", "የመለያ ሁኔታ")} value={L("Active", "ንቁ")} trend={L("Cafe access enabled", "ካፌ ተከፍቷል")} trendColor="#ECFDF5" />

        {/* 2. Biometric Registration - Match Frontend exactly */}
        <View style={styles.panel}>
          <Text style={styles.sectionTitle}>{L("Biometric Registration", "የባዮሜትሪክ ምዝገባ")}</Text>
          <View style={styles.biometricGrid}>
            <TouchableOpacity style={[styles.biometricButton, styles.faceBtn]} onPress={() => navigation.navigate('FaceRegister')}>
              <Text style={styles.biometricIcon}>📷</Text>
              <Text style={[styles.biometricButtonText, { color: '#3B82F6' }]}>{L("Register Face", "ፊት ምዝገባ")}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.biometricButton, styles.fingerBtn]} onPress={() => navigation.navigate('FingerprintRegister')}>
              <MaterialIcons name="fingerprint" size={28} color="#059669" style={{marginBottom: 4}} />
              <Text style={[styles.biometricButtonText, { color: '#059669' }]}>{L("Register Fingerprint", "አሳቢ ምዝገባ")}</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.biometricDesc}>{L("Register your biometric data for quick and secure cafe access.", "ዳታዎን ይመዝግቡ።")}</Text>
        </View>

        {/* 3. Daily Menu */}
        <View style={styles.panel}>
          <Text style={styles.sectionTitle}>{L("Daily Menu", "ዕለታዊ ምናሌ")}</Text>
          <Text style={[styles.statusText, { marginBottom: 4 }]}>• {L("Breakfast: Chechebsa + Milk", "ቁርስ: ቸቸብሳ + ወተት")}</Text>
          <Text style={[styles.statusText, { marginBottom: 4 }]}>• {L("Lunch: Rice + Wot", "ምሳ: ሩዝ + ዎት")}</Text>
          <Text style={styles.statusText}>• {L("Dinner: Pasta + Sauce", "እራት: ፓስታ + ሶስ")}</Text>
        </View>

        {/* 4. Your Biometric Status - Match Frontend exactly */}
        <View style={styles.panel}>
          <Text style={styles.sectionTitle}>{L("Your Biometric Status", "ባዮሜትሪክ ሁኔታ")}</Text>
          <View style={styles.statusItem}>
            <View style={styles.statusInfo}>
              <Text style={[styles.statusDot, { color: '#10B981' }]}>✓</Text>
              <Text style={styles.statusText}>{L("Face Recognition: Registered", "ፊት: ተመዝግቧል")}</Text>
            </View>
          </View>
          <View style={styles.statusItem}>
            <View style={styles.statusInfo}>
              <MaterialIcons name="fingerprint" size={18} color="#F59E0B" style={{marginRight: 8}} />
              <Text style={styles.statusText}>{L("Fingerprint (ZK): Not Registered", "አሻራ: አልተመዘገበም")}</Text>
            </View>
            <TouchableOpacity style={styles.regBtn} onPress={() => navigation.navigate('FingerprintRegister')}>
              <Text style={styles.regBtnText}>{L("Register Now", "አሁኑኑ")}</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* 5. Today's Meal Status - Match Frontend exactly */}
        <View style={styles.panel}>
          <Text style={styles.sectionTitle}>{L("Today's Meal Status", "ዛሬ የምግብ ሁኔታ")}</Text>
          <View style={styles.mealRow}>
            <Text style={styles.mealLabel}>{L("Breakfast:", "ቁርስ:")}</Text>
            <View style={[styles.mealBadge, mealStatus.breakfast ? styles.receivedBadge : styles.notReceivedBadge]}>
              <Text style={mealStatus.breakfast ? styles.receivedText : styles.notReceivedText}>{mealStatus.breakfast ? L("Received", "ተቀብለዋል") : L("Not received", "አልተቀበለም")}</Text>
            </View>
          </View>
          <View style={styles.mealRow}>
            <Text style={styles.mealLabel}>{L("Lunch:", "ምሳ:")}</Text>
            <View style={[styles.mealBadge, mealStatus.lunch ? styles.receivedBadge : styles.notReceivedBadge]}>
              <Text style={mealStatus.lunch ? styles.receivedText : styles.notReceivedText}>{mealStatus.lunch ? L("Received", "ተቀብለዋል") : L("Not received", "አልተቀበለም")}</Text>
            </View>
          </View>
          <View style={styles.mealRow}>
            <Text style={styles.mealLabel}>{L("Dinner:", "እራት:")}</Text>
            <View style={[styles.mealBadge, mealStatus.dinner ? styles.receivedBadge : styles.notReceivedBadge]}>
              <Text style={mealStatus.dinner ? styles.receivedText : styles.notReceivedText}>{mealStatus.dinner ? L("Received", "ተቀብለዋል") : L("Not received", "አልተቀበለም")}</Text>
            </View>
          </View>
          <TouchableOpacity style={styles.primaryBtn} onPress={() => navigation.navigate('MealStatus')}>
            <Text style={styles.primaryBtnText}>{L("View Full Details", "ሙሉ ዝርዝር")}</Text>
          </TouchableOpacity>
        </View>

      </ScrollView>
    </View>
  );
};
