import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
  Platform,
  TextInput,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from './context/AuthContext';
import { useLanguage } from './context/LanguageContext';
import { useTheme } from './context/ThemeContext';

// Simple web app without React Navigation (avoids iframe issues)
export default function AppWeb() {
  const [currentScreen, setCurrentScreen] = useState('dashboard');
  const { user, token, login, logout, isAuthenticated } = useAuth();
  const { t, L, lang, toggle } = useLanguage();
  const { isDark, toggleTheme } = useTheme();
  const [refreshing, setRefreshing] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);

  // Login form state
  const [email, setEmail] = useState('student@bdu.edu');
  const [password, setPassword] = useState('Student@123');
  const [loading, setLoading] = useState(false);

  // Force re-render when auth state changes
  useEffect(() => {
    if (isAuthenticated) {
      setAuthChecked(true);
    }
  }, [isAuthenticated]);

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert(L('Error', 'ስህተት'), L('Please fill all fields', 'እባክዎ ሁሉንም መረጃ ያስገቡ'));
      return;
    }

    setLoading(true);
    try {
      console.log('Attempting login...');
      const result = await login({ email, password });
      console.log('Login result:', result);

      if (result.success) {
        // Auto-redirect to dashboard - no alert needed
        console.log('Login successful, showing dashboard');
      } else {
        Alert.alert(
          L('Login Failed', 'መግቢያ አልተሳካም'),
          result.error || L('Invalid credentials', 'የተሳሳተ መረጃ')
        );
      }
    } catch (error) {
      console.error('Login error:', error);
      Alert.alert(
        L('Error', 'ስህተት'),
        error.message || L('Connection failed. Please try again.', 'ግንኙነት አልተሳካም። እባክዎ እንደገና ይሞክሩ።')
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = () => {
    Alert.alert(
      L('Sign Out', 'መውጣት'),
      L('Are you sure you want to sign out?', 'በእርግጥ መውጣት ትፈልጋለህ?'),
      [
        { text: L('Cancel', 'ሰርዝ'), style: 'cancel' },
        {
          text: L('Sign Out', 'ውጣ'),
          style: 'destructive',
          onPress: async () => {
            await logout();
            // Reset to login state
            setEmail('student@bdu.edu');
            setPassword('Student@123');
          }
        },
      ]
    );
  };

  const onRefresh = () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 1000);
  };

  // Login Screen Component
  const LoginScreen = () => (
    <View style={styles.loginContainer}>
      <View style={styles.loginCard}>
        <Text style={styles.loginTitle}>Bahir Dar University</Text>
        <Text style={styles.loginSubtitle}>University Cafe Management</Text>

        <View style={styles.quickAccounts}>
          <Text style={styles.quickAccountsTitle}>
            {L('Quick test accounts', 'ፈጣን ፈተና መለያዎች')}
          </Text>
          <View style={styles.accountItem}>
            <Text style={styles.accountRole}>{L('Student', 'ተማሪ')}</Text>
            <Text style={styles.accountCredentials}>student@bdu.edu / Student@123</Text>
          </View>
        </View>

        <Text style={styles.formTitle}>{L('Sign in', 'መግቢያ')}</Text>

        <View style={styles.inputContainer}>
          <Text style={styles.label}>{L('Email', 'ኢሜይል')}</Text>
          <TextInput
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            placeholder={L('Enter your email', 'ኢሜይልዎን ያስገቡ')}
            autoCapitalize="none"
            keyboardType="email-address"
          />
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.label}>{L('Password', 'የይለፍ ቃል')}</Text>
          <TextInput
            style={styles.input}
            value={password}
            onChangeText={setPassword}
            placeholder={L('Enter your password', 'የይለፍ ቃልዎን ያስገቡ')}
            secureTextEntry
            autoCapitalize="none"
          />
        </View>

        <TouchableOpacity
          style={[styles.loginButton, loading && styles.loginButtonDisabled]}
          onPress={handleLogin}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#FFFFFF" size="small" />
          ) : (
            <Text style={styles.loginButtonText}>{L('Sign in', 'መግቢያ')}</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );

  const TabButton = ({ name, icon, label }) => (
    <TouchableOpacity
      style={[styles.tabButton, currentScreen === name && styles.activeTab]}
      onPress={() => setCurrentScreen(name)}
    >
      <Ionicons
        name={icon}
        size={22}
        color={currentScreen === name ? '#3B82F6' : '#64748B'}
      />
      <Text style={[styles.tabLabel, currentScreen === name && styles.activeTabLabel]}>
        {label}
      </Text>
    </TouchableOpacity>
  );

  // Dashboard Screen
  const DashboardScreen = () => (
    <ScrollView
      style={styles.scrollView}
      contentContainerStyle={styles.scrollContent}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {/* Profile Card */}
      <View style={styles.profileCard}>
        <View style={styles.profileIcon}>
          <Ionicons name="person" size={28} color="#FFFFFF" />
        </View>
        <View style={styles.profileInfo}>
          <Text style={styles.profileName}>{user?.name || L('Student', 'ተማሪ')}</Text>
          <Text style={styles.profileEmail}>{user?.email || 'student@bdu.edu'}</Text>
          <View style={styles.roleBadge}>
            <Text style={styles.roleText}>{L('Student', 'ተማሪ')}</Text>
          </View>
        </View>
      </View>

      {/* Stats Cards */}
      <View style={styles.card}>
        <Text style={styles.cardLabel}>{L('TODAY STATUS', 'የዛሬ ሁኔታ')}</Text>
        <View style={styles.statRow}>
          <Text style={styles.statValue}>{L('Breakfast, Lunch received', 'ቁርስ፣ ምሳ ተቀብለዋል')}</Text>
          <Text style={styles.statTrend}>{L('Full attendance', 'ሙሉ መገኘት')}</Text>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardLabel}>{L('MEALS THIS WEEK', 'በዚህ ሳምንት')}</Text>
        <View style={styles.statRow}>
          <Text style={styles.statValue}>12</Text>
          <Text style={styles.statTrend}>{L('Full attendance', 'ሙሉ መገኘት')}</Text>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardLabel}>{L('ACCOUNT STATUS', 'የመለያ ሁኔታ')}</Text>
        <View style={styles.statRow}>
          <Text style={styles.statValue}>{L('Active', 'ንቁ')}</Text>
          <Text style={styles.statTrend}>{L('Cafe access enabled', 'ወደ ካፌ መግባት ተከፍቷል')}</Text>
        </View>
      </View>

      {/* Daily Menu */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>{L('Daily Menu', 'ዕለታዊ ምናሌ')}</Text>
        <Text style={styles.menuItem}>{L('Breakfast: Chechebsa + Milk', 'ቁርስ: ቸቸብሳ + ወተት')}</Text>
        <Text style={styles.menuItem}>{L('Lunch: Rice + Wot', 'ምሳ: ሩዝ + ዎት')}</Text>
        <Text style={styles.menuItem}>{L('Dinner: Pasta + Sauce', 'እራት: ፓስታ + ሶስ')}</Text>
      </View>

      {/* Notifications */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>{L('Notifications', 'ማሳወቂያዎች')}</Text>
          <TouchableOpacity style={styles.smallButton} onPress={() => setCurrentScreen('mealStatus')}>
            <Text style={styles.smallButtonText}>{L('View Meal Status', 'የምግብ ሁኔታ')}</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.notificationItem}>
          <Text style={styles.bullet}>•</Text>
          <Text style={styles.notificationText}>{L('Your cafe access is active for this semester.', 'በዚህ ሴሜስተር ወደ ካፌ መግባትዎ ንቁ ነው።')}</Text>
        </View>
        <View style={styles.notificationItem}>
          <Text style={styles.bullet}>•</Text>
          <Text style={styles.notificationText}>{L('Peak lunch time is 12:00–12:45. Come earlier to avoid queue.', 'የምሳ ብዙ ተማሪዎች የሚመጡበት ሰዓት 12:00–12:45 ነው፤ ተራን ለመቀነስ በቀድሞ መመጣት ይመከራል።')}</Text>
        </View>
      </View>

      {/* Today's Meal Status */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>{L("Today's Meal Status", 'ዛሬ የምግብ ሁኔታ')}</Text>
        <View style={styles.mealRow}>
          <Text style={styles.mealLabel}>{L('Breakfast:', 'ቁርስ:')}</Text>
          <View style={[styles.badge, styles.receivedBadge]}>
            <Text style={styles.receivedText}>{L('Received', 'ተቀብለዋል')}</Text>
          </View>
        </View>
        <View style={styles.mealRow}>
          <Text style={styles.mealLabel}>{L('Lunch:', 'ምሳ:')}</Text>
          <View style={[styles.badge, styles.receivedBadge]}>
            <Text style={styles.receivedText}>{L('Received', 'ተቀብለዋል')}</Text>
          </View>
        </View>
        <View style={styles.mealRow}>
          <Text style={styles.mealLabel}>{L('Dinner:', 'እራት:')}</Text>
          <View style={[styles.badge, styles.notReceivedBadge]}>
            <Text style={styles.notReceivedText}>{L('Not received', 'አልተቀበለም')}</Text>
          </View>
        </View>
        <TouchableOpacity style={styles.primaryButton} onPress={() => setCurrentScreen('mealStatus')}>
          <Text style={styles.primaryButtonText}>{L('View Full Details', 'ሙሉ ዝርዝር')}</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );

  // Meal Status Screen
  const MealStatusScreen = () => (
    <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
      <View style={styles.card}>
        <Text style={styles.cardTitle}>{L('Current Day Status', 'የአሁኑ ቀን ሁኔታ')}</Text>
        <Text style={styles.statusText}>{L('Breakfast: Received at 7:30 AM', 'ቁርስ：በ7:30 ሰዓት ተቀብለዋል')}</Text>
        <Text style={styles.statusText}>{L('Lunch: Received at 12:15 PM', 'ምሳ：በ12:15 ሰዓት ተቀብለዋል')}</Text>
        <Text style={styles.statusText}>{L('Dinner: Not yet received', 'እራት：አልተቀበሉም')}</Text>
      </View>
      <View style={styles.card}>
        <Text style={styles.cardTitle}>{L('This Week Summary', 'በዚህ ሳምንት ማጠቃለያ')}</Text>
        <Text style={styles.statusText}>{L('Total meals: 12', 'ጠቅላላ ምግቦች፡ 12')}</Text>
        <Text style={styles.statusText}>{L('Full attendance', 'ሙሉ መገኘት')}</Text>
      </View>
    </ScrollView>
  );

  // Menu Screen
  const MenuScreen = () => (
    <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
      <View style={styles.card}>
        <Text style={styles.cardTitle}>{L("Today's Menu", 'የዛሬ ምናሌ')}</Text>
        <Text style={styles.menuSection}>{L('Breakfast', 'ቁርስ')}</Text>
        <Text style={styles.menuItem}>• {L('Chechebsa with honey', 'ቸቸብሳ በማር')}</Text>
        <Text style={styles.menuItem}>• {L('Milk or tea', 'ወተት ወይም ሻይ')}</Text>

        <Text style={styles.menuSection}>{L('Lunch', 'ምሳ')}</Text>
        <Text style={styles.menuItem}>• {L('Rice with Wot', 'ሩዝ ከዎት ጋር')}</Text>
        <Text style={styles.menuItem}>• {L('Salad', 'ሰላጣ')}</Text>

        <Text style={styles.menuSection}>{L('Dinner', 'እራት')}</Text>
        <Text style={styles.menuItem}>• {L('Pasta with sauce', 'ፓስታ ከሶስ ጋር')}</Text>
        <Text style={styles.menuItem}>• {L('Bread', 'ዳቦ')}</Text>
      </View>
    </ScrollView>
  );

  // History Screen
  const HistoryScreen = () => (
    <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
      <View style={styles.card}>
        <Text style={styles.cardTitle}>{L('Meal History', 'የምግብ ታሪክ')}</Text>
        <View style={styles.historyRow}>
          <Text style={styles.historyDate}>{L('Today', 'ዛሬ')}</Text>
          <Text style={styles.historyStatus}>{L('2/3 meals', '2/3 ምግቦች')}</Text>
        </View>
        <View style={styles.historyRow}>
          <Text style={styles.historyDate}>{L('Yesterday', 'ትላንት')}</Text>
          <Text style={styles.historyStatus}>{L('3/3 meals', '3/3 ምግቦች')}</Text>
        </View>
        <View style={styles.historyRow}>
          <Text style={styles.historyDate}>{L('2 days ago', 'ከ2 ቀኖች በፊት')}</Text>
          <Text style={styles.historyStatus}>{L('3/3 meals', '3/3 ምግቦች')}</Text>
        </View>
        <View style={styles.historyRow}>
          <Text style={styles.historyDate}>{L('3 days ago', 'ከ3 ቀኖች በፊት')}</Text>
          <Text style={styles.historyStatus}>{L('3/3 meals', '3/3 ምግቦች')}</Text>
        </View>
      </View>
      <TouchableOpacity style={styles.secondaryButton}>
        <Text style={styles.secondaryButtonText}>{L('Export as PDF', 'እንደ PDF ላክ')}</Text>
      </TouchableOpacity>
    </ScrollView>
  );

  const renderScreen = () => {
    switch (currentScreen) {
      case 'dashboard': return <DashboardScreen />;
      case 'mealStatus': return <MealStatusScreen />;
      case 'menu': return <MenuScreen />;
      case 'history': return <HistoryScreen />;
      default: return <DashboardScreen />;
    }
  };

  // Show login screen if not authenticated or still loading
  if (!isAuthenticated) {
    return <LoginScreen />;
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.headerTitle}>BDU Cafe</Text>
          <Text style={styles.headerSubtitle}>{L('Student Dashboard', 'የተማሪ እይታ')}</Text>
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

      {/* Content */}
      <View style={styles.content}>
        {renderScreen()}
      </View>

      {/* Bottom Tab Bar */}
      <View style={styles.tabBar}>
        <TabButton name="dashboard" icon="home" label={L('Dashboard', 'ዳሽቦርድ')} />
        <TabButton name="mealStatus" icon="restaurant" label={L('Meal', 'ምግብ')} />
        <TabButton name="menu" icon="list" label={L('Menu', 'ምናሌ')} />
        <TabButton name="history" icon="time" label={L('History', 'ታሪክ')} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F1F5F9',
  },
  header: {
    backgroundColor: '#FFFFFF',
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
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 100,
  },
  // Profile
  profileCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
  },
  profileIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#3B82F6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  profileInfo: {
    flex: 1,
  },
  profileName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#0F172A',
    marginBottom: 4,
  },
  profileEmail: {
    fontSize: 12,
    color: '#64748B',
    marginBottom: 6,
  },
  roleBadge: {
    backgroundColor: 'rgba(59, 130, 246, 0.1)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    alignSelf: 'flex-start',
  },
  roleText: {
    fontSize: 11,
    color: '#3B82F6',
    fontWeight: '600',
  },
  // Cards
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
  },
  cardLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0F172A',
    marginBottom: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  // Stats
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#0F172A',
    flex: 1,
  },
  statTrend: {
    fontSize: 10,
    fontWeight: '600',
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    color: '#059669',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  // Menu
  menuSection: {
    fontSize: 12,
    fontWeight: '600',
    color: '#3B82F6',
    marginTop: 12,
    marginBottom: 4,
  },
  menuItem: {
    fontSize: 12,
    color: '#334155',
    marginBottom: 4,
  },
  // Notifications
  notificationItem: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  bullet: {
    color: '#64748B',
    marginRight: 8,
    fontSize: 12,
  },
  notificationText: {
    flex: 1,
    fontSize: 12,
    color: '#334155',
    lineHeight: 18,
  },
  // Meal status
  mealRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  mealLabel: {
    fontSize: 12,
    color: '#334155',
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  receivedBadge: {
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
  },
  notReceivedBadge: {
    backgroundColor: 'rgba(148, 163, 184, 0.1)',
  },
  receivedText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#059669',
  },
  notReceivedText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#64748B',
  },
  statusText: {
    fontSize: 12,
    color: '#334155',
    marginBottom: 8,
  },
  // History
  historyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  historyDate: {
    fontSize: 12,
    color: '#334155',
  },
  historyStatus: {
    fontSize: 12,
    fontWeight: '600',
    color: '#059669',
  },
  // Buttons
  smallButton: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: 'rgba(59, 130, 246, 0.1)',
  },
  smallButtonText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#1D4ED8',
  },
  primaryButton: {
    backgroundColor: '#3B82F6',
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
    marginTop: 12,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  secondaryButton: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  secondaryButtonText: {
    color: '#0F172A',
    fontSize: 12,
    fontWeight: '600',
  },
  // Tab Bar
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    height: 60,
    paddingBottom: 8,
    paddingTop: 8,
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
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
  // Login styles
  loginContainer: {
    flex: 1,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  loginCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 32,
    width: '100%',
    maxWidth: 400,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  loginTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#0F172A',
    marginBottom: 8,
    textAlign: 'center',
  },
  loginSubtitle: {
    fontSize: 18,
    color: '#3B82F6',
    marginBottom: 24,
    textAlign: 'center',
  },
  quickAccounts: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  quickAccountsTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 12,
  },
  accountItem: {
    marginBottom: 8,
  },
  accountRole: {
    fontSize: 14,
    fontWeight: '600',
    color: '#3B82F6',
    marginBottom: 4,
  },
  accountCredentials: {
    fontSize: 12,
    color: '#6B7280',
  },
  formTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#0F172A',
    marginBottom: 20,
  },
  inputContainer: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 14,
    color: '#0F172A',
    backgroundColor: '#FFFFFF',
  },
  loginButton: {
    backgroundColor: '#3B82F6',
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  loginButtonDisabled: {
    backgroundColor: '#D1D5DB',
  },
  loginButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});
