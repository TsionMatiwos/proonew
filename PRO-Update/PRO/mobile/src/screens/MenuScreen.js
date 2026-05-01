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
  const { t, L } = useLanguage();
  const { colors } = useTheme();
  const [menu, setMenu] = useState({
    date: new Date().toDateString(),
    breakfast: "",
    lunch: "",
    dinner: "",
  });
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadMenu();
  }, []);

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
    } catch (error) {
      // Fallback: keep default
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadMenu();
    setRefreshing(false);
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
    menuCard: {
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
    menuTitle: {
      fontSize: 14,
      fontWeight: '600',
      color: '#0F172A',
      marginBottom: 12,
    },
    menuItem: {
      fontSize: 12,
      color: '#334155',
      marginBottom: 6,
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
  });

  return (
    <View style={styles.container}>
      <StudentHeader
        title={L("Today's Menu", "የዛሬ ምናሌ")}
        navigation={navigation}
      />
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <View style={styles.menuCard}>
          <Text style={styles.menuTitle}>
            {L("Menu for", "ለ")} {menu.date}
          </Text>
          <Text style={styles.menuItem}>
            <Text style={[styles.menuItem, { fontWeight: '600' }]}>
              {L("Breakfast:", "ቁርስ:")}
            </Text> {menu.breakfast || L("Not set yet", "እስካሁን አልተመዘገበም")}
          </Text>
          <Text style={styles.menuItem}>
            <Text style={[styles.menuItem, { fontWeight: '600' }]}>
              {L("Lunch:", "ምሳ:")}
            </Text> {menu.lunch || L("Not set yet", "እስካሁን አልተመዘገበም")}
          </Text>
          <Text style={styles.menuItem}>
            <Text style={[styles.menuItem, { fontWeight: '600' }]}>
              {L("Dinner:", "እራት:")}
            </Text> {menu.dinner || L("Not set yet", "እስካሁን አልተመዘገበም")}
          </Text>
          <Text style={styles.menuNote}>
            {L("This page loads daily menu data from", "ይህ ገጽ የዕለታዊ ምናሌ ዳታን ይጭናል ከ")}{" "}
            <Text style={styles.menuNoteHighlight}>GET /api/student/menu-today</Text>.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
};
