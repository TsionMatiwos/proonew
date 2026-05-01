import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

export const StatCard = ({ label, value, trend }) => {
  const styles = StyleSheet.create({
    container: {
      backgroundColor: '#F9FAFB',
      borderRadius: 16,
      padding: 20,
      marginBottom: 16,
      borderWidth: 1,
      borderColor: '#E5E7EB',
      borderLeftWidth: 4,
      borderLeftColor: '#3B82F6',
    },
    label: {
      fontSize: 12,
      fontWeight: '600',
      color: '#6B7280',
      textTransform: 'uppercase',
      letterSpacing: 1,
      marginBottom: 8,
    },
    valueContainer: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-end',
    },
    value: {
      fontSize: 28,
      fontWeight: 'bold',
      color: '#111827',
      flex: 1,
    },
    trend: {
      fontSize: 11,
      fontWeight: '600',
      backgroundColor: '#10B98120',
      color: '#10B981',
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 12,
      overflow: 'hidden',
    },
  });

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.valueContainer}>
        <Text style={styles.value}>{value}</Text>
        {trend && <Text style={styles.trend}>{trend}</Text>}
      </View>
    </View>
  );
};
