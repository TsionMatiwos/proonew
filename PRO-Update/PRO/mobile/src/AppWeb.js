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
import { FaceRegisterScreen } from './screens/FaceRegisterScreen';

// Simple web app without React Navigation (avoids iframe issues)
export default function AppWeb() {
  const [currentScreen, setCurrentScreen] = useState('dashboard');
  const { user, login, logout, isAuthenticated, loading } = useAuth();
  const { t, L, lang, toggle } = useLanguage();
  const { isDark, toggleTheme, colors } = useTheme();
  const [refreshing, setRefreshing] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);

  // Login form state
  const [email, setEmail] = useState('student@bdu.edu');
  const [password, setPassword] = useState('Student@123');
  const [loginLoading, setLoginLoading] = useState(false);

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

    setLoginLoading(true);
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
        setLoginLoading(false);
      }
  };

  const handleBypass = async () => {
    setLoginLoading(true);
    await login({ email: 'student@bdu.edu', password: 'Student@123' });
    setLoginLoading(false);
  };

  const handleSignOut = async () => {
    await logout();
    // Reset to login state
    setEmail('student@bdu.edu');
    setPassword('Student@123');
  };

  const onRefresh = () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 1000);
  };

  // Login Screen Component
  const LoginScreen = () => {
    const { colors, isDark } = useTheme();
    return (
      <View style={[styles.loginContainer, { backgroundColor: colors.background }]}>
        <View style={[styles.loginCard, { backgroundColor: colors.card }]}>
          <View style={styles.loginToggles}>
            <TouchableOpacity style={[styles.loginIconButton, { borderColor: colors.border }]} onPress={toggle}>
              <Text style={[styles.loginLangText, { color: colors.text }]}>{lang === 'am' ? 'EN' : 'አማ'}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.loginIconButton, { borderColor: colors.border }]} onPress={toggleTheme}>
              <Ionicons name={isDark ? 'sunny' : 'moon'} size={18} color={colors.text} />
            </TouchableOpacity>
          </View>

          <Text style={[styles.loginTitle, { color: colors.text }]}>Bahir Dar University</Text>
          <Text style={styles.loginSubtitle}>University Cafe Management</Text>

          <View style={[styles.quickAccounts, { backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : '#F9FAFB', borderColor: colors.border }]}>
            <Text style={[styles.quickAccountsTitle, { color: colors.text }]}>
              {L('Quick test accounts', 'ፈጣን ፈተና መለያዎች')}
            </Text>
            <View style={styles.accountItem}>
              <Text style={styles.accountRole}>{L('Student', 'ተማሪ')}</Text>
              <Text style={[styles.accountCredentials, { color: colors.textSecondary }]}>student@bdu.edu / Student@123</Text>
            </View>
          </View>

          <Text style={[styles.formTitle, { color: colors.text }]}>{L('Sign in', 'መግቢያ')}</Text>

          <View style={styles.inputContainer}>
            <Text style={[styles.label, { color: colors.text }]}>{L('Email', 'ኢሜይል')}</Text>
            <TextInput
              style={[styles.input, { backgroundColor: colors.background, borderColor: colors.border, color: colors.text }]}
              value={email}
              onChangeText={setEmail}
              placeholder={L('Enter your email', 'ኢሜይልዎን ያስገቡ')}
              autoCapitalize="none"
              keyboardType="email-address"
            />
          </View>

          <View style={styles.inputContainer}>
            <Text style={[styles.label, { color: colors.text }]}>{L('Password', 'የይለፍ ቃል')}</Text>
            <TextInput
              style={[styles.input, { backgroundColor: colors.background, borderColor: colors.border, color: colors.text }]}
              value={password}
              onChangeText={setPassword}
              placeholder={L('Enter your password', 'የይለፍ ቃልዎን ያስገቡ')}
              secureTextEntry
              autoCapitalize="none"
            />
          </View>

           <TouchableOpacity
            style={[styles.loginButton, loginLoading && styles.loginButtonDisabled]}
            onPress={handleLogin}
            disabled={loginLoading}
          >
            {loginLoading ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <Text style={styles.loginButtonText}>{L('Sign in', 'መግቢያ')}</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.bypassButton}
            onPress={handleBypass}
            disabled={loginLoading}
          >
            <Text style={[styles.bypassButtonText, { color: colors.primary }]}>
              {L('Bypass Login (Demo Mode)', 'በዴሞ መግቢያ ይለፉ')}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  const TabButton = ({ name, icon, label }) => {
    const { colors } = useTheme();
    return (
      <TouchableOpacity
        style={[styles.tabButton, currentScreen === name && styles.activeTab]}
        onPress={() => setCurrentScreen(name)}
      >
        <Ionicons
          name={icon}
          size={22}
          color={currentScreen === name ? '#3B82F6' : colors.textSecondary}
        />
        <Text style={[styles.tabLabel, currentScreen === name && styles.activeTabLabel, { color: currentScreen === name ? '#3B82F6' : colors.textSecondary }]}>
          {label}
        </Text>
      </TouchableOpacity>
    );
  };

  // Dashboard Screen
  const DashboardScreen = () => {
    const { colors, isDark } = useTheme();
    return (
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Profile Card */}
        <View style={[styles.profileCard, { backgroundColor: colors.card }]}>
          <View style={styles.profileIcon}>
            <Ionicons name="person" size={28} color="#FFFFFF" />
          </View>
          <View style={styles.profileInfo}>
            <Text style={[styles.profileName, { color: colors.text }]}>{user?.name || L('Student', 'ተማሪ')}</Text>
            <Text style={[styles.profileEmail, { color: colors.textSecondary }]}>{user?.email || 'student@bdu.edu'}</Text>
            <View style={styles.roleBadge}>
              <Text style={styles.roleText}>{L('Student', 'ተማሪ')}</Text>
            </View>
          </View>
        </View>

        {/* Stats Cards */}
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <Text style={[styles.cardLabel, { color: colors.textSecondary }]}>{L('TODAY STATUS', 'የዛሬ ሁኔታ')}</Text>
          <View style={styles.statRow}>
            <Text style={[styles.statValue, { color: colors.text }]}>{L('Breakfast, Lunch received', 'ቁርስ፣ ምሳ ተቀብለዋል')}</Text>
            <Text style={styles.statTrend}>{L('Full attendance', 'ሙሉ መገኘት')}</Text>
          </View>
        </View>

        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <Text style={[styles.cardLabel, { color: colors.textSecondary }]}>{L('MEALS THIS WEEK', 'በዚህ ሳምንት')}</Text>
          <View style={styles.statRow}>
            <Text style={[styles.statValue, { color: colors.text }]}>12</Text>
            <Text style={styles.statTrend}>{L('Full attendance', 'ሙሉ መገኘት')}</Text>
          </View>
        </View>

        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <Text style={[styles.cardLabel, { color: colors.textSecondary }]}>{L('ACCOUNT STATUS', 'የመለያ ሁኔታ')}</Text>
          <View style={styles.statRow}>
            <Text style={[styles.statValue, { color: colors.text }]}>{L('Active', 'ንቁ')}</Text>
            <Text style={styles.statTrend}>{L('Cafe access enabled', 'ወደ ካፌ መግባት ተከፍቷል')}</Text>
          </View>
        </View>

        {/* Daily Menu */}
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>{L('Daily Menu', 'ዕለታዊ ምናሌ')}</Text>
          <Text style={[styles.menuItem, { color: colors.textSecondary }]}>{L('Breakfast: Chechebsa + Milk', 'ቁርስ: ቸቸብሳ + ወተት')}</Text>
          <Text style={[styles.menuItem, { color: colors.textSecondary }]}>{L('Lunch: Rice + Wot', 'ምሳ: ሩዝ + ዎት')}</Text>
          <Text style={[styles.menuItem, { color: colors.textSecondary }]}>{L('Dinner: Pasta + Sauce', 'እራት: ፓስታ + ሶስ')}</Text>
        </View>

        {/* Notifications */}
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <View style={styles.cardHeader}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>{L('Notifications', 'ማሳወቂያዎች')}</Text>
            <TouchableOpacity style={[styles.smallButton, { backgroundColor: isDark ? 'rgba(59, 130, 246, 0.2)' : 'rgba(59, 130, 246, 0.1)' }]} onPress={() => setCurrentScreen('mealStatus')}>
              <Text style={styles.smallButtonText}>{L('View Meal Status', 'የምግብ ሁኔታ')}</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.notificationItem}>
            <Text style={[styles.bullet, { color: colors.textSecondary }]}>•</Text>
            <Text style={[styles.notificationText, { color: colors.textSecondary }]}>{L('Your cafe access is active for this semester.', 'በዚህ ሴሜስተር ወደ ካፌ መግባትዎ ንቁ ነው።')}</Text>
          </View>
          <View style={styles.notificationItem}>
            <Text style={[styles.bullet, { color: colors.textSecondary }]}>•</Text>
            <Text style={[styles.notificationText, { color: colors.textSecondary }]}>{L('Peak lunch time is 12:00–12:45. Come earlier to avoid queue.', 'የምሳ ብዙ ተማሪዎች የሚመጡበት ሰዓት 12:00–12:45 ነው፤ ተራን ለመቀነስ በቀድሞ መመጣት ይመከራል።')}</Text>
          </View>
        </View>

        {/* Today's Meal Status */}
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>{L("Today's Meal Status", 'ዛሬ የምግብ ሁኔታ')}</Text>
          <View style={styles.mealRow}>
            <Text style={[styles.mealLabel, { color: colors.textSecondary }]}>{L('Breakfast:', 'ቁርስ:')}</Text>
            <View style={[styles.badge, styles.receivedBadge]}>
              <Text style={styles.receivedText}>{L('Received', 'ተቀብለዋል')}</Text>
            </View>
          </View>
          <View style={styles.mealRow}>
            <Text style={[styles.mealLabel, { color: colors.textSecondary }]}>{L('Lunch:', 'ምሳ:')}</Text>
            <View style={[styles.badge, styles.receivedBadge]}>
              <Text style={styles.receivedText}>{L('Received', 'ተቀብለዋል')}</Text>
            </View>
          </View>
          <View style={styles.mealRow}>
            <Text style={[styles.mealLabel, { color: colors.textSecondary }]}>{L('Dinner:', 'እራት:')}</Text>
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
  };

  // Meal Status Screen
  const MealStatusScreen = () => {
    const { colors } = useTheme();
    return (
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>{L('Current Day Status', 'የአሁኑ ቀን ሁኔታ')}</Text>
          <Text style={[styles.statusText, { color: colors.textSecondary }]}>{L('Breakfast: Received at 7:30 AM', 'ቁርስ：በ7:30 ሰዓት ተቀብለዋል')}</Text>
          <Text style={[styles.statusText, { color: colors.textSecondary }]}>{L('Lunch: Received at 12:15 PM', 'ምሳ：በ12:15 ሰዓት ተቀብለዋል')}</Text>
          <Text style={[styles.statusText, { color: colors.textSecondary }]}>{L('Dinner: Not yet received', 'እራት：አልተቀበሉም')}</Text>
        </View>
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>{L('This Week Summary', 'በዚህ ሳምንት ማጠቃለያ')}</Text>
          <Text style={[styles.statusText, { color: colors.textSecondary }]}>{L('Total meals: 12', 'ጠቅላላ ምግቦች፡ 12')}</Text>
          <Text style={[styles.statusText, { color: colors.textSecondary }]}>{L('Full attendance', 'ሙሉ መገኘት')}</Text>
        </View>
      </ScrollView>
    );
  };

  // Menu Screen
  const MenuScreen = () => {
    const { colors } = useTheme();
    return (
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>{L("Today's Menu", 'የዛሬ ምናሌ')}</Text>
          <Text style={styles.menuSection}>{L('Breakfast', 'ቁርስ')}</Text>
          <Text style={[styles.menuItem, { color: colors.textSecondary }]}>• {L('Chechebsa with honey', 'ቸቸብሳ በማር')}</Text>
          <Text style={[styles.menuItem, { color: colors.textSecondary }]}>• {L('Milk or tea', 'ወተት ወይም ሻይ')}</Text>

          <Text style={styles.menuSection}>{L('Lunch', 'ምሳ')}</Text>
          <Text style={[styles.menuItem, { color: colors.textSecondary }]}>• {L('Rice with Wot', 'ሩዝ ከዎት ጋር')}</Text>
          <Text style={[styles.menuItem, { color: colors.textSecondary }]}>• {L('Salad', 'ሰላጣ')}</Text>

          <Text style={styles.menuSection}>{L('Dinner', 'እራት')}</Text>
          <Text style={[styles.menuItem, { color: colors.textSecondary }]}>• {L('Pasta with sauce', 'ፓስታ ከሶስ ጋር')}</Text>
          <Text style={[styles.menuItem, { color: colors.textSecondary }]}>• {L('Bread', 'ዳቦ')}</Text>
        </View>
      </ScrollView>
    );
  };

  // History Screen
  const HistoryScreen = () => {
    const { colors } = useTheme();
    return (
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>{L('Meal History', 'የምግብ ታሪክ')}</Text>
          <View style={[styles.historyRow, { borderBottomColor: colors.border }]}>
            <Text style={[styles.historyDate, { color: colors.textSecondary }]}>{L('Today', 'ዛሬ')}</Text>
            <Text style={styles.historyStatus}>{L('2/3 meals', '2/3 ምግቦች')}</Text>
          </View>
          <View style={[styles.historyRow, { borderBottomColor: colors.border }]}>
            <Text style={[styles.historyDate, { color: colors.textSecondary }]}>{L('Yesterday', 'ትላንት')}</Text>
            <Text style={styles.historyStatus}>{L('3/3 meals', '3/3 ምግቦች')}</Text>
          </View>
          <View style={[styles.historyRow, { borderBottomColor: colors.border }]}>
            <Text style={[styles.historyDate, { color: colors.textSecondary }]}>{L('2 days ago', 'ከ2 ቀኖች በፊት')}</Text>
            <Text style={styles.historyStatus}>{L('3/3 meals', '3/3 ምግቦች')}</Text>
          </View>
          <View style={[styles.historyRow, { borderBottomColor: colors.border }]}>
            <Text style={[styles.historyDate, { color: colors.textSecondary }]}>{L('3 days ago', 'ከ3 ቀኖች በፊት')}</Text>
            <Text style={styles.historyStatus}>{L('3/3 meals', '3/3 ምግቦች')}</Text>
          </View>
        </View>
        <TouchableOpacity style={[styles.secondaryButton, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.secondaryButtonText, { color: colors.text }]}>{L('Export as PDF', 'እንደ PDF ላክ')}</Text>
        </TouchableOpacity>
      </ScrollView>
    );
  };

  const renderScreen = () => {
    switch (currentScreen) {
      case 'dashboard': return <DashboardScreen />;
      case 'mealStatus': return <MealStatusScreen />;
      case 'menu': return <MenuScreen />;
      case 'history': return <HistoryScreen />;
      case 'faceRegister': return <FaceRegisterScreen navigation={{ navigate: setCurrentScreen }} />;
      default: return <DashboardScreen />;
    }
  };

  // Wait for AsyncStorage / localStorage hydration before login vs dashboard
  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F1F5F9' }}>
        <ActivityIndicator size="large" color="#3B82F6" />
      </View>
    );
  }

  // Show login screen if not authenticated
  if (!isAuthenticated) {
    return <LoginScreen />;
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: colors.header, borderBottomColor: colors.border }]}>
        <View style={styles.headerLeft}>
          <Text style={[styles.headerTitle, { color: colors.text }]}>BDU Cafe</Text>
          <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>{L('Student Dashboard', 'የተማሪ እይታ')}</Text>
        </View>
        <View style={styles.headerButtons}>
          <TouchableOpacity style={[styles.iconButton, { backgroundColor: colors.card, borderColor: colors.border }]} onPress={toggle}>
            <Text style={[styles.langText, { color: colors.text }]}>{lang === 'am' ? 'EN' : 'አማ'}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.iconButton, { backgroundColor: colors.card, borderColor: colors.border }]} onPress={toggleTheme}>
            <Ionicons name={isDark ? 'sunny' : 'moon'} size={16} color={colors.text} />
          </TouchableOpacity>
          <TouchableOpacity style={[styles.iconButton, styles.logoutButton, { backgroundColor: isDark ? 'rgba(220, 38, 38, 0.1)' : '#FEF2F2', borderColor: isDark ? 'rgba(220, 38, 38, 0.3)' : '#FECACA' }]} onPress={handleSignOut}>
            <Ionicons name="log-out" size={16} color="#DC2626" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Content */}
      <View style={styles.content}>
        {renderScreen()}
      </View>

      {/* Bottom Tab Bar */}
      <View style={[styles.tabBar, { backgroundColor: colors.header, borderTopColor: colors.border }]}>
        <TabButton name="dashboard" icon="home" label={L('Dashboard', 'ዳሽቦርድ')} />
        <TabButton name="mealStatus" icon="restaurant" label={L('Meal', 'ምግብ')} />
        <TabButton name="menu" icon="list" label={L('Menu', 'ምናሌ')} />
        <TabButton name="faceRegister" icon="camera" label={L('Face', 'ፊት')} />
        <TabButton name="history" icon="time" label={L('History', 'ታሪክ')} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    paddingTop: 40,
    borderBottomWidth: 1,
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
  },
  headerSubtitle: {
    fontSize: 12,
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
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoutButton: {
  },
  langText: {
    fontSize: 11,
    fontWeight: '600',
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
    marginBottom: 4,
  },
  profileEmail: {
    fontSize: 12,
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
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '600',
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
    marginBottom: 4,
  },
  // Notifications
  notificationItem: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  bullet: {
    marginRight: 8,
    fontSize: 12,
  },
  notificationText: {
    flex: 1,
    fontSize: 12,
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
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
    borderWidth: 1,
  },
  secondaryButtonText: {
    fontSize: 12,
    fontWeight: '600',
  },
  // Tab Bar
  tabBar: {
    flexDirection: 'row',
    borderTopWidth: 1,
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
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  loginCard: {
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
    marginBottom: 8,
    textAlign: 'center',
    marginTop: 16,
  },
  loginToggles: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
    marginBottom: 8,
  },
  loginIconButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loginLangText: {
    fontSize: 12,
    fontWeight: '600',
  },
  loginSubtitle: {
    fontSize: 18,
    color: '#3B82F6',
    marginBottom: 24,
    textAlign: 'center',
  },
  quickAccounts: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
    borderWidth: 1,
  },
  quickAccountsTitle: {
    fontSize: 14,
    fontWeight: '600',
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
  },
  formTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  inputContainer: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 14,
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
  bypassButton: {
    marginTop: 16,
    paddingVertical: 10,
    alignItems: 'center',
  },
  bypassButtonText: {
    fontSize: 14,
    fontWeight: '500',
    textDecorationLine: 'underline',
  },
});
