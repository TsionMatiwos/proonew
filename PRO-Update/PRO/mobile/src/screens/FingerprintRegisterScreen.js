import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
  Alert,
} from 'react-native';
import { Feather as Icon, MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { StudentHeader } from '../components/StudentHeader';
import api from '../services/api';

export const FingerprintRegisterScreen = ({ navigation }) => {
  const { L } = useLanguage();
  const { colors, isDark } = useTheme();
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(1);

  const handleRegister = async () => {
    setLoading(true);
    // Simulation of fingerprint enrollment
    setTimeout(async () => {
      try {
        await api.post('/student/fingerprint-register', {
          template: 'mock-template-data',
        });
        setLoading(false);
        Alert.alert(
          L('Success', 'ተሳክቷል'),
          L('Fingerprint registered successfully!', 'የጣት አሻራ በተሳካ ሁኔታ ተመዝግቧል!'),
          [{ text: 'OK', onPress: () => navigation.goBack() }]
        );
      } catch (err) {
        setLoading(false);
        Alert.alert(L('Error', 'ስህተት'), L('Failed to register fingerprint.', 'የጣት አሻራ መመዝገብ አልተሳካም።'));
      }
    }, 1500);
  };

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    content: {
      padding: 16,
      paddingBottom: 40,
    },
    // Header (Matched to Face Register style)
    headerSection: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 24,
      gap: 16,
    },
    headerIcon: {
      width: 60,
      height: 60,
      borderRadius: 16,
      justifyContent: 'center',
      alignItems: 'center',
    },
    headerText: {
      flex: 1,
    },
    headerTitle: {
      fontSize: 22,
      fontWeight: '700',
      color: colors.text,
      marginBottom: 4,
    },
    headerSubtitle: {
      fontSize: 14,
      color: colors.textSecondary,
      lineHeight: 20,
    },
    // Main Card
    card: {
      backgroundColor: colors.card,
      borderRadius: 16,
      padding: 20,
      marginBottom: 16,
      borderWidth: 1,
      borderColor: colors.border,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.05,
      shadowRadius: 8,
      elevation: 2,
    },
    cardTitle: {
      fontSize: 16,
      fontWeight: '600',
      color: colors.text,
      marginBottom: 16,
    },
    fingerprintContainer: {
      height: 240,
      backgroundColor: isDark ? 'rgba(59, 130, 246, 0.05)' : '#F8FAFC',
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 20,
      borderWidth: 1,
      borderColor: colors.border,
      borderStyle: 'dashed',
    },
    fingerprintCircle: {
      width: 120,
      height: 120,
      borderRadius: 60,
      backgroundColor: isDark ? 'rgba(59, 130, 246, 0.1)' : '#EFF6FF',
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 2,
      borderColor: '#3B82F6',
    },
    // Instructions
    instructionItem: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 12,
    },
    instructionNumber: {
      width: 24,
      height: 24,
      borderRadius: 12,
      backgroundColor: '#3B82F6',
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 12,
    },
    instructionNumberText: {
      color: '#fff',
      fontSize: 12,
      fontWeight: 'bold',
    },
    instructionText: {
      fontSize: 14,
      color: colors.textSecondary,
      flex: 1,
    },
    // Actions
    button: {
      backgroundColor: '#3B82F6',
      borderRadius: 12,
      paddingVertical: 16,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 20,
    },
    buttonText: {
      color: '#FFFFFF',
      fontSize: 16,
      fontWeight: 'bold',
    },
  });

  return (
    <View style={styles.container}>
      <StudentHeader title={L('Fingerprint Register', 'የጣት አሻራ ምዝገባ')} navigation={navigation} />
      <ScrollView contentContainerStyle={styles.content}>

        {/* SCANNER VIEW */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>{L('Fingerprint Scanner', 'የጣት አሻራ ስካነር')}</Text>
          <View style={styles.fingerprintContainer}>
            <View style={styles.fingerprintCircle}>
              {loading ? (
                <ActivityIndicator size="large" color="#3B82F6" />
              ) : (
                <MaterialIcons name="fingerprint" size={60} color="#3B82F6" />
              )}
            </View>
            <Text style={{ marginTop: 16, color: colors.textSecondary, fontSize: 12 }}>
              {loading ? L('Scanning...', 'በመቃኘት ላይ...') : L('Place finger on sensor', 'ጣትዎን በሴንሰሩ ላይ ያድርጉ')}
            </Text>
          </View>
        </View>

        {/* INSTRUCTIONS */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>{L('Instructions', 'መመሪያዎች')}</Text>
          <View style={styles.instructionItem}>
            <View style={styles.instructionNumber}><Text style={styles.instructionNumberText}>1</Text></View>
            <Text style={styles.instructionText}>{L('Ensure your finger is clean and dry.', 'ጣትዎ ንጹህ እና ደረቅ መሆኑን ያረጋግጡ።')}</Text>
          </View>
          <View style={styles.instructionItem}>
            <View style={styles.instructionNumber}><Text style={styles.instructionNumberText}>2</Text></View>
            <Text style={styles.instructionText}>{L('Press firmly on your phone sensor.', 'በስልክዎ ሴንሰር ላይ አጥብቀው ይጫኑ።')}</Text>
          </View>
          <View style={styles.instructionItem}>
            <View style={styles.instructionNumber}><Text style={styles.instructionNumberText}>3</Text></View>
            <Text style={styles.instructionText}>{L('Wait for the scan to complete.', 'ስካኑ እስኪጠናቀቅ ይጠብቁ።')}</Text>
          </View>
        </View>

        <TouchableOpacity
          style={[styles.button, loading && { opacity: 0.7 }]}
          onPress={handleRegister}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.buttonText}>{L('Start Registration', 'ምዝገባ ጀምር')}</Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
};
