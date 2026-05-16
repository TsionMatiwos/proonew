import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  ScrollView,
  Platform,
} from 'react-native';

import { Feather as Icon, MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { StudentHeader } from '../components/StudentHeader';
import api from '../services/api';

// Dynamic imports for camera (web-safe)
let Camera = null;
let useCameraPermissions = null;
let FaceDetector = null;

if (Platform?.OS !== 'web') {
  try {
    const camera = require('expo-camera');
    Camera = camera.Camera;
    useCameraPermissions = camera.useCameraPermissions;
    FaceDetector = require('expo-face-detector');
  } catch (e) {
    console.warn('Camera or FaceDetector module not available:', e.message);
  }
}

// Fallback permissions for web
const useFallbackPermissions = () => {
  const [permission, setPermission] = useState({ granted: false });

  const requestPermission = async () => {
    return { granted: false };
  };

  return [permission, requestPermission];
};

export const FaceRegisterScreen = ({ navigation }) => {
  const { L } = useLanguage();
  const { colors, isDark } = useTheme();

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
  const [faceBounds, setFaceBounds] = useState(null);
  const [faceLandmarks, setFaceLandmarks] = useState([]);
  const [mouthDetected, setMouthDetected] = useState(false);
  const [modelsLoaded, setModelsLoaded] = useState(true);

  const cameraRef = useRef(null);

  // Fix platform detection
  useEffect(() => {
    setIsWebPlatform(Platform.OS === 'web');
  }, []);

  // Keep camera state in sync with readiness/permissions.
  useEffect(() => {
    if (isCameraReady && permission?.granted && !isWebPlatform) {
      setIsStreaming(true);
      return;
    }
    setIsStreaming(false);
    setFaceDetected(false);
    setFaceBounds(null);
    setFaceLandmarks([]);
  }, [isCameraReady, isWebPlatform, permission]);

  const handleFacesDetected = ({ faces }) => {
    if (!faces || faces.length === 0) {
      setFaceDetected(false);
      setFaceBounds(null);
      setFaceLandmarks([]);
      setMouthDetected(false);
      return;
    }

    const face = faces[0];
    setFaceDetected(true);
    setFaceBounds(face.bounds);

    if (face.landmarks) {
      const landmarkPoints = Object.values(face.landmarks).filter(Boolean);
      setFaceLandmarks(landmarkPoints);
      const hasMouth = Boolean(face.landmarks.leftMouthPosition && face.landmarks.rightMouthPosition && face.landmarks.bottomMouthPosition);
      setMouthDetected(hasMouth);
    } else {
      setFaceLandmarks([]);
      setMouthDetected(false);
    }
  };

  // Permission request
  useEffect(() => {
    if (permission && !permission.granted) {
      requestPermission();
    }
  }, [permission, requestPermission]);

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
    checkFaceEmbedding();
  }, []);

  // Capture Image
  const captureImage = async () => {
    if (!cameraRef.current) {
      Alert.alert(
        L('Error', 'ስህተት'),
        L('Camera not ready', 'ካሜራ ዝግጁ አይደለም')
      );
      return;
    }

    if (!faceDetected) {
      Alert.alert(
        L('No Face Detected', 'ፊት አልተገኘም'),
        L('Please ensure your face is clearly visible in the camera', 'እባክህ ፊትህን ከካሜራው ፊት ለፊት በግልጽ ያስቀምጥ')
      );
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
        if (updated.length >= 3) {
          setTimeout(() => submitFaceData(updated), 300);
        }
        return updated;
      });
    } catch (error) {
      console.log(error);
      setError(L('Failed to capture image', 'ምስል መያዝ አልተሳካም'));
    } finally {
      setIsCapturing(false);
    }
  };

  // Submit Face Data
  const submitFaceData = async (images) => {
    setIsProcessing(true);
    setError('');
    setSuccess(false);
    setRegistrationProgress(0);

    try {
      // Simulate progress
      for (let i = 0; i <= 100; i += 20) {
        setRegistrationProgress(i);
        await new Promise(res => setTimeout(res, 200));
      }

      const response = await api.post('/student/face-register', {
        images,
      });

      if (response.data.success) {
        setSuccess(true);
        setHasFaceEmbedding(true);

        setTimeout(() => {
          Alert.alert(
            L('Success', 'ተሳክቷል'),
            L('Face registration completed successfully! You can now use cafe services.', 'ፊት መመዝገብ በተሳካ ሁኔታ ተጨረሰ! አሁን የካፌ አገልግሎትን መጠቀም ትችላለህ።'),
            [{ text: L('OK', 'እሺ'), onPress: () => navigation.goBack() }]
          );
        }, 1500);
      } else {
        throw new Error(L('Registration failed', 'ምዝገባ ስህተት'));
      }
    } catch (error) {
      const msg =
        error?.response?.data?.message ||
        error?.message ||
        'Unable to complete registration.';
      setError(msg);
    } finally {
      setIsProcessing(false);
      setRegistrationProgress(0);
    }
  };

  // Reset Capture
  const resetCapture = () => {
    setCapturedImages([]);
    setSuccess(false);
    setError('');
  };

  // Handle Register Face
  const handleRegisterFace = () => {
    if (!faceDetected || !mouthDetected) {
      setError(L(
        'Please align your face with the camera, keep your mouth visible, and ensure clear lighting.',
        'እባክህ ፊትህን ከካሜራው ፊት ለፊት አስቀምጥ፣ አፍህን ግልጽ እንዲሆን እና ብርሃን ግልጽ እንዲሆን ያረጋግጡ።'
      ));
      return;
    }
    captureImage();
  };

  // Main Mobile View
  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StudentHeader
        title={L('Face Registration', 'ፊት መመዝገብ')}
        navigation={navigation}
      />

      <ScrollView contentContainerStyle={styles.content}>

        {/* CAMERA SECTION */}
        <View style={[styles.card, { backgroundColor: isDark ? '#1E293B' : '#fff' }]}>
          <View style={styles.cameraHeader}>
            <View style={styles.cameraTitle}>
              <Icon
                name="camera"
                size={20}
                color="#3B82F6"
                style={{ marginRight: 8 }}
              />
              <Text style={[styles.cardTitle, { color: isDark ? '#E2E8F0' : '#000' }]}>
                {L('Camera View', 'ካሜራ እይታ')}
              </Text>
            </View>
            <View
              style={[
                styles.statusBadge,
                { backgroundColor: isStreaming ? '#10B98140' : '#EF444440' }
              ]}
            >
              <View
                style={[
                  styles.statusDot,
                  { backgroundColor: isStreaming ? '#10B981' : '#EF4444' }
                ]}
              />
              <Text
                style={[
                  styles.statusText,
                  { color: isStreaming ? '#10B981' : '#EF4444' }
                ]}
              >
                {isStreaming ? L('Live', 'ቀጥታ') : L('Off', 'ጠፍቷል')}
              </Text>
            </View>
          </View>

          {/* CAMERA BOX */}
          <View style={styles.cameraBox}>
            {isWebPlatform ? (
              <View style={styles.cameraPlaceholder}>
                <Icon name="globe" size={48} color="#A0AEC0" />
                <Text style={styles.cameraPlaceholderText}>
                  {L('Camera preview is available in the mobile app.', 'የካሜራ ቅድመ እይታ በሞባይል መተግበሪያ ላይ ይሰራል።')}
                </Text>
              </View>
            ) : permission && !permission.granted ? (
              <View style={styles.cameraPlaceholder}>
                <Icon name="lock" size={48} color="#A0AEC0" />
                <Text style={styles.cameraPlaceholderText}>
                  {L('Camera permission is required.', 'የካሜራ ፍቃድ ያስፈልጋል።')}
                </Text>
                <TouchableOpacity style={styles.permissionButton} onPress={requestPermission}>
                  <Text style={styles.permissionButtonText}>
                    {L('Allow Camera', 'የካሜራ ፍቃድ ስጥ')}
                  </Text>
                </TouchableOpacity>
              </View>
            ) : Camera ? (
              <View style={styles.cameraContainer}>
                <Camera
                  ref={cameraRef}
                  style={styles.cameraPreview}
                  type={Camera.Constants.Type.front}
                  onCameraReady={() => setIsCameraReady(true)}
                  onFacesDetected={handleFacesDetected}
                  faceDetectorSettings={{
                    mode: FaceDetector.Constants.Mode.fast,
                    detectLandmarks: FaceDetector.Constants.Landmarks.all,
                    runClassifications: FaceDetector.Constants.Classifications.none,
                    minDetectionInterval: 100,
                    tracking: true,
                  }}
                />
                {faceBounds && (
                  <>
                    <View
                      style={[
                        styles.faceOverlay,
                        {
                          left: faceBounds.origin.x,
                          top: faceBounds.origin.y,
                          width: faceBounds.size.width,
                          height: faceBounds.size.height,
                        },
                      ]}
                    />
                    {/* Real-time Scanning Line Animation Simulation */}
                    <View style={styles.scanLine} />
                  </>
                )}
                {faceLandmarks.map((point, index) => (
                  <View
                    key={index}
                    style={[
                      styles.landmarkDot,
                      { left: point.x - 2, top: point.y - 2 },
                    ]}
                  />
                ))}
              </View>
            ) : (
              <View style={styles.cameraPlaceholder}>
                <Icon name="camera-off" size={48} color="#A0AEC0" />
                <Text style={{ color: '#A0AEC0', marginTop: 12 }}>
                  {L('Camera not available', 'ካሜራ አይኖርም')}
                </Text>
              </View>
            )}

            {/* FACE DETECTION INDICATOR */}
            <View style={styles.faceIndicator}>
              <LinearGradient
                colors={
                  faceDetected
                    ? ['#10B98160', '#10B981FF']
                    : ['#60A5FA60', '#60A5FAFF']
                }
                style={styles.indicatorBadge}
              >
                <Icon
                  name={faceDetected ? 'check-circle' : 'alert-circle'}
                  size={14}
                  color="#fff"
                />
                <Text style={styles.indicatorText}>
                  {faceDetected
                    ? mouthDetected
                      ? L('Face and mouth detected', 'ፊት እና አፍ ተገኝቷል')
                      : L('Face detected, show your mouth clearly', 'ፊት ተገኝቷል፣ አፍህን ግልጽ እንዲያየም ያረጋግጡ')
                    : L('Detecting face...', 'ፊት ያስገኛል...')}
                </Text>
              </LinearGradient>
            </View>
          </View>

          {/* PROGRESS BAR */}
          {isProcessing && (
            <View style={styles.progressSection}>
              <View style={styles.progressLabelRow}>
                <Text style={[styles.progressLabel, { color: isDark ? '#A0AEC0' : '#6B7280' }]}>
                  {L('Registering...', 'በማመዝገብ ላይ...')}
                </Text>
                <Text style={[styles.progressValue, { color: isDark ? '#E2E8F0' : '#000' }]}>
                  {registrationProgress}%
                </Text>
              </View>
              <View
                style={[
                  styles.progressBar,
                  { backgroundColor: isDark ? '#334155' : '#E2E8F0' }
                ]}
              >
                <LinearGradient
                  colors={['#3B82F6', '#8B5CF6']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={[
                    styles.progressFill,
                    { width: `${registrationProgress}%` }
                  ]}
                />
              </View>
            </View>
          )}
        </View>

        {/* INSTRUCTIONS SECTION */}
        <View style={[styles.card, { backgroundColor: isDark ? '#1E293B' : '#fff' }]}>
          <View style={styles.instructionHeader}>
            <Icon
              name="shield"
              size={20}
              color="#8B5CF6"
              style={{ marginRight: 8 }}
            />
            <Text style={[styles.cardTitle, { color: isDark ? '#E2E8F0' : '#000' }]}>
              {L('Instructions', 'መመሪያዎች')}
            </Text>
          </View>

          <View style={styles.instructionList}>
            {[
              L('Keep your face centered and clearly visible.', 'ፊትህን ከካሜራው ፊት ለፊት በግልጽ ያስቀምጥ።'),
              L('Ensure your face is well-lit.', 'ብርሃኑን ከፊትህ በትክክል ያረጋግጡ።'),
              L('Click the Face Registration button.', 'ፊት ምዝገባ የሚለውን ቁልፍ ይጫኑ።')
            ].map((instruction, index) => (
              <View key={index} style={styles.instructionItem}>
                <LinearGradient
                  colors={['#3B82F640', '#3B82F6FF']}
                  style={styles.instructionNumber}
                >
                  <Text style={styles.instructionNumberText}>{index + 1}</Text>
                </LinearGradient>
                <Text
                  style={[
                    styles.instructionText,
                    { color: isDark ? '#CBD5E1' : '#6B7280', flex: 1 }
                  ]}
                >
                  {instruction}
                </Text>
              </View>
            ))}
          </View>
        </View>

        {/* STATUS MESSAGES */}
        {hasFaceEmbedding && !success && (
          <View style={[styles.statusCard, styles.successCard]}>
            <Ionicons name="checkmark-circle" size={20} color="#10B981" />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.statusCardTitle}>
                {L('Your face is already registered.', 'ፊትህ ቀድሞውኑ ተመዝግቧል።')}
              </Text>
              <Text style={styles.statusCardSubtitle}>
                {L('Click below to register again.', 'አዲስ ፊት ለመመዝገብ ከዚህ በታች ያለውን ቁልፍ ይጫኑ።')}
              </Text>
            </View>
          </View>
        )}

        {error ? (
          <View style={[styles.statusCard, styles.errorCard]}>
            <Icon name="alert-circle" size={20} color="#EF4444" />
            <Text style={[styles.statusCardText, { marginLeft: 12, flex: 1 }]}>
              {error}
            </Text>
          </View>
        ) : null}

        {success ? (
          <View style={[styles.statusCard, styles.successCard]}>
            <Ionicons name="checkmark-circle" size={20} color="#10B981" />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.statusCardTitle}>
                {L('Face registered successfully!', 'ፊትህ በተሳካ ሁኔታ ተመዝግቧል!')}
              </Text>
              <Text style={styles.statusCardSubtitle}>
                {L('You can now use cafe services.', 'አሁን የካፌ አገልግሎትን መጠቀም ትችላለህ።')}
              </Text>
            </View>
          </View>
        ) : null}

        {/* ACTION BUTTONS */}
        <View style={styles.buttonGroup}>
          <TouchableOpacity
            style={[
              styles.primaryButton,
              (isProcessing || !modelsLoaded) && styles.buttonDisabled
            ]}
            onPress={handleRegisterFace}
            disabled={isProcessing || !modelsLoaded}
          >
            {isProcessing ? (
              <>
                <ActivityIndicator color="#fff" size={20} />
                <Text style={styles.buttonText}>
                  {L('Registering...', 'በማመዝገብ ላይ...')}
                </Text>
              </>
            ) : (
              <>
                <Icon name="camera" size={20} color="#fff" />
                <Text style={styles.buttonText}>
                  {L('Face Registration', 'ፊት ምዝገባ')}
                </Text>
              </>
            )}
          </TouchableOpacity>

          {/* Demo Bypass for Browser Testing */}
          <TouchableOpacity 
            style={{marginTop: 12, alignItems: 'center'}} 
            onPress={() => submitFaceData(['demo-image'])}
          >
            <Text style={{color: '#3B82F6', fontSize: 12, textDecorationLine: 'underline'}}>
              {L('Bypass Detection (Demo)', 'ዴሞ መግቢያ')}
            </Text>
          </TouchableOpacity>

          {hasFaceEmbedding && (
            <TouchableOpacity
              style={[styles.secondaryButton, isProcessing && styles.buttonDisabled]}
              onPress={resetCapture}
              disabled={isProcessing}
            >
              <Text
                style={[
                  styles.secondaryButtonText,
                  { color: isDark ? '#60A5FA' : '#3B82F6' }
                ]}
              >
                {L('Register Again', 'እንደገና ይጫኑ')}
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {/* LOADING STATUS */}
        {!modelsLoaded && (
          <View style={styles.loadingSection}>
            <LinearGradient
              colors={['#3B82F640', '#3B82F6FF']}
              style={styles.loadingBadge}
            >
              <Icon name="zap" size={16} color="#3B82F6" />
              <Text style={styles.loadingText}>
                {L('Loading models...', 'ሞዴሎችን በመጫን ላይ...')}
              </Text>
            </LinearGradient>
            <Text style={[styles.loadingSubtext, { color: isDark ? '#A0AEC0' : '#6B7280' }]}>
              {L('Internet is required on first load.', 'በመጀመሪያ ጊዜ በመጫን ላይ ኢንተርኔት ያስፈልጋል።')}
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
};


// Styles
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F1F5F9',
  },
  content: {
    padding: 16,
    paddingBottom: 32,
  },
  webMessage: {
    fontSize: 16,
    textAlign: 'center',
    color: '#6B7280',
  },

  // HEADER SECTION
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
    color: '#000',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
  },

  // CARD
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
  },

  // CAMERA SECTION
  cameraHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  cameraTitle: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 6,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },

  cameraBox: {
    height: 320,
    backgroundColor: '#000',
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 12,
    position: 'relative',
  },
  cameraContainer: {
    flex: 1,
    minHeight: 320,
    backgroundColor: '#000',
    borderRadius: 12,
    overflow: 'hidden',
    position: 'relative',
  },
  cameraPreview: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  faceOverlay: {
    position: 'absolute',
    borderWidth: 2,
    borderColor: '#3B82F6',
    borderRadius: 16,
  },
  scanLine: {
    position: 'absolute',
    width: '100%',
    height: 2,
    backgroundColor: '#3B82F6',
    opacity: 0.8,
    shadowColor: '#3B82F6',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 10,
    top: '50%', // Simulation - in a real app would use Animated
  },
  landmarkDot: {
    position: 'absolute',
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#10B981',
  },
  cameraPlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#1F2937',
    paddingHorizontal: 16,
    gap: 12,
  },
  cameraPlaceholderText: {
    color: '#A0AEC0',
    textAlign: 'center',
    fontSize: 14,
    lineHeight: 20,
  },
  permissionButton: {
    backgroundColor: '#3B82F6',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },
  permissionButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },

  // FACE INDICATOR
  faceIndicator: {
    position: 'absolute',
    top: 16,
    right: 16,
  },
  indicatorBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    gap: 6,
  },
  indicatorText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },

  // PROGRESS
  progressSection: {
    marginTop: 12,
  },
  progressLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  progressLabel: {
    fontSize: 12,
    color: '#6B7280',
  },
  progressValue: {
    fontSize: 12,
    fontWeight: '600',
    color: '#000',
  },
  progressBar: {
    height: 8,
    backgroundColor: '#E2E8F0',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },

  // INSTRUCTIONS
  instructionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  instructionList: {
    gap: 12,
  },
  instructionItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  instructionNumber: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 2,
  },
  instructionNumberText: {
    color: '#3B82F6',
    fontSize: 12,
    fontWeight: '600',
  },
  instructionText: {
    fontSize: 14,
    lineHeight: 20,
    flex: 1,
    color: '#6B7280',
  },

  // STATUS CARDS
  statusCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  successCard: {
    backgroundColor: '#10B98120',
    borderLeftWidth: 4,
    borderLeftColor: '#10B981',
  },
  errorCard: {
    backgroundColor: '#EF444420',
    borderLeftWidth: 4,
    borderLeftColor: '#EF4444',
  },
  statusCardTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#10B981',
    marginBottom: 2,
  },
  statusCardSubtitle: {
    fontSize: 12,
    color: '#059669',
  },
  statusCardText: {
    fontSize: 14,
    color: '#EF4444',
    fontWeight: '500',
  },

  // BUTTONS
  buttonGroup: {
    gap: 12,
    marginBottom: 16,
  },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: '#3B82F6',
    paddingVertical: 16,
    borderRadius: 12,
    marginBottom: 8,
  },
  secondaryButton: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  secondaryButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },

  // LOADING
  loadingSection: {
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
  },
  loadingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    gap: 8,
  },
  loadingText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#3B82F6',
  },
  loadingSubtext: {
    fontSize: 12,
    color: '#6B7280',
  },

  // TITLE
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  button: {
    backgroundColor: '#3B82F6',
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
});