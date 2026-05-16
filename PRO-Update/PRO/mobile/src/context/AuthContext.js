import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api from '../services/api';
import { setSyncAuthToken } from '../authTokenStore';

const AuthContext = createContext();

// Storage helper that works on both web and native
const storage = {
  async getItem(key) {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        return window.localStorage.getItem(key);
      }
      return await AsyncStorage.getItem(key);
    } catch (error) {
      console.error('Storage getItem error:', error);
      return null;
    }
  },
  async setItem(key, value) {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(key, value);
      } else {
        await AsyncStorage.setItem(key, value);
      }
    } catch (error) {
      console.error('Storage setItem error:', error);
    }
  },
  async removeItem(key) {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem(key);
      } else {
        await AsyncStorage.removeItem(key);
      }
    } catch (error) {
      console.error('Storage removeItem error:', error);
    }
  },
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  // Real authentication with storage
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStoredAuth();
  }, []);

  const loadStoredAuth = async () => {
    try {
      const storedToken = await storage.getItem('token');
      const storedUser = await storage.getItem('user');

      if (storedToken && storedUser) {
        setSyncAuthToken(storedToken);
        setToken(storedToken);
        setUser(JSON.parse(storedUser));
      } else {
        setSyncAuthToken(null);
      }
    } catch (error) {
      console.error('Error loading stored auth:', error);
    } finally {
      setLoading(false);
    }
  };

  const login = async (credentials) => {
    try {
      const response = await api.post('/auth/login', credentials);
      const { token: newToken, user: userData } = response.data;

      await storage.setItem('token', newToken);
      await storage.setItem('user', JSON.stringify(userData));

      setSyncAuthToken(newToken);
      setToken(newToken);
      setUser(userData);

      return { success: true };
    } catch (error) {
      console.warn('API login failed, checking for mock credentials...', error.message);
      
      // Fallback for development/offline mode
      if (credentials.email === 'student@bdu.edu' && credentials.password === 'Student@123') {
        const mockUser = {
          id: 'mock-123',
          name: 'Demo Student',
          email: 'student@bdu.edu',
          role: 'student'
        };
        const mockToken = 'mock-token-123';

        await storage.setItem('token', mockToken);
        await storage.setItem('user', JSON.stringify(mockUser));

        setSyncAuthToken(mockToken);
        setToken(mockToken);
        setUser(mockUser);
        
        return { success: true, isMock: true };
      }

      const message =
        error?.response?.data?.message ||
        error?.message ||
        'Unable to reach the server. Check that the backend is running and EXPO_PUBLIC_API_URL points to your computer.';
      return { success: false, error: message };
    }
  };

  const logout = async () => {
    try {
      await storage.removeItem('token');
      await storage.removeItem('user');
      setSyncAuthToken(null);
      setToken(null);
      setUser(null);
    } catch (error) {
      console.error('Error during logout:', error);
    }
  };

  const value = {
    user,
    token,
    login,
    logout,
    loading,
    isAuthenticated: !!token,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
