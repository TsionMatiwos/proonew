import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  ScrollView,
  Animated,
  Platform,
  Dimensions,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { StudentHeader } from '../components/StudentHeader';
import api from '../services/api';

// Dynamic imports for camera (web-safe)
let CameraView = null;
let useCameraPermissions = null;

if (Platform?.OS !== 'web') {
  try {
    const camera = require('expo-camera');
    CameraView = camera.CameraView;
    useCameraPermissions = camera.useCameraPermissions;
  } catch (e) {
    console.warn('Camera module not available:', e.message);
  }
}

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const IS_TABLET = SCREEN_WIDTH >= 768;

// Fallback permissions for web
const useFallbackPermissions = () => {
  const [permission, setPermission] = useState({ granted: true });

  const requestPermission = async () => {
    setPermission({ granted: true });
    return { granted: true };
  };

  return [permission, requestPermission];
};

export const FaceRegisterScreen = ({ navigation }) => {
  const { t, L } = useLanguage();
  const { colors } = useTheme();

  const usePermissionsHook = useCameraPermissions || useFallbackPermissions;
  const [permission, requestPermission] = usePermissionsHook();

  const [isCapturing, setIsCapturing] = useState(false);
  const [capturedImages, setCapturedImages] = useState([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [hasFaceEmbedding, setHasFaceEmbedding] = useState(false);
  const [registrationProgress, setRegistrationProgress] = useState(0);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const [isCameraReady, setIsCameraReady] = useState(false);
  const [isWebPlatform, setIsWebPlatform] = useState(false);
  const [faceDetected, setFaceDetected] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);

  const cameraRef = useRef(null);
  const [pulseAnim] = useState(new Animated.Value(1));

  // Fix platform detection
  useEffect(() => {
    setIsWebPlatform(Platform.OS === 'web');
  }, []);

  // Pulse animation
  useEffect(() => {
    if (isStreaming) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.2,
            duration: 1000,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 1000,
            useNativeDriver: true,
          }),
        ])
      ).start();
    } else {
      pulseAnim.setValue(1);
    }
  }, [isStreaming]);

  // Fake face detection (demo logic)
  useEffect(() => {
    if (isCameraReady && !isWebPlatform) {
      setIsStreaming(true);

      const interval = setInterval(() => {
        setFaceDetected(Math.random() > 0.3);
      }, 1000);

      return () => clearInterval(interval);
    }
  }, [isCameraReady, isWebPlatform]);

  // Permission request
  useEffect(() => {
    if (permission && !permission.granted) {
      requestPermission();
    }
  }, [permission]);

  // Check if user already registered face
  const checkFaceEmbedding = async () => {
    try {
      const res = await api.get('/student/profile');
      setHasFaceEmbedding(Boolean(res.data?.hasFaceEmbedding));
    } catch (err) {
      console.log(err);
    }
  };

  useEffect(() => {
    if (typeof window !== 'undefined') {
      checkFaceEmbedding();
    }
  }, []);

  // ---------------- CAPTURE ----------------
  const captureImage = async () => {
    if (!cameraRef.current) {
      Alert.alert('Error', 'Camera not ready');
      return;
    }

    setIsCapturing(true);

    try {
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.8,
        base64: true,
      });

      setCapturedImages(prev => {
        const updated = [...prev, photo.base64];

        // FIX: use updated state instead of stale state
        if (updated.length >= 3) {
          setTimeout(() => submitFaceData(updated), 300);
        }

        return updated;
      });
    } catch (error) {
      console.log(error);
      Alert.alert('Error', 'Failed to capture image');
    } finally {
      setIsCapturing(false);
    }
  };

  // ---------------- SUBMIT ----------------
  const submitFaceData = async (images) => {
    setIsProcessing(true);
    setError('');
    setSuccess(false);
    setRegistrationProgress(0);

    try {
      for (let i = 0; i <= 100; i += 20) {
        setRegistrationProgress(i);
        await new Promise(res => setTimeout(res, 150));
      }

      const response = await api.post('/student/face-register', {
        images,
      });

      if (response.data.success) {
        setSuccess(true);
        setHasFaceEmbedding(true);

        setTimeout(() => {
          Alert.alert(
            'Success',
            'Face registration completed successfully',
            [{ text: 'OK', onPress: () => navigation.goBack() }]
          );
        }, 1500);
      } else {
        throw new Error('Registration failed');
      }
    } catch (error) {
      setError(error.message || 'Face registration failed');
    } finally {
      setIsProcessing(false);
      setRegistrationProgress(0);
    }
  };

  // ---------------- RESET ----------------
  const resetCapture = () => {
    setCapturedImages([]);
    setSuccess(false);
    setError('');
  };

  // ---------------- WEB VIEW ----------------
  if (isWebPlatform) {
    return (
      <View style={styles.container}>
        <StudentHeader title="Face Registration" navigation={navigation} />

        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.title}>Face Registration</Text>

          <View style={styles.card}>
            <Text>
              Camera not available in web browser. Please use mobile app.
            </Text>
          </View>
        </ScrollView>
      </View>
    );
  }

  // ---------------- MAIN UI ----------------
  return (
    <View style={styles.container}>
      <StudentHeader title="Face Registration" navigation={navigation} />

      <ScrollView contentContainerStyle={styles.content}>

        {/* CAMERA */}
        <View style={styles.card}>
          <View style={styles.cameraBox}>
            {CameraView ? (
              <CameraView
                ref={cameraRef}
                style={{ flex: 1 }}
                facing="front"
                onCameraReady={() => setIsCameraReady(true)}
              />
            ) : (
              <Text>Camera not available</Text>
            )}
          </View>

          {/* FACE STATUS */}
          <Text>
            {faceDetected ? 'Face detected' : 'No face detected'}
          </Text>
        </View>

        {/* PROGRESS */}
        {isProcessing && (
          <View>
            <Text>Registering... {registrationProgress}%</Text>
          </View>
        )}

        {/* ERROR */}
        {error ? <Text style={{ color: 'red' }}>{error}</Text> : null}

        {/* SUCCESS */}
        {success ? (
          <Text style={{ color: 'green' }}>Success!</Text>
        ) : null}

        {/* BUTTON */}
        <TouchableOpacity
          style={styles.button}
          onPress={captureImage}
          disabled={isProcessing}
        >
          <Text style={{ color: '#fff' }}>Capture Face</Text>
        </TouchableOpacity>

        {hasFaceEmbedding && (
          <TouchableOpacity onPress={resetCapture}>
            <Text>Register Again</Text>
          </TouchableOpacity>
        )}

      </ScrollView>
    </View>
  );
};

// ---------------- STYLES ----------------
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F1F5F9',
  },
  content: {
    padding: 16,
  },
  card: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  cameraBox: {
    height: 300,
    backgroundColor: '#000',
    borderRadius: 12,
    overflow: 'hidden',
  },
  button: {
    backgroundColor: '#3B82F6',
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 12,
  },
});