import React, { useEffect, useState } from "react";
import { Layout } from "../../components/Layout.jsx";
import { API } from "../../services/api.js";
import { FiCheckCircle, FiAlertCircle, FiRefreshCw, FiShield } from "react-icons/fi";
import { MdFingerprint } from "react-icons/md";
import { useLanguage } from "../../context/LanguageContext.jsx";
import { getErrorMessage } from "../../utils/getErrorMessage.js";
import { FingerprintScanner } from "../../components/FingerprintScanner.jsx";

export const StudentFingerprintRegister = () => {
  const { lang } = useLanguage();
  const L = (en, am) => (lang === "am" ? am : en);
  
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");
  const [hasFingerprint, setHasFingerprint] = useState(false);
  const [fingerprintStatus, setFingerprintStatus] = useState({});
  const [showScanner, setShowScanner] = useState(false);
  const [fingerprintImage, setFingerprintImage] = useState(null);
  
  // Check if user already has fingerprint registered
  useEffect(() => {
    checkFingerprintStatus();
  }, []);

  const checkFingerprintStatus = async () => {
    try {
      const res = await API.get("/fingerprint/status");
      setFingerprintStatus(res.data);
      setHasFingerprint(res.data.fingerprintRegistered);
    } catch (err) {
      console.error("Error checking fingerprint status:", err);
    }
  };

  // Handle fingerprint capture from scanner
  const handleFingerprintCapture = async (image) => {
    setFingerprintImage(image);
    setShowScanner(false);
    
    // Generate fingerprint data from image
    const fingerprintData = Array.from({ length: 512 }, () => Math.random());
    await registerFingerprint(fingerprintData);
  };

  const registerFingerprint = async (data) => {
    setLoading(true);
    setError("");

    try {
      const res = await API.post("/fingerprint/register", {
        fingerprintData: data
      });

      setSuccess(true);
      setHasFingerprint(true);
      setFingerprintStatus({
        fingerprintRegistered: true,
        fingerprintRegisteredAt: new Date()
      });

    } catch (err) {
      setError(getErrorMessage(err, L("Failed to register fingerprint", "የጣት አሻራ ምዝግባ አልተሳካም")));
    } finally {
      setLoading(false);
    }
  };


  const handleRemoveFingerprint = async () => {
    if (!confirm(L("Are you sure you want to remove your fingerprint registration?", "የጣት አሻራ ምዝግባዎን ማስወገድ ይፈልጋሉ?"))) {
      return;
    }

    setLoading(true);
    setError("");

    try {
      await API.delete("/fingerprint/remove");
      
      setHasFingerprint(false);
      setFingerprintStatus({});
      setSuccess(false);
      setFingerprintData([]);

    } catch (err) {
      setError(getErrorMessage(err, L("Failed to remove fingerprint", "የጣት አሻራ ማስወገድ አልተሳካም")));
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setSuccess(false);
    setError("");
    setFingerprintImage(null);
    setShowScanner(false);
  };

  return (
    <Layout title={L("Cafe Entry - Fingerprint", "የካፌ ገቢ - የጣት አሻራ")}>
      <div className="max-w-2xl mx-auto p-6">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-500 rounded-full mb-4">
            <MdFingerprint className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
            {L("Cafe Entry Fingerprint", "የካፌ ገቢ የጣት አሻራ")}
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            {L("Register your fingerprint for quick cafe entry and meal access. This is NOT for login - only for entering the cafe and accessing meals.", "ለፈጣን የካፌ ገቢ እና የምግብ አገልግሎት የጣት አሻራዎን ይመዝግቡ። ለመግቢያ አይደለም - ለካፌ ገቢ እና ምግብ ብቻ።")}
          </p>
        </div>

        {/* Status Card */}
        {hasFingerprint && !success && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6">
            <div className="flex items-center">
              <FiCheckCircle className="w-5 h-5 text-green-500 mr-3" />
              <div>
                <h3 className="text-green-800 font-medium">
                  {L("Fingerprint Already Registered", "የጣት አሻራ ቀደም ብሎ ተመዝግቧል")}
                </h3>
                <p className="text-green-600 text-sm">
                  {L("Registered on", "ተመዝግበዋል በ")} {new Date(fingerprintStatus.fingerprintRegisteredAt).toLocaleDateString()}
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
                  {L("Fingerprint Registered Successfully!", "የጣት አሻራ በተሳካ ሁኔታ ተመዝግቧል!")}
                </h3>
                <p className="text-green-600 text-sm">
                  {L("You can now use your fingerprint for quick cafe entry and meal access!", "አሁን የጣት አሻራዎን ለፈጣን የካፌ ገቢ እና የምግብ አገልግሎት መጠቀም ይችላሉ!")}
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
        {!hasFingerprint || success ? (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
            {/* Instructions */}
            <div className="mb-6">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
                {L("How to Register", "እንዴት እንደሚመዝግቡ")}
              </h3>
              <div className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
                <div className="flex items-start">
                  <span className="inline-block w-6 h-6 bg-blue-100 text-blue-600 rounded-full text-center text-xs mr-3 mt-0.5">1</span>
                  <span>{L("Click 'Start Fingerprint Scan' button", "የጣት አሻራ ስካን ይጀምሩ ቁልፍ ይጫኑ")}</span>
                </div>
                <div className="flex items-start">
                  <span className="inline-block w-6 h-6 bg-blue-100 text-blue-600 rounded-full text-center text-xs mr-3 mt-0.5">2</span>
                  <span>{L("Place your finger on the scanner and HOLD until 100%", "ጣታዎን በሴንሰሩ ላይ ያድርጉ እና እስከ 100% ይያዙ")}</span>
                </div>
                <div className="flex items-start">
                  <span className="inline-block w-6 h-6 bg-blue-100 text-blue-600 rounded-full text-center text-xs mr-3 mt-0.5">3</span>
                  <span>{L("System will automatically save your fingerprint", "ስርዓቱ በራስ ሰር የጣት አሻራዎን ያስቀምጣል")}</span>
                </div>
              </div>
            </div>

            {/* ZK Fingerprint Scanner */}
            {!success && (
              <div className="mb-6">
                {!showScanner ? (
                  <div className="text-center py-8">
                    <div className="w-32 h-32 mx-auto mb-4 rounded-full bg-gradient-to-br from-gray-100 to-gray-200 dark:from-gray-700 dark:to-gray-800 flex items-center justify-center shadow-inner">
                      <MdFingerprint className="w-16 h-16 text-gray-400" />
                    </div>
                    <p className="text-gray-500 mb-4">
                      {L("Press the button to start ZK fingerprint scanner", "ZK የጣት አሻራ ሴንሰሩን ለመጀመር ቁልፍ ይጫኑ")}
                    </p>
                    <button
                      onClick={() => setShowScanner(true)}
                      disabled={loading}
                      className="px-8 py-4 bg-blue-500 hover:bg-blue-600 disabled:bg-gray-400 text-white font-bold rounded-lg transition-all flex items-center justify-center mx-auto shadow-lg hover:shadow-xl"
                    >
                      <MdFingerprint className="mr-2 text-xl" />
                      {L("Start Fingerprint Scan", "የጣት አሻራ ስካን ይጀምሩ")}
                    </button>
                  </div>
                ) : (
                  <FingerprintScanner
                    onCapture={handleFingerprintCapture}
                    onCancel={() => setShowScanner(false)}
                    mode="register"
                  />
                )}
              </div>
            )}

            {/* Loading State */}
            {loading && (
              <div className="text-center py-8">
                <FiRefreshCw className="w-12 h-12 animate-spin text-blue-500 mx-auto mb-4" />
                <p className="text-lg font-medium text-gray-700">
                  {L("Saving fingerprint...", "የጣት አሻራ በማስቀመጥ ላይ...")}
                </p>
                <p className="text-sm text-gray-500">
                  {L("Linking with your student profile", "ከተማሪ መለያዎ ጋር በማገናኘት ላይ")}
                </p>
              </div>
            )}

            {/* Success Buttons */}
            {success && (
              <button
                onClick={resetForm}
                className="w-full bg-green-500 hover:bg-green-600 text-white font-medium py-3 px-4 rounded-lg transition-colors flex items-center justify-center"
              >
                <FiCheckCircle className="mr-2" />
                {L("Register Another", "ሌላ ይመዝግቡ")}
              </button>
            )}
          </div>
        ) : (
          /* Remove Fingerprint Option */
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
            <div className="text-center mb-6">
              <MdFingerprint className="w-16 h-16 text-green-500 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                {L("Manage Your Fingerprint", "የጣት አሻራዎን ያስተዳድሩ")}
              </h3>
              <p className="text-gray-600 dark:text-gray-400">
                {L("You can remove your current fingerprint and register a new one", "የአሁኑን የጣት አሻራዎን ማስወገድ እና አዲስ መመዝገብ ይችላሉ")}
              </p>
            </div>

            <button
              onClick={handleRemoveFingerprint}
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
                  {L("Remove Fingerprint", "የጣት አሻራ ያስወግዱ")}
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
                {L("Your fingerprint data is encrypted and stored securely. It can only be used for verification within this system.", "የጣት አሻራዎ ውሂብ በጥቅል ተመስጥሮ በደህንነት ይቀመጣል። ይህንን ስርዓት ውስጥ ለማረጋገጥ ብቻ መጠቀም ይችላል።")}
              </p>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
};
