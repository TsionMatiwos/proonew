import React from 'react';
import { View, ActivityIndicator, Platform } from 'react-native';
import { Feather as Icon, MaterialIcons } from '@expo/vector-icons';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { LoginScreen } from '../screens/LoginScreen';
import { StudentDashboard } from '../screens/StudentDashboard';
import { MealStatusScreen } from '../screens/MealStatusScreen';
import { MenuScreen } from '../screens/MenuScreen';
import { HistoryScreen } from '../screens/HistoryScreen';
import { FaceRegisterScreen } from '../screens/FaceRegisterScreen';
import { FingerprintRegisterScreen } from '../screens/FingerprintRegisterScreen';
import { BiometricSessionScreen } from '../screens/BiometricSessionScreen';
import { NotificationsScreen } from '../screens/NotificationsScreen';
import { ProfileScreen } from '../screens/ProfileScreen';
import { SimpleNavigator } from './SimpleNavigator';

const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();

const StudentTabNavigator = () => {
  const { colors } = useTheme();

  return (
    <Tab.Navigator
      screenOptions={{
        tabBarActiveTintColor: '#3B82F6',
        tabBarInactiveTintColor: '#64748B',
        tabBarStyle: {
          backgroundColor: 'rgba(255, 255, 255, 0.95)',
          borderTopColor: '#E2E8F0',
          borderTopWidth: 1,
          height: 65,
          paddingBottom: 10,
          paddingTop: 8,
        },
        headerShown: false,
      }}
    >
      <Tab.Screen
        name="Dashboard"
        component={StudentDashboard}
        options={{
          tabBarLabel: 'Home',
          tabBarIcon: ({ color, size }) => (
            <Icon name="home" size={20} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="MealStatus"
        component={MealStatusScreen}
        options={{
          tabBarLabel: 'Status',
          tabBarIcon: ({ color, size }) => (
            <Icon name="coffee" size={20} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="FaceRegister"
        component={FaceRegisterScreen}
        options={{
          tabBarLabel: 'Face',
          tabBarIcon: ({ color, size }) => (
            <Icon name="camera" size={20} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="History"
        component={HistoryScreen}
        options={{
          tabBarLabel: 'History',
          tabBarIcon: ({ color, size }) => (
            <Icon name="clock" size={20} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          tabBarLabel: 'Profile',
          tabBarIcon: ({ color, size }) => (
            <Icon name="user" size={20} color={color} />
          ),
        }}
      />
    </Tab.Navigator>
  );
};

export const AppNavigator = () => {
  const { isAuthenticated, loading } = useAuth();

  // Use SimpleNavigator for web preview to avoid iframe navigation issues
  if (Platform.OS === 'web') {
    return <SimpleNavigator />;
  }

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F1F5F9' }}>
        <ActivityIndicator size="large" color="#3B82F6" />
      </View>
    );
  }

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {!isAuthenticated ? (
        <Stack.Screen name="Login" component={LoginScreen} />
      ) : (
        <>
          <Stack.Screen name="Main" component={StudentTabNavigator} />
          <Stack.Screen name="FingerprintRegister" component={FingerprintRegisterScreen} />
          <Stack.Screen name="BiometricSession" component={BiometricSessionScreen} />
          <Stack.Screen name="Notifications" component={NotificationsScreen} />
        </>
      )}
    </Stack.Navigator>
  );
};
