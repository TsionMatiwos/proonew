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

export const MenuScreen = ({ navigation }) => {
  const { lang, L } = useLanguage();
  const { colors, isDark } = useTheme();
  const [menu, setMenu] = useState({
    date: new Date().toDateString(),
    breakfast: "",
    lunch: "",
    dinner: "",
  });
  const [refreshing, setRefreshing] = useState(false);

  const loadMenu = async () => {
    try {
      const res = await api.get('/student/menu-today');
      if (res.data) {
        setMenu({
          date: res.data.date || new Date().toDateString(),
          breakfast: res.data.breakfast || "",
          lunch: res.data.lunch || "",
          dinner: res.data.dinner || "",
        });
      }
    } catch (err) {
      // fallback
    }
  };

  useEffect(() => {
    loadMenu();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadMenu();
    setRefreshing(false);
  };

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
      borderRadius: 24,
      padding: 24,
      borderWidth: 1,
      borderColor: colors.border,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.1,
      shadowRadius: 12,
      elevation: 4,
    },
    title: {
      fontSize: 16,
      fontWeight: 'bold',
      color: colors.text,
      marginBottom: 20,
    },
    menuItem: {
      flexDirection: 'row',
      marginBottom: 16,
      alignItems: 'center',
    },
    mealType: {
      fontSize: 14,
      fontWeight: 'bold',
      color: colors.textSecondary,
      width: 100,
    },
    mealContent: {
      fontSize: 14,
      color: colors.text,
      flex: 1,
    },
    note: {
      fontSize: 11,
      color: colors.textSecondary,
      marginTop: 20,
      lineHeight: 16,
    },
    endpoint: {
      fontWeight: 'bold',
      color: colors.text,
    },
  });

  return (
    <View style={styles.container}>
      <StudentHeader title={L("Today's Menu", "የዛሬ ምናሌ")} navigation={navigation} />
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <View style={styles.glassPanel}>
          <Text style={styles.title}>{L("Menu for", "ለ")} {menu.date}</Text>
          
          <View style={styles.menuItem}>
            <Text style={styles.mealType}>{L("Breakfast:", "ቁርስ:")}</Text>
            <Text style={styles.mealContent}>{menu.breakfast || L("Not set yet", "እስካሁን አልተመዘገበም")}</Text>
          </View>

          <View style={styles.menuItem}>
            <Text style={styles.mealType}>{L("Lunch:", "ምሳ:")}</Text>
            <Text style={styles.mealContent}>{menu.lunch || L("Not set yet", "እስካሁን አልተመዘገበም")}</Text>
          </View>

          <View style={styles.menuItem}>
            <Text style={styles.mealType}>{L("Dinner:", "እራት:")}</Text>
            <Text style={styles.mealContent}>{menu.dinner || L("Not set yet", "እስካሁን አልተመዘገበም")}</Text>
          </View>

          <Text style={styles.note}>
            {L("This page loads daily menu data from", "ይህ ገጽ የዕለታዊ ምናሌ ዳታን ይጭናል ከ")}{" "}
            <Text style={styles.endpoint}>GET /api/student/menu-today</Text>
          </Text>
        </View>
      </ScrollView>
    </View>
  );
};
