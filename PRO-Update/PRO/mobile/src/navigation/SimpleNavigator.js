import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Platform, Dimensions } from 'react-native';
import { Feather as Icon, MaterialIcons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { StudentDashboard } from '../screens/StudentDashboard';
import { MealStatusScreen } from '../screens/MealStatusScreen';
import { MenuScreen } from '../screens/MenuScreen';
import { HistoryScreen } from '../screens/HistoryScreen';
import { FaceRegisterScreen } from '../screens/FaceRegisterScreen';
import { FingerprintRegisterScreen } from '../screens/FingerprintRegisterScreen';
import { NotificationsScreen } from '../screens/NotificationsScreen';
import { ProfileScreen } from '../screens/ProfileScreen';
import { LoginScreen } from '../screens/LoginScreen';

export const SimpleNavigator = () => {
  const [currentScreen, setCurrentScreen] = React.useState('Dashboard');
  const { logout, isAuthenticated } = useAuth();
  const { t, L, lang, toggle } = useLanguage();
  const { isDark, toggleTheme } = useTheme();

  const handleSignOut = () => {
    logout();
    if (Platform.OS === 'web') {
      window.location.reload();
    }
  };

  const renderScreen = () => {
    if (!isAuthenticated) {
      return <LoginScreen />;
    }
    switch (currentScreen) {
      case 'Dashboard':
        return <StudentDashboard navigation={{ navigate: setCurrentScreen }} />;
      case 'MealStatus':
        return <MealStatusScreen navigation={{ navigate: setCurrentScreen }} />;
      case 'FaceRegister':
        return <FaceRegisterScreen navigation={{ navigate: setCurrentScreen }} />;
      case 'FingerprintRegister':
        return <FingerprintRegisterScreen navigation={{ navigate: setCurrentScreen }} />;
      case 'History':
        return <HistoryScreen navigation={{ navigate: setCurrentScreen }} />;
      case 'Menu':
        return <MenuScreen navigation={{ navigate: setCurrentScreen }} />;
      case 'Notifications':
        return <NotificationsScreen navigation={{ navigate: setCurrentScreen }} />;
      case 'Profile':
        return <ProfileScreen navigation={{ navigate: setCurrentScreen }} />;
      default:
        return <StudentDashboard navigation={{ navigate: setCurrentScreen }} />;
    }
  };

  const TabButton = ({ name, icon, label }) => (
    <TouchableOpacity
      style={[styles.tabButton, currentScreen === name && styles.activeTab]}
      onPress={() => setCurrentScreen(name)}
    >
      {name === 'FingerprintRegister' ? (
        <MaterialIcons name="fingerprint" size={20} color={currentScreen === name ? '#3B82F6' : '#64748B'} />
      ) : (
        <Icon name={icon} size={20} color={currentScreen === name ? '#3B82F6' : '#64748B'} />
      )}
      <Text style={[styles.tabLabel, currentScreen === name && styles.activeTabLabel]}>
        {label}
      </Text>
    </TouchableOpacity>
  );

  if (!isAuthenticated) {
    return <LoginScreen />;
  }

  return (
    <View style={styles.container}>
      {/* APP CONTENT AREA */}
      <View style={styles.content}>
        {renderScreen()}
      </View>

      {/* BOTTOM NAVIGATION BAR (Matches mobile app layout) */}
      <View style={styles.tabBar}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabBarScroll}>
          <TabButton name="Dashboard" icon="home" label={L('Dashboard', 'ዳሽቦርድ')} />
          <TabButton name="MealStatus" icon="coffee" label={L('Meal', 'ምግብ')} />
          <TabButton name="FaceRegister" icon="camera" label={L('Face', 'ፊት')} />
          <TabButton name="FingerprintRegister" icon="user-check" label={L('Finger', 'አሻራ')} />
          <TabButton name="History" icon="clock" label={L('History', 'ታሪክ')} />
          <TabButton name="Menu" icon="list" label={L('Menu', 'ምናሌ')} />
          <TabButton name="Notifications" icon="bell" label={L('Notif', 'ማሳወቂያ')} />
          <TabButton name="Profile" icon="user" label={L('Profile', 'መገለጫ')} />
        </ScrollView>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F1F5F9',
  },
  content: {
    flex: 1,
  },
  tabBar: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    height: 70,
    paddingBottom: 10,
    paddingTop: 10,
  },
  tabBarScroll: {
    flexDirection: 'row',
    paddingHorizontal: 10,
    alignItems: 'center',
    minWidth: '100%',
  },
  tabButton: {
    width: 75,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeTab: {
    borderTopWidth: 2,
    borderTopColor: '#3B82F6',
    marginTop: -10,
    paddingTop: 8,
  },
  tabLabel: {
    fontSize: 10,
    color: '#64748B',
    marginTop: 4,
    textAlign: 'center',
  },
  activeTabLabel: {
    color: '#3B82F6',
    fontWeight: '600',
  },
});
