import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { Feather as Icon } from '@expo/vector-icons';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { StudentHeader } from '../components/StudentHeader';
import api from '../services/api';

export const MealStatusScreen = ({ navigation }) => {
  const { lang, L } = useLanguage();
  const { colors, isDark } = useTheme();
  const [status, setStatus] = useState({
    breakfast: false,
    lunch: false,
    dinner: false,
    today: new Date().toLocaleDateString(),
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadMealStatus = async () => {
    try {
      const today = new Date().toISOString().split('T')[0];
      const res = await api.get(`/student/meal-status?date=${today}`);
      
      if (res.data) {
        setStatus({
          breakfast: res.data.breakfast || false,
          lunch: res.data.lunch || false,
          dinner: res.data.dinner || false,
          today: res.data.date || today,
        });
      }
    } catch (err) {
      // fallback
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadMealStatus();
    const interval = setInterval(loadMealStatus, 30000);
    return () => clearInterval(interval);
  }, []);

  const getStatusText = (received) => (received ? L("Received", "ተቀብለዋል") : L("Not received", "አልተቀበለም"));
  
  const StatusCard = ({ label, received, detail }) => (
    <View style={styles.statusCard}>
      <View style={styles.statusHeader}>
        <View style={styles.labelRow}>
          <Text style={styles.statusLabel}>{label}</Text>
        </View>
        <View style={[styles.badge, received ? styles.receivedBadge : styles.notReceivedBadge]}>
          <Text style={[styles.badgeText, received ? styles.receivedText : styles.notReceivedText]}>
            {getStatusText(received)}
          </Text>
        </View>
      </View>
      <Text style={styles.statusDetail}>{detail}</Text>
    </View>
  );

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    content: {
      padding: 16,
    },
    glassPanel: {
      backgroundColor: colors.card,
      borderRadius: 16,
      padding: 20,
      marginBottom: 20,
      borderWidth: 1,
      borderColor: colors.border,
    },
    panelTitle: {
      fontSize: 14,
      fontWeight: 'bold',
      color: colors.text,
      marginBottom: 20,
    },
    statusCard: {
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.02)' : '#F8FAFC',
      borderRadius: 12,
      padding: 16,
      marginBottom: 12,
      borderWidth: 1,
      borderColor: colors.border,
    },
    statusHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 8,
    },
    labelRow: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    statusLabel: {
      fontSize: 13,
      fontWeight: 'bold',
      color: colors.text,
    },
    badge: {
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 999,
    },
    receivedBadge: {
      backgroundColor: isDark ? 'rgba(16, 185, 129, 0.2)' : '#ECFDF5',
    },
    notReceivedBadge: {
      backgroundColor: isDark ? 'rgba(148, 163, 184, 0.1)' : '#F1F5F9',
    },
    badgeText: {
      fontSize: 9,
      fontWeight: 'bold',
    },
    receivedText: { color: '#059669' },
    notReceivedText: { color: '#64748B' },
    statusDetail: {
      fontSize: 11,
      color: colors.textSecondary,
    },
    notesPanel: {
      backgroundColor: colors.card,
      borderRadius: 16,
      padding: 20,
      borderWidth: 1,
      borderColor: colors.border,
    },
    noteItem: {
      fontSize: 11,
      color: colors.textSecondary,
      marginBottom: 8,
      lineHeight: 16,
    },
  });

  return (
    <View style={styles.container}>
      <StudentHeader title={L("Meal Status", "የምግብ ሁኔታ")} navigation={navigation} />
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={loadMealStatus} />}
      >
        <View style={styles.glassPanel}>
          <Text style={styles.panelTitle}>{L("Meal status for", "ለ")} {status.today}</Text>
          
          {loading && !refreshing ? (
            <ActivityIndicator color="#3B82F6" />
          ) : (
            <View>
              <StatusCard label={L("Breakfast", "ቁርስ")} received={status.breakfast} detail={status.breakfast ? L("Received at 7:30 AM", "በ7:30 ተቀብለዋል") : L("Not received yet", "እስካሁን አልተቀበለም")} />
              <StatusCard label={L("Lunch", "ምሳ")} received={status.lunch} detail={status.lunch ? L("Received at 12:15 PM", "በ12:15 ተቀብለዋል") : L("Not received yet", "እስካሁን አልተቀበለም")} />
              <StatusCard label={L("Dinner", "እራት")} received={status.dinner} detail={status.dinner ? L("Received at 6:45 PM", "በ6:45 ተቀብለዋል") : L("Not received yet", "እስካሁን አልተቀበለም")} />
            </View>
          )}
        </View>

        <View style={styles.notesPanel}>
          <Text style={[styles.panelTitle, { marginBottom: 12 }]}>{L("System Notes", "ማስታወሻ")}</Text>
          <Text style={styles.noteItem}>• {L("One meal per period.", "አንድ ምግብ በአንድ ጊዜ")}</Text>
          <Text style={styles.noteItem}>• {L("Auto-refreshes every 30 seconds.", "በየ 30 ሰከንድ ይዘምናል")}</Text>
        </View>
      </ScrollView>
    </View>
  );
};
