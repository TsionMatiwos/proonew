import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image } from 'react-native';
import { Feather as Icon } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { StudentHeader } from '../components/StudentHeader';

export const ProfileScreen = ({ navigation }) => {
  const { user, logout } = useAuth();
  const { L } = useLanguage();
  const { colors, isDark } = useTheme();

  const ProfileItem = ({ icon, label, value, color }) => (
    <View style={styles.item}>
      <View style={[styles.iconContainer, { backgroundColor: color || 'rgba(59, 130, 246, 0.1)' }]}>
        <Icon name={icon} size={18} color={color ? '#fff' : '#3B82F6'} />
      </View>
      <View style={styles.itemText}>
        <Text style={styles.itemLabel}>{label}</Text>
        <Text style={[styles.itemValue, { color: colors.text }]}>{value}</Text>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <StudentHeader title={L("My Profile", "የእኔ መገለጫ")} navigation={navigation} />
      <ScrollView contentContainerStyle={styles.content}>
        {/* Profile Card */}
        <View style={styles.profileCard}>
          <View style={styles.avatarContainer}>
            <View style={styles.avatar}>
              <Icon name="user" size={40} color="#fff" />
            </View>
            <TouchableOpacity style={styles.editBadge}>
              <Icon name="edit-2" size={12} color="#fff" />
            </TouchableOpacity>
          </View>
          <Text style={[styles.userName, { color: colors.text }]}>{user?.name || 'Student Name'}</Text>
          <Text style={styles.userRole}>{L("Student", "ተማሪ")} • Bahir Dar University</Text>
        </View>

        {/* Info List */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{L("Account Information", "የመለያ መረጃ")}</Text>
          <View style={styles.card}>
            <ProfileItem icon="hash" label={L("Student ID", "የተማሪ መታወቂያ")} value="BDU/123456" />
            <ProfileItem icon="mail" label={L("Email Address", "ኢሜይል አድራሻ")} value={user?.email || 'student@bdu.edu'} />
            <ProfileItem icon="shield" label={L("Account Role", "የመለያ ሚና")} value={L("Student", "ተማሪ")} />
            <ProfileItem icon="map-pin" label={L("Campus", "ካምፓስ")} value="Peda Campus" />
          </View>
        </View>

        {/* Settings List */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{L("Settings & Security", "ቅንብሮች እና ደህንነት")}</Text>
          <View style={styles.card}>
            <TouchableOpacity style={styles.settingItem}>
              <View style={styles.settingLeft}>
                <Icon name="lock" size={18} color="#64748B" />
                <Text style={[styles.settingText, { color: colors.text }]}>{L("Change Password", "የይለፍ ቃል ቀይር")}</Text>
              </View>
              <Icon name="chevron-right" size={18} color="#94A3B8" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.settingItem}>
              <View style={styles.settingLeft}>
                <Icon name="bell" size={18} color="#64748B" />
                <Text style={[styles.settingText, { color: colors.text }]}>{L("Notification Settings", "የማሳወቂያ ቅንብሮች")}</Text>
              </View>
              <Icon name="chevron-right" size={18} color="#94A3B8" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Logout */}
        <TouchableOpacity style={styles.logoutButton} onPress={logout}>
          <Icon name="log-out" size={18} color="#EF4444" />
          <Text style={styles.logoutText}>{L("Sign Out", "መውጣት")}</Text>
        </TouchableOpacity>

        <Text style={styles.versionText}>Version 2.0.1 (Stable)</Text>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F1F5F9',
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  profileCard: {
    alignItems: 'center',
    marginBottom: 24,
    marginTop: 8,
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: 16,
  },
  avatar: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: '#3B82F6',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 4,
    borderColor: '#fff',
  },
  editBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: '#10B981',
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#fff',
  },
  userName: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  userRole: {
    fontSize: 14,
    color: '#64748B',
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#64748B',
    marginBottom: 10,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginLeft: 4,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  iconContainer: {
    width: 36,
    height: 36,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  itemText: {
    flex: 1,
  },
  itemLabel: {
    fontSize: 11,
    color: '#94A3B8',
    marginBottom: 2,
  },
  itemValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  settingItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  settingText: {
    fontSize: 14,
    fontWeight: '500',
  },
  logoutButton: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FEF2F2',
    paddingVertical: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FECACA',
    marginTop: 8,
  },
  logoutText: {
    color: '#EF4444',
    fontSize: 15,
    fontWeight: 'bold',
  },
  versionText: {
    textAlign: 'center',
    marginTop: 32,
    fontSize: 11,
    color: '#94A3B8',
  },
});
