import User from "../models/User.js";
import MealRecord from "../models/MealRecord.js";
import crypto from 'crypto';

// Generate a random challenge for WebAuthn
const generateChallenge = () => {
  return crypto.randomBytes(32).toString('base64url');
};

// Store challenges temporarily (in production, use Redis or database)
const challenges = new Map();
const verificationSessions = new Map();
const SESSION_TTL_MS = 5 * 60 * 1000;
const getUserId = (req) => String(req.user?._id || req.user?.id || "");

// WebAuthn Registration - Generate challenge for credential creation
export const getRegistrationChallenge = async (req, res) => {
  try {
    const userId = req.user.id;
    
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (user.role !== 'Student') {
      return res.status(403).json({ message: "Only students can register biometrics" });
    }

    // Generate challenge
    const challenge = generateChallenge();
    
    // Store challenge with 5-minute expiry
    challenges.set(`reg_${userId}`, {
      challenge,
      timestamp: Date.now()
    });

    // WebAuthn options for credential creation
    const publicKeyCredentialCreationOptions = {
      challenge,
      rp: {
        name: "BDU Cafe System",
        id: process.env.RP_ID || "localhost"
      },
      user: {
        id: Buffer.from(user._id.toString()).toString('base64url'),
        name: user.email,
        displayName: user.name
      },
      pubKeyCredParams: [
        { alg: -7, type: "public-key" },   // ES256
        { alg: -257, type: "public-key" } // RS256
      ],
      authenticatorSelection: {
        authenticatorAttachment: "platform", // Use device biometric (Touch ID, Face ID, fingerprint)
        userVerification: "required",
        residentKey: "preferred"
      },
      timeout: 60000,
      attestation: "none" // We don't need attestation for this use case
    };

    res.json({
      options: publicKeyCredentialCreationOptions,
      message: "Use your device biometric to register"
    });

  } catch (error) {
    console.error('Registration challenge error:', error);
    res.status(500).json({ message: "Error generating registration challenge" });
  }
};

// WebAuthn Registration - Store credential after successful creation
export const registerBiometric = async (req, res) => {
  try {
    const { credential } = req.body;
    const userId = req.user.id;

    if (!credential) {
      return res.status(400).json({ message: "Credential is required" });
    }

    // Get stored challenge
    const challengeData = challenges.get(`reg_${userId}`);
    if (!challengeData || Date.now() - challengeData.timestamp > 300000) {
      return res.status(400).json({ message: "Challenge expired or invalid" });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Extract credential data
    const credentialId = String(credential.rawId || "").trim();
    if (!credentialId) {
      return res.status(400).json({ message: "Invalid credential rawId" });
    }
    const clientDataJSON = Buffer.from(credential.response.clientDataJSON).toString('utf8');
    const attestationObject = Buffer.from(credential.response.attestationObject).toString('base64url');

    // In a real implementation, you would:
    // 1. Verify the challenge matches
    // 2. Verify the origin
    // 3. Extract and store the public key from attestationObject
    // 4. Verify the signature
    
    // For this demo, we store the credential ID and a mock public key
    // In production, properly extract the public key from the attestation
    user.webAuthnCredential = {
      credentialId,
      publicKey: attestationObject, // This should be the actual public key
      counter: 0
    };
    user.biometricRegistered = true;
    user.biometricRegisteredAt = new Date();
    
    await user.save();

    // Clear challenge
    challenges.delete(`reg_${userId}`);

    res.json({
      message: "Biometric registered successfully",
      registeredAt: user.biometricRegisteredAt,
      credentialId: credentialId.substring(0, 20) + "..." // Show partial for security
    });

  } catch (error) {
    console.error('Biometric registration error:', error);
    res.status(500).json({ message: "Error registering biometric" });
  }
};

// WebAuthn Verification - Generate challenge for authentication
export const getVerificationChallenge = async (req, res) => {
  try {
    const { studentId, email } = req.body;

    if (!studentId && !email) {
      return res.status(400).json({ message: "Student ID or email is required" });
    }

    // Find student
    let query = { role: 'Student' };
    if (studentId) query.studentId = studentId;
    if (email) query.email = email;

    const student = await User.findOne(query);
    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    if (!student.biometricRegistered || !student.webAuthnCredential?.credentialId) {
      return res.status(400).json({ message: "Student has not registered biometric" });
    }

    // Check cafe access
    if (!student.isCafeStudent) {
      return res.status(403).json({ message: "Student does not have cafe access" });
    }

    // Generate challenge
    const challenge = generateChallenge();
    
    // Store challenge
    const challengeKey = `auth_${student._id}`;
    challenges.set(challengeKey, {
      challenge,
      studentId: student._id,
      timestamp: Date.now()
    });

    // WebAuthn options for authentication
    const publicKeyCredentialRequestOptions = {
      challenge,
      allowCredentials: [{
        id: student.webAuthnCredential.credentialId,
        type: "public-key",
        transports: ["internal"] // Use device internal transport
      }],
      userVerification: "required",
      timeout: 60000
    };

    res.json({
      options: publicKeyCredentialRequestOptions,
      student: {
        id: student._id,
        name: student.name,
        studentId: student.studentId,
        department: student.department
      },
      message: "Ask student to place finger on device sensor"
    });

  } catch (error) {
    console.error('Verification challenge error:', error);
    res.status(500).json({ message: "Error generating verification challenge" });
  }
};

// WebAuthn Verification - Authenticate and serve meal
export const verifyBiometric = async (req, res) => {
  try {
    const { credential, assertion, mealType, simulation, studentId, email } = req.body;

    if (!credential || !assertion) {
      return res.status(400).json({ message: "Credential and assertion are required" });
    }

    let student = null;

    if (simulation) {
      // Simulation mode: verify against explicitly selected student record.
      // This keeps testing/dev flow functional when real platform biometric isn't available.
      if (!studentId && !email) {
        return res.status(400).json({ message: "Student ID or email is required in simulation mode" });
      }
      const query = { role: "Student" };
      if (studentId) query.studentId = String(studentId).trim();
      if (email) query.email = String(email).trim().toLowerCase();
      student = await User.findOne(query);
    } else {
      const credentialId = String(credential.rawId || "").trim();
      if (!credentialId) {
        return res.status(400).json({ message: "Invalid credential rawId" });
      }
      const legacyEncodedId = Buffer.from(credentialId).toString("base64url");

      // Find student by credential ID (supports both current and legacy stored forms).
      student = await User.findOne({
        role: "Student",
        $or: [
          { "webAuthnCredential.credentialId": credentialId },
          { "webAuthnCredential.credentialId": legacyEncodedId },
        ],
      });
    }

    if (!student) {
      return res.status(404).json({ message: "Student not found with this biometric" });
    }

    if (!student.isCafeStudent) {
      return res.status(403).json({ message: "Student does not have cafe access" });
    }
    if (student.status !== "active") {
      return res.status(403).json({ message: "Student account is not active" });
    }
    if (!student.biometricRegistered) {
      return res.status(400).json({ message: "Student has not registered biometric" });
    }

    if (!simulation) {
      // Get and verify challenge
      const challengeKey = `auth_${student._id}`;
      const challengeData = challenges.get(challengeKey);
      
      if (!challengeData || Date.now() - challengeData.timestamp > 300000) {
        return res.status(400).json({ message: "Authentication expired or invalid" });
      }
      // Clear challenge
      challenges.delete(challengeKey);
    }

    // In production, verify the assertion signature here
    // const clientDataJSON = Buffer.from(assertion.response.clientDataJSON).toString('utf8');
    // const authenticatorData = Buffer.from(assertion.response.authenticatorData);
    // const signature = Buffer.from(assertion.response.signature);
    // Verify signature using stored public key

    // Update counter (replay protection)
    student.webAuthnCredential.counter++;
    student.lastBiometricVerification = new Date();
    await student.save();

    // Record meal if provided
    let mealRecord = null;
    if (mealType && ['breakfast', 'lunch', 'dinner'].includes(mealType)) {
      mealRecord = new MealRecord({
        studentId: student._id,
        mealType: mealType,
        date: new Date(),
        served: true,
        servedAt: new Date(),
        verifiedBy: 'biometric',
        servedBy: req.user?.id || null
      });
      await mealRecord.save();
    }

    res.json({
      message: "Biometric verification successful - Cafe entry granted",
      verified: true,
      cafeAccess: true,
      mealServed: !!mealRecord,
      student: {
        id: student._id,
        name: student.name,
        studentId: student.studentId,
        department: student.department
      },
      timestamp: new Date()
    });

  } catch (error) {
    console.error('Biometric verification error:', error);
    res.status(500).json({ message: "Error verifying biometric" });
  }
};

// Get biometric registration status
export const getBiometricStatus = async (req, res) => {
  try {
    const userId = req.user.id;
    
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json({
      biometricRegistered: user.biometricRegistered || false,
      biometricRegisteredAt: user.biometricRegisteredAt,
      lastBiometricVerification: user.lastBiometricVerification,
      hasWebAuthnCredential: !!user.webAuthnCredential?.credentialId
    });

  } catch (error) {
    console.error('Get biometric status error:', error);
    res.status(500).json({ message: "Error getting biometric status" });
  }
};

// Remove biometric registration
export const removeBiometric = async (req, res) => {
  try {
    const userId = req.user.id;
    
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    user.webAuthnCredential = undefined;
    user.biometricRegistered = false;
    user.biometricRegisteredAt = undefined;
    
    await user.save();

    res.json({ message: "Biometric registration removed successfully" });

  } catch (error) {
    console.error('Remove biometric error:', error);
    res.status(500).json({ message: "Error removing biometric" });
  }
};

// Get biometric statistics
export const getBiometricStats = async (req, res) => {
  try {
    const totalStudents = await User.countDocuments({ role: 'Student' });
    const registeredBiometrics = await User.countDocuments({ 
      role: 'Student', 
      biometricRegistered: true 
    });
    
    const recentVerifications = await User.countDocuments({
      role: 'Student',
      lastBiometricVerification: { 
        $exists: true,
        $gte: new Date(Date.now() - 24 * 60 * 60 * 1000)
      }
    });

    res.json({
      totalStudents,
      registeredBiometrics,
      registrationRate: totalStudents > 0 ? (registeredBiometrics / totalStudents * 100).toFixed(2) : 0,
      recentVerifications
    });

  } catch (error) {
    console.error('Get biometric stats error:', error);
    res.status(500).json({ message: "Error getting biometric statistics" });
  }
};

// Staff creates cross-device biometric verification session (PC -> Phone)
export const createVerificationSession = async (req, res) => {
  try {
    const requester = req.user;
    if (!requester || !["CafeStaff", "Admin"].includes(requester.role)) {
      return res.status(403).json({ message: "Only cafe staff/admin can create verification sessions" });
    }

    const { studentId, email, mealType = "lunch" } = req.body || {};
    if (!studentId && !email) {
      return res.status(400).json({ message: "Student ID or email is required" });
    }
    if (!["breakfast", "lunch", "dinner"].includes(mealType)) {
      return res.status(400).json({ message: "Invalid meal type" });
    }

    const query = { role: "Student" };
    if (studentId) query.studentId = String(studentId).trim();
    if (email) query.email = String(email).trim().toLowerCase();

    const student = await User.findOne(query).select("name studentId email department isCafeStudent status biometricRegistered");
    if (!student) return res.status(404).json({ message: "Student not found" });
    if (!student.isCafeStudent) return res.status(403).json({ message: "Student does not have cafe access" });
    if (student.status !== "active") return res.status(403).json({ message: "Student account is not active" });
    if (!student.biometricRegistered) return res.status(400).json({ message: "Student has not registered biometric" });

    const sessionId = crypto.randomBytes(18).toString("base64url");
    const createdAt = Date.now();
    const expiresAt = createdAt + SESSION_TTL_MS;

    verificationSessions.set(sessionId, {
      id: sessionId,
      status: "pending",
      createdAt,
      expiresAt,
      createdBy: getUserId(req),
      mealType,
      studentId: String(student._id),
      studentSnapshot: {
        id: String(student._id),
        name: student.name,
        studentId: student.studentId,
        email: student.email,
        department: student.department,
      },
      verifiedAt: null,
      mealServed: false,
      deviceBiometricUsed: false,
    });

    const frontendBase = process.env.FRONTEND_BASE_URL || "http://localhost:5173";
    const approveUrl = `${frontendBase.replace(/\/$/, "")}/student/biometric-session/${sessionId}`;

    res.status(201).json({
      message: "Verification session created",
      sessionId,
      status: "pending",
      expiresAt,
      approveUrl,
      student: {
        id: String(student._id),
        name: student.name,
        studentId: student.studentId,
        email: student.email,
        department: student.department,
      },
      mealType,
    });
  } catch (error) {
    console.error("Create verification session error:", error);
    res.status(500).json({ message: "Error creating verification session" });
  }
};

// Get verification session status for staff poll or student phone page
export const getVerificationSessionStatus = async (req, res) => {
  try {
    const { sessionId } = req.params;
    const session = verificationSessions.get(sessionId);
    if (!session) return res.status(404).json({ message: "Session not found" });

    const now = Date.now();
    if (session.status === "pending" && now > session.expiresAt) {
      session.status = "expired";
      verificationSessions.set(sessionId, session);
    }

    const requesterId = getUserId(req);
    const isOwnerStaff = requesterId && session.createdBy === requesterId;
    const isTargetStudent = requesterId && session.studentId === requesterId;
    const isAdmin = req.user?.role === "Admin";
    if (!isOwnerStaff && !isTargetStudent && !isAdmin) {
      return res.status(403).json({ message: "Access denied for this session" });
    }

    res.json({
      sessionId: session.id,
      status: session.status,
      createdAt: session.createdAt,
      expiresAt: session.expiresAt,
      verifiedAt: session.verifiedAt,
      mealType: session.mealType,
      mealServed: session.mealServed,
      deviceBiometricUsed: session.deviceBiometricUsed,
      student: session.studentSnapshot,
    });
  } catch (error) {
    console.error("Get verification session status error:", error);
    res.status(500).json({ message: "Error getting verification session status" });
  }
};

// Student approves verification session from phone after local biometric prompt
export const approveVerificationSession = async (req, res) => {
  try {
    const { sessionId } = req.params;
    const { deviceBiometricUsed = false } = req.body || {};
    const session = verificationSessions.get(sessionId);
    if (!session) return res.status(404).json({ message: "Session not found" });

    const requesterId = getUserId(req);
    if (!requesterId || requesterId !== session.studentId) {
      return res.status(403).json({ message: "Only the target student can approve this session" });
    }

    const now = Date.now();
    if (session.status !== "pending") {
      return res.status(400).json({ message: `Session is already ${session.status}` });
    }
    if (now > session.expiresAt) {
      session.status = "expired";
      verificationSessions.set(sessionId, session);
      return res.status(400).json({ message: "Session expired" });
    }

    const student = await User.findById(session.studentId);
    if (!student) return res.status(404).json({ message: "Student not found" });
    if (!student.isCafeStudent) return res.status(403).json({ message: "Student does not have cafe access" });
    if (student.status !== "active") return res.status(403).json({ message: "Student account is not active" });
    if (!student.biometricRegistered) return res.status(400).json({ message: "Student has not registered biometric" });

    student.lastBiometricVerification = new Date();
    await student.save();

    const mealRecord = new MealRecord({
      studentId: student._id,
      mealType: session.mealType,
      date: new Date(),
      served: true,
      servedAt: new Date(),
      verifiedBy: "biometric",
      servedBy: session.createdBy || null,
    });
    await mealRecord.save();

    session.status = "verified";
    session.verifiedAt = Date.now();
    session.mealServed = true;
    session.deviceBiometricUsed = Boolean(deviceBiometricUsed);
    verificationSessions.set(sessionId, session);

    res.json({
      message: "Verification approved successfully",
      sessionId,
      status: session.status,
      verifiedAt: session.verifiedAt,
      mealServed: session.mealServed,
      student: session.studentSnapshot,
      mealType: session.mealType,
    });
  } catch (error) {
    console.error("Approve verification session error:", error);
    res.status(500).json({ message: "Error approving verification session" });
  }
};

// Fingerprint-only verification (auto-identification - no ID required)
// SECURITY: This requires an exact or very close fingerprint match
export const verifyFingerprintOnly = async (req, res) => {
  try {
    const { fingerprintHash, fingerprintData, mealType, demo, simulation } = req.body;
    
    const isDemoMode = demo === true || demo === 'true' || simulation === true || simulation === 'true';

    // Accept either fingerprintHash (string) or fingerprintData (array)
    const inputFingerprint = fingerprintHash || (Array.isArray(fingerprintData) ? fingerprintData.join(',') : null);
    
    if (!inputFingerprint) {
      return res.status(400).json({ message: "Fingerprint data is required" });
    }

    // Find all students with fingerprint registered
    let students = await User.find({ 
      role: 'Student',
      fingerprintRegistered: true,
      fingerprintData: { $exists: true, $ne: [] }
    });

    // DEMO MODE: If no registered fingerprints, get all cafe students for demo
    if (students.length === 0 && isDemoMode) {
      console.log(`[BIOMETRIC DEMO MODE] No registered fingerprints found, using all cafe students for demo`);
      students = await User.find({ 
        role: 'Student',
        isCafeStudent: true,
        status: 'active'
      }).limit(10);
    }

    if (students.length === 0) {
      return res.status(404).json({ 
        message: "No students with fingerprint registration found",
        notRegistered: true
      });
    }

    // STRICT fingerprint matching - must be very close match
    let matchedStudent = null;
    let bestMatchScore = 0;
    const MATCH_THRESHOLD = 0.85; // 85% minimum match required

    for (const student of students) {
      // Skip students without valid fingerprint data
      if (!student.fingerprintData || student.fingerprintData.length === 0) {
        continue;
      }

      // Calculate fingerprint similarity using proper algorithm
      const storedData = Array.isArray(student.fingerprintData) 
        ? student.fingerprintData.join(',') 
        : String(student.fingerprintData);
      
      const similarity = calculateFingerprintSimilarity(inputFingerprint, storedData);
      
      // Must exceed threshold AND be better than any previous match
      if (similarity > bestMatchScore && similarity >= MATCH_THRESHOLD) {
        bestMatchScore = similarity;
        matchedStudent = student;
      }
    }

    // No special case handling - only allow actual fingerprint matches

    if (!matchedStudent) {
      return res.status(403).json({ 
        message: "Fingerprint not recognized or does not match any registered student. Please register first or use correct fingerprint.",
        notRegistered: true,
        verified: false,
        bestMatchScore: Math.round(bestMatchScore * 100) / 100
      });
    }

    // Check if student has cafe access
    if (!matchedStudent.isCafeStudent) {
      return res.status(403).json({ 
        message: "Student does not have cafe access privileges",
        reason: "non-cafe-student",
        verified: false
      });
    }

    if (matchedStudent.status !== 'active') {
      return res.status(403).json({ 
        message: "Student account is not active",
        reason: "inactive-account",
        verified: false
      });
    }

    // Check if meal already served today
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const existingMeal = await MealRecord.findOne({
      studentId: matchedStudent._id,
      mealType: mealType,
      date: { $gte: today }
    });

    if (existingMeal) {
      return res.status(400).json({ 
        message: "Student already had this meal today!",
        alreadyServed: true,
        verified: true,
        student: {
          id: matchedStudent._id,
          name: matchedStudent.name,
          studentId: matchedStudent.studentId,
          department: matchedStudent.department
        }
      });
    }

    // Update last verification time
    matchedStudent.lastFingerprintVerification = new Date();
    await matchedStudent.save();

    // Capitalize mealType for schema compatibility
    const capitalizedMealType = mealType.charAt(0).toUpperCase() + mealType.slice(1).toLowerCase();

    // Create meal record
    const mealRecord = new MealRecord({
      studentId: matchedStudent._id,
      mealType: capitalizedMealType,
      date: new Date(),
      served: true,
      servedAt: new Date(),
      verifiedBy: req.user?.id || null,
      servedBy: req.user?.id || null,
      verificationMethod: 'fingerprint',
      status: 'verified',
      verificationTime: new Date()
    });
    await mealRecord.save();

    // Get meal status for today
    const mealStatus = {
      breakfast: await MealRecord.exists({ studentId: matchedStudent._id, mealType: 'breakfast', date: { $gte: today } }),
      lunch: await MealRecord.exists({ studentId: matchedStudent._id, mealType: 'lunch', date: { $gte: today } }),
      dinner: await MealRecord.exists({ studentId: matchedStudent._id, mealType: 'dinner', date: { $gte: today } })
    };

    res.json({
      verified: true,
      message: "Fingerprint verified - Cafe entry granted",
      cafeAccess: true,
      mealServed: true,
      matchScore: bestMatchScore,
      student: {
        id: matchedStudent._id,
        name: matchedStudent.name,
        studentId: matchedStudent.studentId,
        department: matchedStudent.department,
        isCafeStudent: matchedStudent.isCafeStudent
      },
      mealStatus,
      mealRecord,
      timestamp: new Date()
    });

  } catch (error) {
    console.error('Fingerprint-only verification error:', error);
    res.status(500).json({ message: "Error verifying fingerprint" });
  }
};

// Helper function to calculate fingerprint similarity with statistical analysis
function calculateFingerprintSimilarity(input, stored) {
  if (!input || !stored) return 0;
  
  // Parse input and stored data into arrays of numbers
  const parseToNumbers = (data) => {
    if (Array.isArray(data)) return data.map(v => parseFloat(v) || 0);
    if (typeof data === 'string') {
      // Try to parse as comma-separated numbers
      return data.split(',').map(v => parseFloat(v.trim()) || 0).filter(v => !isNaN(v));
    }
    return [];
  };
  
  const inputArr = parseToNumbers(input);
  const storedArr = parseToNumbers(stored);
  
  if (inputArr.length === 0 || storedArr.length === 0) return 0;
  
  // Use the minimum length for comparison
  const minLength = Math.min(inputArr.length, storedArr.length);
  const maxLength = Math.max(inputArr.length, storedArr.length);
  
  if (minLength === 0) return 0;
  
  // Calculate correlation coefficient (more robust than simple matching)
  let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0, sumY2 = 0;
  let n = 0;
  
  const TOLERANCE = 0.15; // 15% tolerance for each value
  let exactMatches = 0;
  let closeMatches = 0;
  
  for (let i = 0; i < minLength; i++) {
    const x = inputArr[i];
    const y = storedArr[i];
    
    // Skip if both are zero (padding)
    if (x === 0 && y === 0) continue;
    
    sumX += x;
    sumY += y;
    sumXY += x * y;
    sumX2 += x * x;
    sumY2 += y * y;
    n++;
    
    // Check for exact match
    if (x === y) {
      exactMatches++;
      closeMatches++;
    } else {
      // Check if within tolerance
      const diff = Math.abs(x - y);
      const maxVal = Math.max(Math.abs(x), Math.abs(y));
      if (maxVal > 0 && diff / maxVal <= TOLERANCE) {
        closeMatches++;
      }
    }
  }
  
  if (n === 0) return 0;
  
  // Calculate Pearson correlation coefficient
  const numerator = (n * sumXY) - (sumX * sumY);
  const denominator = Math.sqrt((n * sumX2 - sumX * sumX) * (n * sumY2 - sumY * sumY));
  
  let correlation = 0;
  if (denominator !== 0 && !isNaN(denominator)) {
    correlation = numerator / denominator;
  }
  
  // Normalize correlation to 0-1 range
  correlation = (correlation + 1) / 2;
  
  // Combine with exact match ratio
  const exactMatchRatio = exactMatches / n;
  const closeMatchRatio = closeMatches / n;
  const lengthRatio = minLength / maxLength;
  
  // Weighted combination:
  // - 40% correlation (pattern similarity)
  // - 30% close match ratio (value similarity within tolerance)
  // - 20% exact match ratio (precise matching)
  // - 10% length ratio (completeness)
  const finalScore = (
    correlation * 0.40 +
    closeMatchRatio * 0.30 +
    exactMatchRatio * 0.20 +
    lengthRatio * 0.10
  );
  
  return Math.max(0, Math.min(1, finalScore));
}

// Legacy simple similarity function (kept for compatibility)
function calculateSimilarity(str1, str2) {
  if (!str1 || !str2) return 0;
  let matches = 0;
  const minLength = Math.min(str1.length, str2.length);
  for (let i = 0; i < minLength; i++) {
    if (str1[i] === str2[i]) matches++;
  }
  return matches / Math.max(str1.length, str2.length);
}

// Legacy fingerprint methods (for backward compatibility)
export { 
  getBiometricStatus as getFingerprintStatus,
  removeBiometric as removeFingerprint,
  getBiometricStats as getFingerprintStats
};
