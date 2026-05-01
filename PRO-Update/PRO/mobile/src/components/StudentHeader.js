import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';

export const StudentHeader = ({ title, navigation }) => {
  const { lang, toggle, t, L } = useLanguage();
  const { isDark, toggleTheme } = useTheme();
  const { logout } = useAuth();

  const handleSignOut = () => {
    Alert.alert(
      L('Sign Out', 'መውጣት'),
      L('Are you sure you want to sign out?', 'በእርግጥ መውጣት ትፈልጋለህ?'),
      [
        {
          text: L('Cancel', 'ሰርዝ'),
          style: 'cancel',
        },
        {
          text: L('Sign Out', 'ውጣ'),
          style: 'destructive',
          onPress: () => {
            logout();
          },
        },
      ]
    );
  };

  return (
    <View style={[styles.header, isDark && styles.headerDark]}>
      <View style={styles.headerContent}>
        <View style={styles.headerTextContainer}>
          <Text style={[styles.title, isDark && styles.titleDark]}>{title}</Text>
          <Text style={[styles.subtitle, isDark && styles.subtitleDark]}>
            {t('header.tagline')}
          </Text>
        </View>
        <View style={styles.buttonContainer}>
          <TouchableOpacity
            style={[styles.button, isDark && styles.buttonDark]}
            onPress={toggle}
          >
            <Text style={[styles.buttonText, isDark && styles.buttonTextDark]}>
              {lang === 'am' ? 'EN' : 'አማ'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.iconButton, isDark && styles.buttonDark]}
            onPress={toggleTheme}
          >
            <Ionicons
              name={isDark ? 'sunny' : 'moon'}
              size={16}
              color={isDark ? '#E2E8F0' : '#475569'}
            />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.iconButton, styles.logoutButton, isDark && styles.buttonDark]}
            onPress={handleSignOut}
          >
            <Ionicons
              name="log-out"
              size={16}
              color={isDark ? '#FECACA' : '#DC2626'}
            />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    paddingHorizontal: 16,
    paddingVertical: 12,
    paddingTop: 40,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  headerDark: {
    backgroundColor: 'rgba(30, 41, 59, 0.95)',
    borderBottomColor: '#334155',
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTextContainer: {
    flex: 1,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#0F172A',
  },
  titleDark: {
    color: '#F8FAFC',
  },
  subtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  subtitleDark: {
    color: '#94A3B8',
  },
  buttonContainer: {
    flexDirection: 'row',
    gap: 8,
  },
  button: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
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
  buttonDark: {
    borderColor: '#334155',
    backgroundColor: '#334155',
  },
  buttonText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
  },
  buttonTextDark: {
    color: '#E2E8F0',
  },
  logoutButton: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
  },
  logoutButtonDark: {
    backgroundColor: '#7F1D1D',
    borderColor: '#991B1B',
  },
});
