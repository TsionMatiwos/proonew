import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  RefreshControl,
} from 'react-native';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { StudentHeader } from '../components/StudentHeader';
import api from '../services/api';

export const MealStatusScreen = ({ navigation }) => {
  const { t, L } = useLanguage();
  const { colors } = useTheme();
  const [status, setStatus] = useState({
    breakfast: false,
    lunch: false,
    dinner: false,
    today: new Date().toLocaleDateString(),
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadMealStatus();
    // Refresh every 30 seconds
    const interval = setInterval(loadMealStatus, 30000);
    return () => clearInterval(interval);
  }, []);

  const loadMealStatus = async () => {
    try {
      setLoading(true);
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
    } catch (error) {
      console.error('Error loading meal status:', error);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadMealStatus();
    setRefreshing(false);
  };

  const getMealStatusText = (mealType) => {
    const statusMap = {
      breakfast: status.breakfast,
      lunch: status.lunch,
      dinner: status.dinner,
    };
    return statusMap[mealType] ? L("Received", "ተቀብለዋል") : L("Not received", "አልተቀበለም");
  };

  const getMealStatusColor = (mealType) => {
    const statusMap = {
      breakfast: status.breakfast,
      lunch: status.lunch,
      dinner: status.dinner,
    };
    return statusMap[mealType]
      ? { backgroundColor: 'rgba(16, 185, 129, 0.2)', color: colors.success }
      : { backgroundColor: 'rgba(107, 114, 128, 0.2)', color: colors.textSecondary };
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
    statusCard: {
      backgroundColor: 'rgba(255, 255, 255, 0.7)',
      borderRadius: 16,
      padding: 16,
      marginBottom: 16,
      borderWidth: 1,
      borderColor: 'rgba(148, 163, 184, 0.2)',
      shadowColor: '#000',
      shadowOffset: {
        width: 0,
        height: 2,
      },
      shadowOpacity: 0.05,
      shadowRadius: 8,
      elevation: 3,
    },
    cardTitle: {
      fontSize: 14,
      fontWeight: '600',
      color: '#0F172A',
      marginBottom: 12,
    },
    mealGrid: {
      gap: 12,
    },
    mealCard: {
      backgroundColor: 'rgba(255, 255, 255, 0.5)',
      borderRadius: 12,
      padding: 12,
      borderWidth: 1,
      borderColor: 'rgba(148, 163, 184, 0.2)',
    },
    mealCardHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 8,
    },
    mealLabel: {
      fontSize: 12,
      fontWeight: '600',
      color: '#0F172A',
    },
    statusBadge: {
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 9999,
      fontSize: 10,
      fontWeight: '600',
    },
    mealDescription: {
      fontSize: 11,
      color: '#334155',
    },
    notesCard: {
      backgroundColor: 'rgba(255, 255, 255, 0.7)',
      borderRadius: 16,
      padding: 16,
      borderWidth: 1,
      borderColor: 'rgba(148, 163, 184, 0.2)',
      shadowColor: '#000',
      shadowOffset: {
        width: 0,
        height: 2,
      },
      shadowOpacity: 0.05,
      shadowRadius: 8,
      elevation: 3,
    },
    notesTitle: {
      fontSize: 14,
      fontWeight: '600',
      color: '#0F172A',
      marginBottom: 8,
    },
    noteItem: {
      fontSize: 12,
      color: '#334155',
      marginBottom: 4,
    },
  });

  return (
    <View style={styles.container}>
      <StudentHeader
        title={L("Meal Status", "የምግብ ሁኔታ")}
        navigation={navigation}
      />
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <View style={styles.statusCard}>
          <Text style={styles.cardTitle}>
            {L("Meal status for", "ለ")} {status.today}
          </Text>

          {loading ? (
            <Text style={styles.mealDescription}>{L("Loading...", "በመጫን ላይ...")}</Text>
          ) : (
            <View style={styles.mealGrid}>
              <View style={styles.mealCard}>
                <View style={styles.mealCardHeader}>
                  <Text style={styles.mealLabel}>{L("Breakfast", "ቁርስ")}</Text>
                  <Text style={[
                    styles.statusBadge,
                    getMealStatusColor('breakfast')
                  ]}>
                    {getMealStatusText('breakfast')}
                  </Text>
                </View>
                <Text style={styles.mealDescription}>
                  {status.breakfast
                    ? L("Breakfast received successfully", "ቁርስ በተሳካ ሁኔታ ተቀብለዋል")
                    : L("Breakfast not received yet", "ቁርስ እስካሁን አልተቀበለም")}
                </Text>
              </View>

              <View style={styles.mealCard}>
                <View style={styles.mealCardHeader}>
                  <Text style={styles.mealLabel}>{L("Lunch", "ምሳ")}</Text>
                  <Text style={[
                    styles.statusBadge,
                    getMealStatusColor('lunch')
                  ]}>
                    {getMealStatusText('lunch')}
                  </Text>
                </View>
                <Text style={styles.mealDescription}>
                  {status.lunch
                    ? L("Lunch received successfully", "ምሳ በተሳካ ሁኔታ ተቀብለዋል")
                    : L("Lunch not received yet", "ምሳ እስካሁን አልተቀበለም")}
                </Text>
              </View>

              <View style={styles.mealCard}>
                <View style={styles.mealCardHeader}>
                  <Text style={styles.mealLabel}>{L("Dinner", "እራት")}</Text>
                  <Text style={[
                    styles.statusBadge,
                    getMealStatusColor('dinner')
                  ]}>
                    {getMealStatusText('dinner')}
                  </Text>
                </View>
                <Text style={styles.mealDescription}>
                  {status.dinner
                    ? L("Dinner received successfully", "እራት በተሳካ ሁኔታ ተቀብለዋል")
                    : L("Dinner not received yet", "እራት እስካሁን አልተቀበለም")}
                </Text>
              </View>
            </View>
          )}
        </View>

        <View style={styles.notesCard}>
          <Text style={styles.notesTitle}>
            {L("Notes", "ማስታወሻ")}
          </Text>
          <Text style={styles.noteItem}>• {L("One meal can be served once per meal period.", "አንድ ምግብ በአንድ ሰዓት ብቻ ሊቀበል ይችላል")}</Text>
          <Text style={styles.noteItem}>• {L("Meal status refreshes every 30 seconds.", "የምግብ ሁኔታ በየ 30 ሰከንድ ይዘምናል")}</Text>
          <Text style={styles.noteItem}>• {L("If not received, visit cafe staff for face verification.", "ምግብ ካልተቀበሉ ወደ ካፌ ሄደው በፊት ማረጋገጥ ያድርጉ")}</Text>
        </View>
      </ScrollView>
    </View>
  );
};
