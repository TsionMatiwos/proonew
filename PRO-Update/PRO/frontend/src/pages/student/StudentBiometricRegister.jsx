import React, { useEffect, useState } from "react";
import { Layout } from "../../components/Layout.jsx";
import { API } from "../../services/api.js";
import { FiCheckCircle, FiAlertCircle, FiRefreshCw, FiShield, FiZap } from "react-icons/fi";
import { MdFingerprint } from "react-icons/md";
import { useLanguage } from "../../context/LanguageContext.jsx";
import { getErrorMessage } from "../../utils/getErrorMessage.js";
import { useAuth } from "../../context/AuthContext.jsx";

const StudentBiometricRegister = () => {
  const { user } = useAuth();
  const { lang } = useLanguage();
  const L = (en, am) => (lang === "am" ? am : en);
  
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");
  const [hasBiometric, setHasBiometric] = useState(false);
  const [biometricStatus, setBiometricStatus] = useState({});
  const [useWebAuthn, setUseWebAuthn] = useState(true);
  const [isCapturing, setIsCapturing] = useState(false);
  const [captureProgress, setCaptureProgress] = useState(0);

  // Check if user already has biometric registered
  useEffect(() => {
    checkBiometricStatus();
    // Check if WebAuthn is supported
    if (!window.PublicKeyCredential) {
      setUseWebAuthn(false);
      setError(L("WebAuthn not supported on this device. Using simulation mode.", "WebAuthn በዚህ መሳሪያ ላይ አይደገፍም። ምድራዊ ሁነታን በመጠቀም ላይ።"));
    }
  }, []);

  const checkBiometricStatus = async () => {
    try {
      const res = await API.get("/biometric/status");
      setBiometricStatus(res.data);
      setHasBiometric(res.data.biometricRegistered);
    } catch (err) {
      console.error("Error checking biometric status:", err);
    }
  };

  // WebAuthn Registration using device biometric
  const registerWithWebAuthn = async () => {
    setLoading(true);
    setError("");

    try {
      // Step 1: Get challenge from server
      const challengeRes = await API.get("/biometric/register-challenge");
      const { options } = challengeRes.data;

      // Step 2: Convert challenge from base64url to ArrayBuffer
      const publicKeyOptions = {
        ...options,
        challenge: base64URLToBuffer(options.challenge),
        user: {
          ...options.user,
          id: base64URLToBuffer(options.user.id)
        }
      };

      // Step 3: Trigger device biometric prompt
      setIsCapturing(true);
      setCaptureProgress(50);
      
      const credential = await navigator.credentials.create({
        publicKey: publicKeyOptions
      });

      if (!credential) {
        throw new Error("Biometric registration cancelled");
      }

      setCaptureProgress(80);

      // Step 4: Send credential to server
      const credentialData = {
        id: credential.id,
        rawId: bufferToBase64URL(credential.rawId),
        type: credential.type,
        response: {
          clientDataJSON: bufferToBase64URL(credential.response.clientDataJSON),
          attestationObject: bufferToBase64URL(credential.response.attestationObject)
        }
      };

      const registerRes = await API.post("/biometric/register", {
        credential: credentialData
      });

      setSuccess(true);
      setHasBiometric(true);
      setBiometricStatus({
        biometricRegistered: true,
        biometricRegisteredAt: new Date()
      });

    } catch (err) {
      console.error("WebAuthn registration error:", err);
      if (err.name === "NotAllowedError") {
        setError(L("Biometric registration cancelled or denied by user.", "የባዮሜትሪክ ምዝገባ ተሰርዟል ወይም በተጠቃሚ ተደንገጓል።"));
      } else if (err.name === "NotSupportedError") {
        setError(L("Biometric not supported on this device.", "ባዮሜትሪክ በዚህ መሳሪያ ላይ አይደገፍም።"));
      } else {
        setError(getErrorMessage(err, L("Biometric registration failed", "የባዮሜትሪክ ምዝገባ አልተሳካም")));
      }
    } finally {
      setLoading(false);
      setIsCapturing(false);
      setCaptureProgress(0);
    }
  };

  // Mock simulation for demonstration
  const registerWithSimulation = async () => {
    setLoading(true);
    setIsCapturing(true);
    setError("");

    try {
      // Simulate 5 scan progress
      for (let i = 0; i <= 5; i++) {
        setCaptureProgress(i * 20);
        await new Promise(resolve => setTimeout(resolve, 800));
      }

      // Keep simulation deterministic per student for reliable verification in dev mode
      const seed = String(user?.studentId || user?.email || user?.id || "student").toLowerCase();
      const mockCredentialId = btoa(seed).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
      const mockAttestation = btoa(`${seed}-attestation`).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');

      // Register flow still requires a server challenge
      await API.get("/biometric/register-challenge");

      const credentialData = {
        id: mockCredentialId,
        rawId: mockCredentialId,
        type: "public-key",
        response: {
          clientDataJSON: btoa(JSON.stringify({ challenge: "mock-challenge", origin: window.location.origin })),
          attestationObject: mockAttestation
        }
      };

      const registerRes = await API.post("/biometric/register", {
        credential: credentialData
      });

      setSuccess(true);
      setHasBiometric(true);
      setBiometricStatus({
        biometricRegistered: true,
        biometricRegisteredAt: new Date()
      });

    } catch (err) {
      setError(getErrorMessage(err, L("Biometric registration failed", "የባዮሜትሪክ ምዝገባ አልተሳካም")));
    } finally {
      setLoading(false);
      setIsCapturing(false);
      setCaptureProgress(0);
    }
  };

  // Handle registration
  const handleRegisterBiometric = async () => {
    if (useWebAuthn && window.PublicKeyCredential) {
      await registerWithWebAuthn();
    } else {
      await registerWithSimulation();
    }
  };

  const handleRemoveBiometric = async () => {
    if (!confirm(L("Are you sure you want to remove your biometric registration?", "የባዮሜትሪክ ምዝገባዎን ማስወገድ ይፈልጋሉ?"))) {
      return;
    }

    setLoading(true);
    try {
      await API.delete("/biometric/remove");
      setHasBiometric(false);
      setBiometricStatus({});
      setSuccess(false);
    } catch (err) {
      setError(getErrorMessage(err, L("Failed to remove biometric", "የባዮሜትሪክ ማስወገድ አልተሳካም")));
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setSuccess(false);
    setError("");
    setCaptureProgress(0);
  };

  // Utility functions for WebAuthn
  const base64URLToBuffer = (base64url) => {
    const base64 = base64url.replace(/-/g, '+').replace(/_/g, '/');
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes.buffer;
  };

  const bufferToBase64URL = (buffer) => {
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
  };

  return (
    <Layout title={L("Cafe Entry - Biometric", "የካፌ ገቢ - ባዮሜትሪክ")}>
      <div className="max-w-2xl mx-auto p-6">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-500 rounded-full mb-4">
            <MdFingerprint className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
            {L("Cafe Entry Biometric", "የካፌ ገቢ ባዮሜትሪክ")}
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            {L("Register your device biometric for quick cafe entry. This is NOT for login - only for entering the cafe.", "ለፈጣን የካፌ ገቢ የመሳሪያ ባዮሜትሪክ ይመዝግቡ። ለመግቢያ አይደለም - ለካፌ ገቢ ብቻ።")}
          </p>
          
          {/* WebAuthn Status */}
          <div className="mt-3 inline-flex items-center px-3 py-1 rounded-full text-sm">
            {window.PublicKeyCredential ? (
              <span className="text-green-600 bg-green-100 px-2 py-1 rounded-full">
                ✓ {L("WebAuthn Supported - Real Device Biometric", "WebAuthn ይደገፋል - እውነተኛ የመሳሪያ ባዮሜትሪክ")}
              </span>
            ) : (
              <span className="text-yellow-600 bg-yellow-100 px-2 py-1 rounded-full">
                ⚠ {L("WebAuthn Not Supported - Using Simulation", "WebAuthn አይደገፍም - ምድራዊ ሁነታ በመጠቀም ላይ")}
              </span>
            )}
          </div>
        </div>

        {/* Status Card */}
        {hasBiometric && !success && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6">
            <div className="flex items-center">
              <FiCheckCircle className="w-5 h-5 text-green-500 mr-3" />
              <div>
                <h3 className="text-green-800 font-medium">
                  {L("Biometric Already Registered", "ባዮሜትሪክ ቀደም ብሎ ተመዝግቧል")}
                </h3>
                <p className="text-green-600 text-sm">
                  {L("Registered on", "ተመዝግበዋል በ")} {new Date(biometricStatus.biometricRegisteredAt).toLocaleDateString()}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Success Message */}
        {success && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6">
            <div className="flex items-center">
              <FiCheckCircle className="w-5 h-5 text-green-500 mr-3" />
              <div>
                <h3 className="text-green-800 font-medium">
                  {L("Biometric Registered Successfully!", "ባዮሜትሪክ በተሳካ ሁኔታ ተመዝግቧል!")}
                </h3>
                <p className="text-green-600 text-sm">
                  {L("You can now use your device biometric for quick cafe entry!", "አሁን የመሳሪያ ባዮሜትሪክዎን ለፈጣን የካፌ ገቢ መጠቀም ይችላሉ!")}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
            <div className="flex items-center">
              <FiAlertCircle className="w-5 h-5 text-red-500 mr-3" />
              <p className="text-red-800">{error}</p>
            </div>
          </div>
        )}

        {/* Main Content */}
        {!hasBiometric || success ? (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
            {/* Instructions */}
            <div className="mb-6">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
                {L("How to Register", "እንዴት እንደሚመዝግቡ")}
              </h3>
              <div className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
                <div className="flex items-start">
                  <span className="inline-block w-6 h-6 bg-blue-100 text-blue-600 rounded-full text-center text-xs mr-3 mt-0.5">1</span>
                  <span>{L("Click 'Register Biometric' button below", "ከታች 'ባዮሜትሪክ ይመዝግቡ' ቁልፍውን ጠቅ ያድርጉ")}</span>
                </div>
                <div className="flex items-start">
                  <span className="inline-block w-6 h-6 bg-blue-100 text-blue-600 rounded-full text-center text-xs mr-3 mt-0.5">2</span>
                  <span>{L("Your device will prompt for fingerprint/Touch ID/Face ID", "መሳሪያዎ ለጣት አሻራ/Touch ID/Face ID ይጠይቃል")}</span>
                </div>
                <div className="flex items-start">
                  <span className="inline-block w-6 h-6 bg-blue-100 text-blue-600 rounded-full text-center text-xs mr-3 mt-0.5">3</span>
                  <span>{L("Place your finger or use face recognition", "ጣታዎን ያድርጉ ወይም የፊት መታወጫ ይጠቀሙ")}</span>
                </div>
                <div className="flex items-start">
                  <span className="inline-block w-6 h-6 bg-blue-100 text-blue-600 rounded-full text-center text-xs mr-3 mt-0.5">4</span>
                  <span>{L("Registration complete! Use for cafe entry.", "ምዝገባ ተጠናቋል! ለካፌ ገቢ ይጠቀሙ።")}</span>
                </div>
              </div>
            </div>

            {/* Capture Progress */}
            {isCapturing && (
              <div className="mb-6">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    {useWebAuthn 
                      ? L("Waiting for device biometric...", "የመሳሪያ ባዮሜትሪክ በመጠበቅ ላይ...")
                      : L("Simulating biometric capture...", "ባዮሜትሪክ በማስቀመጥ ላይ...")}
                  </span>
                  <span className="text-sm text-gray-500">{captureProgress}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div 
                    className="bg-blue-500 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${captureProgress}%` }}
                  ></div>
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-3">
              {!success ? (
                <button
                  onClick={handleRegisterBiometric}
                  disabled={loading || isCapturing}
                  className="flex-1 bg-blue-500 hover:bg-blue-600 disabled:bg-gray-400 text-white font-medium py-3 px-4 rounded-lg transition-colors flex items-center justify-center"
                >
                  {loading || isCapturing ? (
                    <>
                      <FiRefreshCw className="animate-spin mr-2" />
                      {isCapturing ? L("Waiting for biometric...", "ባዮሜትሪክ በመጠበቅ ላይ...") : L("Processing...", "በሂደት ላይ...")}
                    </>
                  ) : (
                    <>
                      <MdFingerprint className="mr-2" />
                      {L("Register Biometric", "ባዮሜትሪክ ይመዝግቡ")}
                    </>
                  )}
                </button>
              ) : (
                <button
                  onClick={resetForm}
                  className="flex-1 bg-green-500 hover:bg-green-600 text-white font-medium py-3 px-4 rounded-lg transition-colors flex items-center justify-center"
                >
                  <FiCheckCircle className="mr-2" />
                  {L("Register Another", "ሌላ ይመዝግቡ")}
                </button>
              )}
            </div>
          </div>
        ) : (
          /* Remove Biometric Option */
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
            <div className="text-center mb-6">
              <MdFingerprint className="w-16 h-16 text-green-500 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                {L("Manage Your Biometric", "የእርስዎን ባዮሜትሪክ ያስተዳድሩ")}
              </h3>
              <p className="text-gray-600 dark:text-gray-400">
                {L("You can remove your current biometric and register a new one", "የአሁኑን ባዮሜትሪክዎን ማስወገድ እና አዲስ መመዝገብ ይችላሉ")}
              </p>
            </div>

            <button
              onClick={handleRemoveBiometric}
              disabled={loading}
              className="w-full bg-red-500 hover:bg-red-600 disabled:bg-gray-400 text-white font-medium py-3 px-4 rounded-lg transition-colors flex items-center justify-center"
            >
              {loading ? (
                <>
                  <FiRefreshCw className="animate-spin mr-2" />
                  {L("Removing...", "በማስወገድ ላይ...")}
                </>
              ) : (
                <>
                  <FiAlertCircle className="mr-2" />
                  {L("Remove Biometric", "ባዮሜትሪክ ያስወግዱ")}
                </>
              )}
            </button>
          </div>
        )}

        {/* Security Note */}
        <div className="mt-6 bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4">
          <div className="flex items-start">
            <FiShield className="w-5 h-5 text-blue-500 mr-3 mt-0.5" />
            <div>
              <h4 className="text-blue-800 dark:text-blue-200 font-medium mb-1">
                {L("Security Information", "የደህንነት መረጃ")}
              </h4>
              <p className="text-blue-600 dark:text-blue-300 text-sm">
                {L("Your biometric data never leaves your device. Only a secure credential ID is stored on our server using FIDO2/WebAuthn standard.", "የእርስዎ ባዮሜትሪክ ውሂብ መሳሪያዎን ከማለፍ አይደለም። የFIDO2/WebAuthn ደረጃን በመጠቀም ደህንነቱ የተጠበቀ የምስክር ወረቀት መታወቂያ ብቻ በሰርቨራችን ላይ ይቀመጣል።")}
              </p>
              <p className="text-blue-600 dark:text-blue-300 text-sm mt-2">
                <strong>{L("Standard:", "ደረጃ:")}</strong> FIDO Alliance WebAuthn/FIDO2
              </p>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default StudentBiometricRegister;
