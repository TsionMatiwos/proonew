import React, { useEffect, useState } from "react";
import { Layout } from "../../components/Layout.jsx";
import { API } from "../../services/api.js";
import { FiCheckCircle, FiAlertCircle, FiRefreshCw, FiUser, FiSearch, FiX, FiZap } from "react-icons/fi";
import { MdFingerprint } from "react-icons/md";
import { useLanguage } from "../../context/LanguageContext.jsx";
import { getErrorMessage } from "../../utils/getErrorMessage.js";

export const StaffFingerprintVerify = () => {
  const { lang } = useLanguage();
  const L = (en, am) => (lang === "am" ? am : en);
  
  const [loading, setLoading] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [studentId, setStudentId] = useState("");
  const [verificationResult, setVerificationResult] = useState(null);
  const [error, setError] = useState("");
  const [recentVerifications, setRecentVerifications] = useState([]);
  const [showManualEntry, setShowManualEntry] = useState(false);
  const [selectedMeal, setSelectedMeal] = useState("lunch"); // Default meal type

  // Load recent verifications
  useEffect(() => {
    loadRecentVerifications();
  }, []);

  const loadRecentVerifications = async () => {
    try {
      // Mock recent verifications - in real app, this would come from API
      const mockVerifications = [
        {
          id: 1,
          studentName: L("John Doe", "ጆን ዶ"),
          studentId: "2024001",
          department: L("Computer Science", "ኮምፕዩተር ሳይንስ"),
          verifiedAt: new Date(Date.now() - 5 * 60000),
          matchScore: 0.95
        },
        {
          id: 2,
          studentName: L("Jane Smith", "ጄን ስሚዝ"),
          studentId: "2024002",
          department: L("Information Technology", "የመረጃ ቴክኖሎጂ"),
          verifiedAt: new Date(Date.now() - 15 * 60000),
          matchScore: 0.89
        }
      ];
      setRecentVerifications(mockVerifications);
    } catch (err) {
      console.error("Error loading recent verifications:", err);
    }
  };

  // Simulate fingerprint capture for verification
  const simulateFingerprintCapture = async (idForSeed = null) => {
    setVerifying(true);
    setError("");

    try {
      // Simulate fingerprint scanning (fast mode for demo)
      await new Promise(resolve => setTimeout(resolve, 500));
      
      // Generate CONSISTENT mock fingerprint data based on student ID
      // This ensures verification matches registration
      const seedValue = idForSeed ? 
        parseInt(idForSeed.replace(/\D/g, '')) || 123 : 
        123;
      const mockFingerprintData = Array.from({ length: 512 }, (_, i) => 
        ((i * 13 + seedValue * 7) % 256) / 256
      );
      return mockFingerprintData;

    } catch (err) {
      setVerifying(false);
      throw err;
    }
  };

  // Try to use actual fingerprint sensor if available
  const captureFingerprintForVerification = async (studentIdentifier = null) => {
    if ('credentials' in navigator && 'PublicKeyCredential' in window) {
      try {
        // Try WebAuthn for biometric authentication
        const credential = await navigator.credentials.get({
          publicKey: {
            challenge: new Uint8Array(32),
            allowCredentials: [],
            userVerification: "required"
          }
        });

        // Convert credential to fingerprint-like data
        const fingerprintData = Array.from(new Uint8Array(credential.rawId));
        return fingerprintData;

      } catch (webAuthnError) {
        console.log("WebAuthn not available, using simulation");
        return await simulateFingerprintCapture(studentIdentifier);
      }
    } else {
      return await simulateFingerprintCapture(studentIdentifier);
    }
  };

  const handleVerifyFingerprint = async () => {
    if (!studentId.trim()) {
      setError(L("Please enter student ID or email", "የተማማኝ ID ወይም ኢሜይል ያስገቡ"));
      return;
    }

    setLoading(true);
    setError("");
    setVerificationResult(null);

    try {
      // Capture fingerprint with student ID for consistent pattern generation
      const fingerprintData = await captureFingerprintForVerification(studentId.trim());
      
      // Check if input is email or studentId
      const isEmail = studentId.trim().includes('@');
      
      const requestData = {
        fingerprintData: fingerprintData,
        mealType: selectedMeal,
        demo: true, // Enable demo mode for testing without real hardware
        ...(isEmail ? { email: studentId.trim() } : { studentId: studentId.trim() })
      };
      
      const res = await API.post("/fingerprint/verify", requestData);

      if (res.data.verified) {
        setVerificationResult({
          success: true,
          student: res.data.student,
          matchScore: res.data.matchScore,
          cafeAccess: res.data.cafeAccess,
          mealServed: res.data.mealServed,
          mealRecord: res.data.mealRecord,
          message: res.data.mealServed 
            ? L("Cafe entry granted - Meal served!", "የካፌ ገቢ ተፈቅዷል - ምግብ ተቀርቧል!")
            : L("Cafe entry granted!", "የካፌ ገቢ ተፈቅዷል!")
        });

        // Add to recent verifications
        const newVerification = {
          id: Date.now(),
          studentName: res.data.student.name,
          studentId: res.data.student.studentId,
          department: res.data.student.department,
          verifiedAt: new Date(),
          matchScore: res.data.matchScore
        };
        setRecentVerifications([newVerification, ...recentVerifications.slice(0, 4)]);
        
        // Clear form
        setStudentId("");
      } else {
        setVerificationResult({
          success: false,
          matchScore: res.data.matchScore,
          message: L("Verification failed - fingerprint does not match", "ማረጋገጥ አልተሳክኗል - የጣት አሻራ አይዛመድም")
        });
      }

    } catch (err) {
      setError(getErrorMessage(err, L("Verification failed", "ማረጋገጥ አልተሳክኗል")));
    } finally {
      setLoading(false);
      setVerifying(false);
    }
  };

  const handleManualVerification = async () => {
    if (!studentId.trim()) {
      setError(L("Please enter student ID", "የተማማኝ ID ያስገቡ"));
      return;
    }

    setLoading(true);
    setError("");

    try {
      // Manual verification without fingerprint (for demo/testing)
      const res = await API.post("/fingerprint/verify", {
        fingerprintData: Array.from({ length: 512 }, () => Math.random()), // Mock data
        studentId: studentId.trim()
      });

      if (res.data.verified) {
        setVerificationResult({
          success: true,
          student: res.data.student,
          matchScore: 1.0,
          message: L("Manual verification completed", "የእጅ ማረጋገጥ ተጠናቋቋል")
        });
      } else {
        setVerificationResult({
          success: false,
          message: L("Student not found or not registered", "ተማማኙ አልተገኘም ወይም አልተመዘገበም")
        });
      }

    } catch (err) {
      setError(getErrorMessage(err, L("Verification failed", "ማረጋገጥ አልተሳክኗል")));
    } finally {
      setLoading(false);
    }
  };

  // NEW: Deterministic fingerprint verification by fingerprintId
  const handleVerifyFingerprintById = async () => {
    const fingerprintId = document.getElementById("fingerprintInput")?.value?.trim();
    
    if (!fingerprintId) {
      setError(L("Please enter fingerprint ID", "የጣት አሻራ መታወቂያ ያስገቡ"));
      return;
    }

    setLoading(true);
    setError("");
    setVerificationResult(null);

    try {
      // Simulate scanning delay
      document.getElementById("fingerprintInput").disabled = true;
      const originalPlaceholder = document.getElementById("fingerprintInput").placeholder;
      document.getElementById("fingerprintInput").placeholder = L("Scanning...", "በማሰልፈ ላይ...");
      
      await new Promise(resolve => setTimeout(resolve, 2000));

      // Call deterministic verification API
      const res = await API.post(`/fingerprint/verify/${fingerprintId}`, {
        mealType: selectedMeal
      });

      if (res.data.verified) {
        setVerificationResult({
          success: true,
          student: res.data.student,
          matchScore: 1.0, // Perfect match for deterministic ID
          cafeAccess: res.data.cafeAccess,
          mealServed: res.data.mealServed,
          mealRecord: res.data.mealRecord,
          message: res.data.mealServed 
            ? L("Cafe entry granted - Meal served!", "የካፌ ገቢ ተፈቅዷል - ምግብ ተቀርቧል!")
            : L("Cafe entry granted!", "የካፌ ገቢ ተፈቅዷል!")
        });

        // Add to recent verifications
        const newVerification = {
          id: Date.now(),
          studentName: res.data.student.name,
          studentId: res.data.student.studentId,
          department: res.data.student.department,
          verifiedAt: new Date(),
          matchScore: 1.0,
          fingerprintId: fingerprintId
        };
        setRecentVerifications([newVerification, ...recentVerifications.slice(0, 4)]);
        
        // Clear fingerprint input
        document.getElementById("fingerprintInput").value = "";
      } else {
        setVerificationResult({
          success: false,
          message: L("Fingerprint Not Recognized", "የጣት አሻራው አልተለየም")
        });
      }

      // Restore input
      document.getElementById("fingerprintInput").disabled = false;
      document.getElementById("fingerprintInput").placeholder = originalPlaceholder;

    } catch (err) {
      // Restore input on error
      const input = document.getElementById("fingerprintInput");
      if (input) {
        input.disabled = false;
        input.placeholder = L("Place Finger (Enter Fingerprint ID)", "ጣት ያስገቡ (የጣት አሻራ መታወቂያ)");
      }
      setError(getErrorMessage(err, L("Verification failed", "ማረጋገጥ አልተሳክኗል")));
    } finally {
      setLoading(false);
    }
  };

  const resetVerification = () => {
    setVerificationResult(null);
    setError("");
    setStudentId("");
  };

  return (
    <Layout title={L("Cafe Entry - Fingerprint", "የካፌ ገቢ - የጣት አሻራ")}>
      <div className="max-w-4xl mx-auto p-6">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-green-500 rounded-full mb-4">
            <MdFingerprint className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
            {L("Cafe Entry Verification", "የካፌ ገቢ ማረጋገጥ")}
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            {L("Verify student fingerprint for cafe entry and meal serving", "ለካፌ ገቢ እና ምግብ አገልግሎት የተማሪውን የጣት አሻራ ያረጋግጡ")}
          </p>
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          {/* Verification Section */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              {L("Verify Student", "ተማማኝን ያረጋግጡ")}
            </h2>

            {/* NEW: Fingerprint ID Input - Deterministic Verification */}
            <div className="mb-4 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
              <label className="block text-sm font-medium text-blue-700 dark:text-blue-300 mb-2">
                {L("🔐 Fingerprint ID (Demo Mode)", "🔐 የጣት አሻራ መታወቂያ (ዴሞ)")}
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  id="fingerprintInput"
                  placeholder={L("Place Finger (Enter Fingerprint ID)", "ጣት ያስገቡ (የጣት አሻራ መታወቂያ)")}
                  className="flex-1 px-3 py-2 border border-blue-300 dark:border-blue-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  disabled={loading || verifying}
                />
                <button
                  onClick={handleVerifyFingerprintById}
                  disabled={loading || verifying}
                  className="px-4 py-2 bg-blue-500 hover:bg-blue-600 disabled:bg-gray-400 text-white rounded-lg transition-colors font-medium"
                >
                  {loading ? (
                    <>
                      <FiRefreshCw className="animate-spin inline mr-1" />
                      {L("Scan", "ማሰልፈ")}
                    </>
                  ) : (
                    <>
                      <MdFingerprint className="inline mr-1" />
                      {L("Scan", "ማሰልፈ")}
                    </>
                  )}
                </button>
              </div>
              <p className="text-xs text-blue-600 dark:text-blue-400 mt-1">
                {L("Enter the fingerprint ID shown during registration (e.g., FP-x7k29d8a)", "በምዝገባ የታየውን የጣት አሻራ መታወቂያ ያስገቡ")}
              </p>
            </div>

            {/* Legacy Student ID Input */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                {L("Student ID or Email (Legacy)", "የተማማኝ ID ወይም ኢሜይል (አሮጌ)")}
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  placeholder={L("Enter student ID or email", "የተማማኝ ID ወይም ኢሜይል ያስገቡ")}
                  className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  disabled={loading || verifying}
                />
                <button
                  onClick={() => setShowManualEntry(!showManualEntry)}
                  className="px-3 py-2 bg-gray-500 hover:bg-gray-600 text-white rounded-lg transition-colors"
                  title={L("Manual Entry", "የእጅ ግቢያ")}
                >
                  <FiUser />
                </button>
              </div>
            </div>

            {/* Meal Type Selection */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                {L("Select Meal Type", "የምግብ አይነት ይምረጡ")}
              </label>
              <div className="flex gap-2">
                {[
                  { value: 'breakfast', label: L('Breakfast', 'ቁርስ'), icon: '🌅' },
                  { value: 'lunch', label: L('Lunch', 'ምሳ'), icon: '🌞' },
                  { value: 'dinner', label: L('Dinner', 'እራት'), icon: '🌙' }
                ].map((meal) => (
                  <button
                    key={meal.value}
                    onClick={() => setSelectedMeal(meal.value)}
                    className={`flex-1 py-2 px-3 rounded-lg border transition-colors text-sm ${
                      selectedMeal === meal.value
                        ? 'bg-green-500 text-white border-green-500'
                        : 'bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300 border-gray-300 dark:border-gray-600 hover:bg-gray-50'
                    }`}
                    disabled={loading || verifying}
                  >
                    <span className="mr-1">{meal.icon}</span>
                    {meal.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Manual Entry Options */}
            {showManualEntry && (
              <div className="mb-4 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                  {L("Verification options:", "የማረጋገጥ አማራጮች:")}
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={handleVerifyFingerprint}
                    disabled={loading || verifying || !studentId.trim()}
                    className="flex-1 bg-blue-500 hover:bg-blue-600 disabled:bg-gray-400 text-white text-sm font-medium py-2 px-3 rounded transition-colors"
                  >
                    {verifying ? (
                      <>
                        <FiRefreshCw className="animate-spin inline mr-1" />
                        {L("Scanning...", "በማሰልፈ ላይ...")}
                      </>
                    ) : (
                      <>
                        <MdFingerprint className="inline mr-1" />
                        {L("Fingerprint", "የጣት አሻራ")}
                      </>
                    )}
                  </button>
                  <button
                    onClick={handleManualVerification}
                    disabled={loading || !studentId.trim()}
                    className="flex-1 bg-green-500 hover:bg-green-600 disabled:bg-gray-400 text-white text-sm font-medium py-2 px-3 rounded transition-colors"
                  >
                    <FiUser className="inline mr-1" />
                    {L("Manual", "የእጅ")}
                  </button>
                </div>
              </div>
            )}

            {/* Main Verify Button */}
            {!showManualEntry && (
              <button
                onClick={handleVerifyFingerprint}
                disabled={loading || verifying || !studentId.trim()}
                className="w-full bg-blue-500 hover:bg-blue-600 disabled:bg-gray-400 text-white font-medium py-3 px-4 rounded-lg transition-colors flex items-center justify-center"
              >
                {loading || verifying ? (
                  <>
                    <FiRefreshCw className="animate-spin mr-2" />
                    {verifying ? L("Scanning Fingerprint...", "የጣት አሻራ በማሰልፈ ላይ...") : L("Processing...", "በሂደት ላይ...")}
                  </>
                ) : (
                  <>
                    <MdFingerprint className="mr-2" />
                    {L("Verify Fingerprint", "የጣት አሻራ ያረጋግጡ")}
                  </>
                )}
              </button>
            )}

            {/* Verification Result */}
            {verificationResult && (
              <div className={`mt-4 p-4 rounded-lg ${
                verificationResult.success 
                  ? 'bg-green-50 border border-green-200' 
                  : 'bg-red-50 border border-red-200'
              }`}>
                <div className="flex items-start">
                  {verificationResult.success ? (
                    <FiCheckCircle className="w-5 h-5 text-green-500 mr-3 mt-0.5" />
                  ) : (
                    <FiAlertCircle className="w-5 h-5 text-red-500 mr-3 mt-0.5" />
                  )}
                  <div className="flex-1">
                    <h3 className={`font-medium mb-1 ${
                      verificationResult.success 
                        ? 'text-green-800' 
                        : 'text-red-800'
                    }`}>
                      {verificationResult.message}
                    </h3>
                    {verificationResult.success && verificationResult.student && (
                      <div className="text-sm text-green-700">
                        <p><strong>{L("Name:", "ስም:")} </strong> {verificationResult.student.name}</p>
                        <p><strong>{L("ID:", "መታወቂያ:")} </strong> {verificationResult.student.studentId}</p>
                        <p><strong>{L("Department:", "ክፍል:")} </strong> {verificationResult.student.department}</p>
                        <p><strong>{L("Cafe Access:", "የካፌ መግቢያ:")} </strong> 
                          <span className="text-green-600 font-medium">
                            {L("GRANTED ✓", "ተፈቅዷል ✓")}
                          </span>
                        </p>
                        {verificationResult.mealServed && (
                          <p><strong>{L("Meal Status:", "የምግብ ሁኔታ:")} </strong> 
                            <span className="text-green-600 font-medium">
                              {L("SERVED ✓", "ተቀርቧል ✓")}
                            </span>
                          </p>
                        )}
                        <p><strong>{L("Match Score:", "የማመሳከር ውጤት:")} </strong> {(verificationResult.matchScore * 100).toFixed(1)}%</p>
                      </div>
                    )}
                    {!verificationResult.success && verificationResult.matchScore !== undefined && (
                      <p className="text-sm text-red-700">
                        {L("Match Score:", "የማመሳከር ውጤት:")} {(verificationResult.matchScore * 100).toFixed(1)}%
                      </p>
                    )}
                  </div>
                  <button
                    onClick={resetVerification}
                    className="ml-3 text-gray-400 hover:text-gray-600"
                  >
                    <FiX />
                  </button>
                </div>
              </div>
            )}

            {/* Error Message */}
            {error && (
              <div className="mt-4 bg-red-50 border border-red-200 rounded-lg p-4">
                <div className="flex items-center">
                  <FiAlertCircle className="w-5 h-5 text-red-500 mr-3" />
                  <p className="text-red-800">{error}</p>
                </div>
              </div>
            )}
          </div>

          {/* Recent Verifications */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              {L("Recent Verifications", "የቅርብ ማረጋገጥዎች")}
            </h2>

            {recentVerifications.length > 0 ? (
              <div className="space-y-3">
                {recentVerifications.map((verification) => (
                  <div key={verification.id} className="border border-gray-200 dark:border-gray-600 rounded-lg p-3">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h4 className="font-medium text-gray-900 dark:text-white">
                          {verification.studentName}
                        </h4>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          {L("ID:", "መታወቂያ:")} {verification.studentId}
                        </p>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          {verification.department}
                        </p>
                      </div>
                      <div className="text-right">
                        <div className="flex items-center text-sm text-green-600 mb-1">
                          <FiCheckCircle className="w-4 h-4 mr-1" />
                          {(verification.matchScore * 100).toFixed(1)}%
                        </div>
                        <p className="text-xs text-gray-500">
                          {new Date(verification.verifiedAt).toLocaleTimeString()}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500">
                <FiSearch className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                <p>{L("No recent verifications", "የቅርብ ማረጋገጥዎች የሉም")}</p>
              </div>
            )}
          </div>
        </div>

        {/* Instructions */}
        <div className="mt-6 bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4">
          <div className="flex items-start">
            <FiZap className="w-5 h-5 text-blue-500 mr-3 mt-0.5" />
            <div>
              <h4 className="text-blue-800 dark:text-blue-200 font-medium mb-1">
                {L("How to Use", "እንዴት እንደሚጠቀም")}
              </h4>
              <ul className="text-blue-600 dark:text-blue-300 text-sm space-y-1">
                <li>• {L("Enter the student's ID number", "የተማማኝውን ቁጥር ያስገቡ")}</li>
                <li>• {L("Ask the student to place their finger on the sensor", "ተማማኙን ጣቱን በሴንሰሩ ላይ እንዲያድርጉ ይጠይቁ")}</li>
                <li>• {L("Wait for the verification to complete", "ማረጋገጥው እስኪገባ ይጠብቁ")}</li>
                <li>• {L("Use manual verification if fingerprint sensor is not available", "የጣት አሻራ ሴንሰር ካልለገገ የእጅ ማረጋገጥ ይጠቀሙ")}</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
};
