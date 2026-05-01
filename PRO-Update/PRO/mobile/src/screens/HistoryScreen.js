import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  RefreshControl,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { StudentHeader } from '../components/StudentHeader';
import api from '../services/api';

export const HistoryScreen = ({ navigation }) => {
  const { t, L } = useLanguage();
  const { colors } = useTheme();
  const [history, setHistory] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = async () => {
    try {
      const res = await api.get('/student/meal-history');
      if (res.data && res.data.data) {
        const mapped = res.data.data.map((r) => ({
          date: new Date(r.createdAt).toLocaleDateString(),
          mealType: r.mealType,
          status: L("Received", "ተቀብሏል"),
        }));
        setHistory(mapped);
      }
    } catch (error) {
      Alert.alert(
        L("Error", "ስህተት"),
        L("Error: Failed to load meal history.", "ስህተት: የምግብ ታሪክን ማስጫን አልተሳካም።")
      );
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadHistory();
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
    note: {
      fontSize: 11,
      color: '#64748B',
      marginBottom: 12,
    },
    noteHighlight: {
      fontWeight: '600',
      color: '#334155',
    },
    exportButton: {
      backgroundColor: '#10B981',
      borderRadius: 8,
      paddingVertical: 10,
      alignItems: 'center',
      marginBottom: 16,
    },
    exportButtonText: {
      color: '#FFFFFF',
      fontSize: 12,
      fontWeight: '600',
    },
    tableCard: {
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
    tableHeader: {
      flexDirection: 'row',
      borderBottomWidth: 1,
      borderBottomColor: '#E2E8F0',
      paddingBottom: 12,
      marginBottom: 8,
    },
    headerCell: {
      flex: 1,
      fontSize: 12,
      fontWeight: '600',
      color: '#0F172A',
    },
    tableRow: {
      flexDirection: 'row',
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: '#E2E8F0',
    },
    rowCell: {
      flex: 1,
      fontSize: 12,
      color: '#334155',
    },
    emptyRow: {
      paddingVertical: 20,
      alignItems: 'center',
    },
    emptyText: {
      fontSize: 12,
      color: '#64748B',
    },
  });

  return (
    <View style={styles.container}>
      <StudentHeader
        title={L("Meal History", "የምግብ ታሪክ")}
        navigation={navigation}
      />
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <Text style={styles.note}>
          {L("This page shows your meal history from", "ይህ ገጽ የምግብ ታሪክ ይያዛል ከ")}{" "}
          <Text style={styles.noteHighlight}>GET /api/student/meal-history</Text>.
        </Text>

        <TouchableOpacity style={styles.exportButton}>
          <Text style={styles.exportButtonText}>
            {L("Export PDF", "ወደ PDF ላክ")}
          </Text>
        </TouchableOpacity>

        <View style={styles.tableCard}>
          <View style={styles.tableHeader}>
            <Text style={styles.headerCell}>{L("Date", "ቀን")}</Text>
            <Text style={styles.headerCell}>{L("Meal", "ምግብ")}</Text>
            <Text style={styles.headerCell}>{L("Status", "ሁኔታ")}</Text>
          </View>

          {history.length > 0 ? (
            history.map((row, index) => (
              <View key={index} style={styles.tableRow}>
                <Text style={styles.rowCell}>{row.date}</Text>
                <Text style={styles.rowCell}>{row.mealType}</Text>
                <Text style={styles.rowCell}>{row.status}</Text>
              </View>
            ))
          ) : (
            <View style={styles.emptyRow}>
              <Text style={styles.emptyText}>
                {L("No history found", "ታሪክ አልተገኘም")}
              </Text>
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
};
