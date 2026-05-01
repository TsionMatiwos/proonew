import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { Platform } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { AuthProvider } from './src/context/AuthContext';
import { LanguageProvider } from './src/context/LanguageContext';
import { ThemeProvider } from './src/context/ThemeContext';
import { AppNavigator } from './src/navigation/AppNavigator';
import AppWeb from './src/AppWeb';

// Web version uses simplified navigator to avoid iframe CORS issues
export default function App() {
  if (Platform.OS === 'web') {
    return (
      <ThemeProvider>
        <LanguageProvider>
          <AuthProvider>
            <AppWeb />
          </AuthProvider>
        </LanguageProvider>
      </ThemeProvider>
    );
  }

  // Native mobile uses React Navigation
  return (
    <ThemeProvider>
      <LanguageProvider>
        <AuthProvider>
          <NavigationContainer>
            <AppNavigator />
            <StatusBar style="auto" />
          </NavigationContainer>
        </AuthProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}
