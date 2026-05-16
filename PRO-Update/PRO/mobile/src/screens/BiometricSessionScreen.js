import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { StudentHeader } from '../components/StudentHeader';
import api from '../services/api';

export const BiometricSessionScreen = ({ route, navigation }) => {
  const { sessionId } = route.params || {};
  const { lang, L } = useLanguage();
  const { colors, isDark } = useTheme();

  const [loading, setLoading] = useState(false);
  const [statusLoading, setStatusLoading] = useState(true);
  const [error, setError] = useState('');
  const [session, setSession] = useState(null);
  const [approved, setApproved] = useState(false);

  const statusLabel = useMemo(() => {
    if (!session) return '';
    if (session.status === 'verified') return L('Verified', 'ተረጋግጧል');
    if (session.status === 'expired') return L('Expired', 'ጊዜው አልፏል');
    return L('Pending', 'በመጠባበቅ ላይ');
  }, [session, lang]);

  const loadStatus = async (silent = false) => {
    if (!sessionId) return;
    try {
      if (!silent) setStatusLoading(true);
      const res = await api.get(`/biometric/session/${sessionId}/status`);
      setSession(res.data);
      if (res.data?.status === 'verified') setApproved(true);
      setError('');
    } catch (err) {
      setError(L('Failed to load verification session.', 'የማረጋገጫ ሴሽን መጫን አልተሳካም።'));
    } finally {
      if (!silent) setStatusLoading(false);
    }
  };

  useEffect(() => {
    loadStatus();
  }, [sessionId]);

  useEffect(() => {
    if (!session || session.status !== 'pending') return undefined;
    const id = setInterval(() => loadStatus(true), 2500);
    return () => clearInterval(id);
  }, [session?.status, sessionId]);

  const handleApprove = async () => {
    setLoading(true);
    setError('');
    try {
      // In a real app, we would trigger local biometrics here (FaceID/Fingerprint)
      // For now we simulate the approval
      await api.post(`/biometric/session/${sessionId}/approve`, {
        deviceBiometricUsed: true,
      });
      setApproved(true);
      await loadStatus(true);
      Alert.alert(L('Success', 'ተሳክቷል'), L('Verification approved successfully!', 'ማረጋገጫው በተሳካ ሁኔታ ጸድቋል!'));
    } catch (err) {
      setError(L('Failed to approve verification session.', 'የማረጋገጫ ሴሽን ማፅደቅ አልተሳካም።'));
    } finally {
      setLoading(false);
    }
  };

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    content: {
      padding: 20,
    },
    card: {
      backgroundColor: colors.card,
      borderRadius: 16,
      padding: 20,
      marginBottom: 20,
      borderWidth: 1,
      borderColor: colors.border,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.1,
      shadowRadius: 4,
      elevation: 3,
    },
    title: {
      fontSize: 18,
      fontWeight: 'bold',
      color: colors.text,
      marginBottom: 16,
    },
    infoRow: {
      flexDirection: 'row',
      marginBottom: 12,
    },
    infoLabel: {
      fontSize: 14,
      fontWeight: 'bold',
      color: colors.text,
      width: 100,
    },
    infoValue: {
      fontSize: 14,
      color: colors.textSecondary,
      flex: 1,
    },
    errorCard: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: isDark ? 'rgba(239, 68, 68, 0.1)' : '#FEF2F2',
      padding: 16,
      borderRadius: 12,
      marginBottom: 20,
      borderWidth: 1,
      borderColor: '#FCA5A5',
    },
    errorText: {
      color: '#B91C1C',
      fontSize: 14,
      marginLeft: 10,
      flex: 1,
    },
    successCard: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: isDark ? 'rgba(16, 185, 129, 0.1)' : '#ECFDF5',
      padding: 16,
      borderRadius: 12,
      marginBottom: 20,
      borderWidth: 1,
      borderColor: '#6EE7B7',
    },
    successText: {
      color: '#059669',
      fontSize: 14,
      marginLeft: 10,
      flex: 1,
    },
    expiredCard: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: isDark ? 'rgba(245, 158, 11, 0.1)' : '#FFFBEB',
      padding: 16,
      borderRadius: 12,
      marginBottom: 20,
      borderWidth: 1,
      borderColor: '#FCD34D',
    },
    expiredText: {
      color: '#B45309',
      fontSize: 14,
      marginLeft: 10,
      flex: 1,
    },
    button: {
      backgroundColor: '#3B82F6',
      borderRadius: 12,
      paddingVertical: 16,
      alignItems: 'center',
      justifyContent: 'center',
      flexDirection: 'row',
    },
    buttonDisabled: {
      opacity: 0.7,
    },
    buttonText: {
      color: '#FFFFFF',
      fontSize: 16,
      fontWeight: 'bold',
      marginLeft: 10,
    },
  });

  return (
    <View style={styles.container}>
      <StudentHeader title={L('Biometric Session', 'የባዮሜትሪክ ሴሽን')} navigation={navigation} />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.card}>
          <Text style={styles.title}>{L('Phone Approval', 'የስልክ ማፅደቅ')}</Text>
          {statusLoading ? (
            <ActivityIndicator color="#3B82F6" />
          ) : (
            <>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>{L('Status:', 'ሁኔታ:')}</Text>
                <Text style={styles.infoValue}>{statusLabel}</Text>
              </View>
              {session?.student && (
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>{L('Student:', 'ተማሪ:')}</Text>
                  <Text style={styles.infoValue}>{session.student.name} ({session.student.studentId})</Text>
                </View>
              )}
              {session?.mealType && (
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>{L('Meal:', 'ምግብ:')}</Text>
                  <Text style={styles.infoValue}>{session.mealType}</Text>
                </View>
              )}
            </>
          )}
        </View>

        {error ? (
          <View style={styles.errorCard}>
            <Ionicons name="alert-circle" size={20} color="#B91C1C" />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        {session?.status === 'verified' || approved ? (
          <View style={styles.successCard}>
            <Ionicons name="checkmark-circle" size={20} color="#059669" />
            <Text style={styles.successText}>
              {L('Approved. Staff screen will update automatically.', 'ፀድቋል። የሰራተኛው ማያ ገጽ በራሱ ይዘምናል።')}
            </Text>
          </View>
        ) : session?.status === 'expired' ? (
          <View style={styles.expiredCard}>
            <Ionicons name="time" size={20} color="#B45309" />
            <Text style={styles.expiredText}>
              {L('Session expired. Ask staff to generate a new QR.', 'ሴሽኑ ጊዜው አልፏል። አዲስ QR እንዲፈጠር ይጠይቁ።')}
            </Text>
          </View>
        ) : (
          <TouchableOpacity
            style={[styles.button, (loading || !session) && styles.buttonDisabled]}
            onPress={handleApprove}
            disabled={loading || !session}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <>
                <Ionicons name="finger-print" size={20} color="#FFFFFF" />
                <Text style={styles.buttonText}>
                  {L('Approve Verification', 'ማረጋገጫ አፅድቅ')}
                </Text>
              </>
            )}
          </TouchableOpacity>
        )}
      </ScrollView>
    </View>
  );
};
