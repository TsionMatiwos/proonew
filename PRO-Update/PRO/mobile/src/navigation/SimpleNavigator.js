import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { StudentDashboard } from '../screens/StudentDashboard';
import { MealStatusScreen } from '../screens/MealStatusScreen';
import { MenuScreen } from '../screens/MenuScreen';
import { HistoryScreen } from '../screens/HistoryScreen';

// Simple navigator for web preview (avoids iframe navigation issues)
export const SimpleNavigator = () => {
  const [currentScreen, setCurrentScreen] = React.useState('Dashboard');
  const { logout } = useAuth();
  const { t, L, lang, toggle } = useLanguage();
  const { isDark, toggleTheme } = useTheme();

  const handleSignOut = () => {
    logout();
    window.location.reload();
  };

  const renderScreen = () => {
    switch (currentScreen) {
      case 'Dashboard':
        return <StudentDashboard navigation={{ navigate: setCurrentScreen }} />;
      case 'MealStatus':
        return <MealStatusScreen navigation={{ navigate: setCurrentScreen }} />;
      case 'Menu':
        return <MenuScreen navigation={{ navigate: setCurrentScreen }} />;
      case 'History':
        return <HistoryScreen navigation={{ navigate: setCurrentScreen }} />;
      default:
        return <StudentDashboard navigation={{ navigate: setCurrentScreen }} />;
    }
  };

  const TabButton = ({ name, icon, label }) => (
    <TouchableOpacity
      style={[styles.tabButton, currentScreen === name && styles.activeTab]}
      onPress={() => setCurrentScreen(name)}
    >
      <Ionicons
        name={icon}
        size={20}
        color={currentScreen === name ? '#3B82F6' : '#64748B'}
      />
      <Text style={[styles.tabLabel, currentScreen === name && styles.activeTabLabel]}>
        {label}
      </Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.headerTitle}>{L('Student Dashboard', 'የተማሪ እይታ')}</Text>
          <Text style={styles.headerSubtitle}>{t('header.tagline')}</Text>
        </View>
        <View style={styles.headerButtons}>
          <TouchableOpacity style={styles.iconButton} onPress={toggle}>
            <Text style={styles.langText}>{lang === 'am' ? 'EN' : 'አማ'}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.iconButton} onPress={toggleTheme}>
            <Ionicons name={isDark ? 'sunny' : 'moon'} size={16} color="#475569" />
          </TouchableOpacity>
          <TouchableOpacity style={[styles.iconButton, styles.logoutButton]} onPress={handleSignOut}>
            <Ionicons name="log-out" size={16} color="#DC2626" />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.content}>
        {renderScreen()}
      </View>

      <View style={styles.tabBar}>
        <TabButton name="Dashboard" icon="home" label={L('Dashboard', 'ዳሽቦርድ')} />
        <TabButton name="MealStatus" icon="restaurant" label={L('Meal Status', 'የምግብ ሁኔታ')} />
        <TabButton name="Menu" icon="list" label={L('Menu', 'ምናሌ')} />
        <TabButton name="History" icon="time" label={L('History', 'ታሪክ')} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F1F5F9',
  },
  header: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    paddingHorizontal: 16,
    paddingVertical: 12,
    paddingTop: 40,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerLeft: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#0F172A',
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  headerButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  iconButton: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoutButton: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
  },
  langText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
  },
  content: {
    flex: 1,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    height: 60,
    paddingBottom: 8,
    paddingTop: 8,
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeTab: {
    borderTopWidth: 2,
    borderTopColor: '#3B82F6',
  },
  tabLabel: {
    fontSize: 10,
    color: '#64748B',
    marginTop: 4,
  },
  activeTabLabel: {
    color: '#3B82F6',
    fontWeight: '600',
  },
});
