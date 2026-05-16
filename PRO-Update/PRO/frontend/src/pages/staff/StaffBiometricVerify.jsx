import React, { useState } from "react";
import { Layout } from "../../components/Layout.jsx";
import { API } from "../../services/api.js";
import { FiCheckCircle, FiAlertCircle, FiRefreshCw, FiX, FiZap, FiCoffee, FiSun, FiMoon } from "react-icons/fi";
import { MdFingerprint } from "react-icons/md";
import { useLanguage } from "../../context/LanguageContext.jsx";
import { getErrorMessage } from "../../utils/getErrorMessage.js";
import { FingerprintScanner } from "../../components/FingerprintScanner.jsx";

const StaffBiometricVerify = () => {
  const { lang } = useLanguage();
  const L = (en, am) => (lang === "am" ? am : en);

  const [loading, setLoading] = useState(false);
  const [verificationResult, setVerificationResult] = useState(null);
  const [error, setError] = useState("");
  const [recentVerifications, setRecentVerifications] = useState([]);
  const [selectedMeal, setSelectedMeal] = useState("lunch");
  const [showScanner, setShowScanner] = useState(false);
  const [scannedStudent, setScannedStudent] = useState(null);

  const meals = [
    { value: 'breakfast', label: L('Breakfast', 'ቁርስ'), icon: <FiCoffee /> },
    { value: 'lunch', label: L('Lunch', 'ምሳ'), icon: <FiSun /> },
    { value: 'dinner', label: L('Dinner', 'እራት'), icon: <FiMoon /> }
  ];

  // Handle fingerprint capture and verify
  const handleFingerprintCapture = async (fingerprintImage) => {
    setLoading(true);
    setError("");

    try {
      // Generate fingerprint hash from the image data
      const fingerprintHash = btoa(fingerprintImage.substring(0, 50))
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=/g, '');

      // Call the fingerprint-only verification endpoint
      const verifyRes = await API.post("/biometric/verify-fingerprint", {
        fingerprintHash,
        mealType: selectedMeal,
        simulation: true
      });

      if (verifyRes.data.verified) {
        const student = verifyRes.data.student;
        const mealStatus = verifyRes.data.mealStatus;

        setScannedStudent(student);
        setVerificationResult({
          success: true,
          student,
          mealStatus,
          mealServed: verifyRes.data.mealServed,
          message: verifyRes.data.mealServed
            ? L("Student verified and meal served!", "ተማሪው ተረጋግጧል እና ምግብ ተቀርቧል!")
            : L("Student verified!", "ተማሪው ተረጋግጧል!")
        });

        // Add to recent verifications
        const newVerification = {
          id: Date.now(),
          studentName: student.name,
          studentId: student.studentId,
          department: student.department,
          verifiedAt: new Date(),
          mealServed: verifyRes.data.mealServed,
          mealType: selectedMeal
        };
        setRecentVerifications([newVerification, ...recentVerifications.slice(0, 4)]);

        // Hide scanner after success
        setShowScanner(false);
      } else {
        setError(L("Fingerprint not recognized. Please register first.", "የጣት አሻራው አልተለየም። እባክዎ መጀመርያ ይመዝገቡ።"));
      }
    } catch (err) {
      if (err.response?.data?.notRegistered) {
        setError(L("No student found with this fingerprint. Please register at the student portal.", "በዚህ የጣት አሻራ ምንም ተማሪ አልተገኘም። እባክዎ በተማሪው ፖርታል ይመዝገቡ።"));
      } else if (err.response?.data?.alreadyServed) {
        setError(L("Student already had this meal today!", "ተማሪው ዛሬ ይህን ምግብ አስቀምጧል!"));
        if (err.response?.data?.student) {
          setScannedStudent(err.response.data.student);
        }
      } else {
        setError(getErrorMessage(err, L("Verification failed", "ማረጋገጥ አልተሳክኗል")));
      }
    } finally {
      setLoading(false);
    }
  };

  const resetVerification = () => {
    setVerificationResult(null);
    setError("");
    setScannedStudent(null);
    setShowScanner(false);
  };

  return (
    <Layout title={L("Cafe Entry - Fingerprint", "የካፌ ገቢ - የጣት አሻራ")}>
      <div className="max-w-4xl mx-auto p-6">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-blue-500 to-green-500 rounded-full mb-4 shadow-lg">
            <MdFingerprint className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            {L("Fingerprint Verification", "የጣት አሻራ ማረጋገጥ")}
          </h1>
          <p className="text-gray-600 dark:text-gray-400 max-w-lg mx-auto">
            {L("Scan student's fingerprint to verify identity and serve meal. No ID required!", "ለማንነት ማረጋገጥ እና ምግብ ለማገልገል የተማሪውን የጣት አሻራ ያስሱ። መታወቂያ አያስፈልግም!")}
          </p>
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          {/* Left Panel - Scanner */}
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
            {/* Meal Selection */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                {L("Select Meal Type", "የምግብ አይነት ይምረጡ")}
              </label>
              <div className="flex gap-2">
                {meals.map((meal) => (
                  <button
                    key={meal.value}
                    onClick={() => setSelectedMeal(meal.value)}
                    disabled={loading}
                    className={`flex-1 py-3 px-2 rounded-lg border-2 text-sm font-medium transition-all ${
                      selectedMeal === meal.value
                        ? 'bg-green-500 text-white border-green-500 shadow-md'
                        : 'bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300 border-gray-200 hover:border-green-300'
                    }`}
                  >
                    <span className="mr-1">{meal.icon}</span>
                    {meal.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Fingerprint Scanner */}
            {!verificationResult?.success && (
              <div className="mb-4">
                {!showScanner ? (
                  <div className="text-center py-8">
                    <div className="w-32 h-32 mx-auto mb-4 rounded-full bg-gradient-to-br from-gray-100 to-gray-200 dark:from-gray-700 dark:to-gray-800 flex items-center justify-center shadow-inner">
                      <MdFingerprint className="w-16 h-16 text-gray-400" />
                    </div>
                    <p className="text-gray-500 mb-4">
                      {L("Press the button below to start fingerprint scan", "የጣት አሻራ ስካን ለመጀመር ከታች ያለውን ቁልፍ ይጫኑ")}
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
                    mode="verify"
                  />
                )}
              </div>
            )}

            {/* Loading State */}
            {loading && (
              <div className="text-center py-8">
                <FiRefreshCw className="w-12 h-12 animate-spin text-blue-500 mx-auto mb-4" />
                <p className="text-lg font-medium text-gray-700">
                  {L("Verifying fingerprint...", "የጣት አሻራ በማረጋገጥ ላይ...")}
                </p>
                <p className="text-sm text-gray-500">
                  {L("Matching against registered students", "ከተመዘገቡ ተማሪዎች ጋር በማዛመድ ላይ")}
                </p>
              </div>
            )}

            {/* Success Result */}
            {verificationResult?.success && (
              <div className="bg-green-50 dark:bg-green-900/20 border-2 border-green-200 rounded-xl p-6">
                <div className="text-center mb-4">
                  <div className="w-16 h-16 bg-green-500 rounded-full flex items-center justify-center mx-auto mb-3">
                    <FiCheckCircle className="w-8 h-8 text-white" />
                  </div>
                  <h3 className="text-xl font-bold text-green-800 dark:text-green-400">
                    {verificationResult.message}
                  </h3>
                </div>

                {scannedStudent && (
                  <div className="bg-white dark:bg-gray-800 rounded-lg p-4 mb-4">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-blue-500 rounded-full flex items-center justify-center text-white font-bold text-lg">
                        {scannedStudent.name?.charAt(0) || '?'}
                      </div>
                      <div>
                        <h4 className="font-bold text-gray-900 dark:text-white">{scannedStudent.name}</h4>
                        <p className="text-sm text-gray-600">{scannedStudent.studentId}</p>
                        <p className="text-sm text-gray-500">{scannedStudent.department}</p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Meal Status */}
                {verificationResult.mealStatus && (
                  <div className="grid grid-cols-3 gap-2 mt-4">
                    {meals.map((meal) => (
                      <div
                        key={meal.value}
                        className={`text-center p-2 rounded-lg ${
                          verificationResult.mealStatus[meal.value]
                            ? 'bg-green-100 text-green-700'
                            : 'bg-gray-100 text-gray-500'
                        }`}
                      >
                        <div className="text-lg mb-1">{meal.icon}</div>
                        <div className="text-xs font-medium">{meal.label}</div>
                        {verificationResult.mealStatus[meal.value] && (
                          <FiCheckCircle className="w-4 h-4 mx-auto mt-1" />
                        )}
                      </div>
                    ))}
                  </div>
                )}

                <button
                  onClick={resetVerification}
                  className="w-full mt-4 py-3 bg-blue-500 hover:bg-blue-600 text-white font-medium rounded-lg transition-colors"
                >
                  {L("Scan Next Student", "ቀጣይ ተማሪ ያስሱ")}
                </button>
              </div>
            )}

            {/* Error Display */}
            {error && (
              <div className="bg-red-50 border-2 border-red-200 rounded-xl p-6 mt-4">
                <div className="flex items-center gap-3">
                  <FiAlertCircle className="w-8 h-8 text-red-500" />
                  <div>
                    <h3 className="font-bold text-red-800">{L("Verification Failed", "ማረጋገጥ አልተሳካም")}</h3>
                    <p className="text-red-700">{error}</p>
                  </div>
                </div>
                <button
                  onClick={resetVerification}
                  className="w-full mt-4 py-2 bg-red-500 hover:bg-red-600 text-white font-medium rounded-lg"
                >
                  {L("Try Again", "እንደገና ይሞክሩ")}
                </button>
              </div>
            )}
          </div>

          {/* Right Panel - Recent Verifications */}
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              {L("Recent Verifications", "የቅርብ ማረጋገጥዎች")}
            </h2>

            {recentVerifications.length > 0 ? (
              <div className="space-y-3">
                {recentVerifications.map((v) => (
                  <div key={v.id} className="border border-gray-200 dark:border-gray-600 rounded-lg p-3">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center text-white font-bold">
                          {v.studentName?.charAt(0) || '?'}
                        </div>
                        <div>
                          <h4 className="font-medium text-gray-900 dark:text-white">{v.studentName}</h4>
                          <p className="text-sm text-gray-600">{v.studentId}</p>
                          <p className="text-xs text-gray-500">{v.department}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className={`inline-block px-2 py-1 rounded text-xs font-medium ${
                          v.mealServed ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'
                        }`}>
                          {meals.find(m => m.value === v.mealType)?.label}
                        </span>
                        <p className="text-xs text-gray-500 mt-1">
                          {new Date(v.verifiedAt).toLocaleTimeString()}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500">
                <MdFingerprint className="w-12 h-12 mx-auto mb-3 opacity-30" />
                <p>{L("No recent verifications", "የቅርብ ማረጋገጥዎች የሉም")}</p>
                <p className="text-sm mt-1">{L("Scan a fingerprint to see results here", "እዚህ ውጤቶችን ለማየት የጣት አሻራ ያስሱ")}</p>
              </div>
            )}
          </div>
        </div>

        {/* Instructions */}
        <div className="mt-6 bg-blue-50 dark:bg-blue-900/20 rounded-xl p-6">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 bg-blue-500 rounded-full flex items-center justify-center flex-shrink-0">
              <FiZap className="w-6 h-6 text-white" />
            </div>
            <div>
              <h4 className="text-lg font-bold text-blue-800 dark:text-blue-200 mb-2">
                {L("How It Works", "እንዴት እንደሚሰራ")}
              </h4>
              <ol className="text-blue-700 dark:text-blue-300 space-y-2 list-decimal list-inside">
                <li>{L("Select meal type (Breakfast/Lunch/Dinner)", "የምግብ አይነት ይምረጡ (ቁርስ/ምሳ/እራት)")}</li>
                <li>{L("Click 'Start Fingerprint Scan' button", "የጣት አሻራ ስካን ይጀምሩ ቁልፍ ይጫኑ")}</li>
                <li>{L("Student places finger on the sensor and holds", "ተማሪው ጣቱን በሴንሱሩ ላይ ያድርጉ እና ይያዙ")}</li>
                <li>{L("System automatically identifies student and serves meal", "ስርዓቱ በራስ ሰር ተማሪውን ያገናኝ እና ምግብ ያገልግል")}</li>
              </ol>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default StaffBiometricVerify;
