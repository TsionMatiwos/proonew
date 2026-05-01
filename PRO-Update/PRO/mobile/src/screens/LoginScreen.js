import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';

export const LoginScreen = ({ navigation }) => {
  const [email, setEmail] = useState('you@bdu.edu');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const { t, L, lang, toggle } = useLanguage();
  const { colors } = useTheme();

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert(L('Error', 'ስህተት'), L('Please fill all fields', 'እባክዎ ሁሉንም መረጃ ያስገቡ'));
      return;
    }

    setLoading(true);
    try {
      console.log('Starting login...');
      const result = await login({ email, password });
      console.log('Login result:', result);

      if (result.success) {
        Alert.alert(
          L('Success', 'ተሳክቷል'),
          L('Login successful! Redirecting to dashboard...', 'መግቢያ ተሳክቷል! ወደ ዳሽቦርድ በማስተላለፍ ላይ...'),
          [{ text: L('OK', 'እሺ') }]
        );
      } else {
        Alert.alert(L('Login Failed', 'መግቢያ አልተሳካም'), result.error || L('Unknown error', 'ያልታወቀ ስህተት'));
      }
    } catch (error) {
      console.error('Login error:', error);
      Alert.alert(
        L('Error', 'ስህተት'),
        error.message || L('Something went wrong', 'ስህተት ተፈጥሯል')
      );
    } finally {
      setLoading(false);
    }
  };

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: '#FFFFFF',
    },
    scrollContainer: {
      flexGrow: 1,
      paddingHorizontal: 24,
      paddingVertical: 32,
    },
    header: {
      marginBottom: 32,
    },
    languageToggleHeader: {
      alignItems: 'flex-end',
      marginBottom: 16,
    },
    languageButton: {
      borderWidth: 1,
      borderColor: '#E5E7EB',
      borderRadius: 8,
      paddingHorizontal: 12,
      paddingVertical: 6,
    },
    languageButtonText: {
      fontSize: 12,
      color: '#374151',
      fontWeight: '600',
    },
    title: {
      fontSize: 28,
      fontWeight: 'bold',
      color: '#111827',
      marginBottom: 8,
    },
    subtitle: {
      fontSize: 18,
      color: '#3B82F6',
      marginBottom: 24,
    },
    quickAccounts: {
      backgroundColor: '#F9FAFB',
      borderRadius: 16,
      padding: 16,
      marginBottom: 24,
      borderWidth: 1,
      borderColor: '#E5E7EB',
    },
    quickAccountsTitle: {
      fontSize: 14,
      fontWeight: '600',
      color: '#111827',
      marginBottom: 12,
    },
    accountItem: {
      marginBottom: 12,
      paddingBottom: 12,
      borderBottomWidth: 1,
      borderBottomColor: '#E5E7EB',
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
    form: {
      backgroundColor: '#F9FAFB',
      borderRadius: 16,
      padding: 24,
      marginBottom: 24,
      borderWidth: 1,
      borderColor: '#E5E7EB',
    },
    formTitle: {
      fontSize: 18,
      fontWeight: 'bold',
      color: '#111827',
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
      color: '#111827',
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

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <View style={styles.header}>
          <View style={styles.languageToggleHeader}>
            <TouchableOpacity style={styles.languageButton} onPress={toggle}>
              <Text style={styles.languageButtonText}>
                {lang === 'am' ? 'EN' : 'አማ'}
              </Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.title}>Bahir Dar University</Text>
          <Text style={styles.subtitle}>University Cafe Management</Text>
        </View>

        <View style={styles.quickAccounts}>
          <Text style={styles.quickAccountsTitle}>
            {L('Quick test accounts', 'ፈጣን ፈተና መለያዎች')}
          </Text>
          <View style={styles.accountItem}>
            <Text style={styles.accountRole}>{L('Student', 'ተማሪ')}</Text>
            <Text style={styles.accountCredentials}>student@bdu.edu / Student@123</Text>
          </View>
        </View>

        <View style={styles.form}>
          <Text style={styles.formTitle}>{L('Sign in', 'መግቢያ')}</Text>
          <View style={styles.inputContainer}>
            <Text style={styles.label}>
              {L('Email', 'ኢሜይል')}
            </Text>
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              placeholder={L('Enter your email', 'ኢሜይልዎን ያስገቡ')}
              placeholderTextColor={colors.textSecondary}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
            />
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.label}>
              {L('Password', 'የይለፍ ቃል')}
            </Text>
            <TextInput
              style={styles.input}
              value={password}
              onChangeText={setPassword}
              placeholder={L('Enter your password', 'የይለፍ ቃልዎን ያስገቡ')}
              placeholderTextColor={colors.textSecondary}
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
              <Text style={styles.loginButtonText}>
                {L('Sign in', 'መግቢያ')}
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};
