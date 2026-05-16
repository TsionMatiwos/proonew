import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, Platform } from 'react-native';
import { Feather as Icon, MaterialIcons } from '@expo/vector-icons';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';

export const StudentHeader = ({ title, navigation }) => {
  const { lang, toggle, t, L } = useLanguage();
  const { isDark, toggleTheme, colors } = useTheme();
  const { logout } = useAuth();

  const handleSignOut = () => {
    Alert.alert(
      L('Sign Out', 'መውጣት'),
      L('Are you sure you want to sign out?', 'በእርግጥ መውጣት ትፈልጋለህ?'),
      [
        { text: L('Cancel', 'ሰርዝ'), style: 'cancel' },
        { text: L('Sign Out', 'ውጣ'), style: 'destructive', onPress: () => logout() },
      ]
    );
  };

  return (
    <View style={[styles.header, { backgroundColor: colors.background, borderBottomColor: colors.border }]}>
      {/* Header Top: Logo & App Name (Matching Photo) */}
      <View style={styles.topRow}>
        <View style={styles.logoGroup}>
          <View style={styles.logoBox}>
            <Icon name="coffee" size={20} color="#fff" />
          </View>
          <View>
            <Text style={[styles.appName, { color: colors.text }]}>BDU Cafe</Text>
            <Text style={styles.appSubtitle}>{L("University Cafe Management", "የዩኒቨርሲቲ ካፌ አስተዳደር")}</Text>
          </View>
        </View>

        <View style={styles.actionRow}>
          <TouchableOpacity style={[styles.utilBtn, { borderColor: colors.border }]} onPress={toggle}>
            <Text style={[styles.utilBtnText, { color: colors.text }]}>{lang === 'am' ? 'EN' : 'አማ'}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.utilBtn, { borderColor: colors.border }]} onPress={toggleTheme}>
            <Icon name={isDark ? 'sun' : 'moon'} size={16} color={colors.text} />
          </TouchableOpacity>
          <TouchableOpacity style={[styles.utilBtn, styles.logoutBtn]} onPress={handleSignOut}>
            <Icon name="log-out" size={16} color="#DC2626" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Header Bottom: Page Title (Matching Photo) */}
      <View style={styles.bottomRow}>
        <Text style={[styles.pageTitle, { color: colors.text }]}>{title}</Text>
        <Text style={styles.pageSubtitle}>
          Bahir Dar University • {L("Cafe service overview", "የካፌ አገልግሎት አጠቃላይ እይታ")}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'ios' ? 50 : 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  logoGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  logoBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#4F46E5', // Purple-blue gradient feel
    justifyContent: 'center',
    alignItems: 'center',
  },
  appName: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  appSubtitle: {
    fontSize: 10,
    color: '#64748B',
  },
  actionRow: {
    flexDirection: 'row',
    gap: 8,
  },
  utilBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  utilBtnText: {
    fontSize: 11,
    fontWeight: 'bold',
  },
  logoutBtn: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
  },
  bottomRow: {
    marginTop: 4,
  },
  pageTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    letterSpacing: -0.5,
  },
  pageSubtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
});
