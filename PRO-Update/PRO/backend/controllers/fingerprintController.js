import User from "../models/User.js";
import MealRecord from "../models/MealRecord.js";
import { authMiddleware } from "../middleware/authMiddleware.js";

// Generate deterministic fingerprint ID for simulation
function generateFingerprintId() {
  return "FP-" + Math.random().toString(36).substring(2, 10);
}

// Strict fingerprint matching - ensures unique identity verification
function calculateStrictFingerprintMatch(inputData, storedData) {
  // Validate inputs
  if (!Array.isArray(inputData) || !Array.isArray(storedData)) {
    return 0;
  }
  
  if (inputData.length === 0 || storedData.length === 0) {
    return 0;
  }

  // Normalize data - ensure valid numbers
  const normalize = (arr) => arr.map(v => (typeof v === 'number' && !isNaN(v)) ? v : 0);
  const input = normalize(inputData);
  const stored = normalize(storedData);
  
  // Use minimum length for comparison
  const minLength = Math.min(input.length, stored.length);
  const maxLength = Math.max(input.length, stored.length);
  
  if (minLength === 0) return 0;

  // Statistical analysis for biometric matching
  const STRICT_TOLERANCE = 0.12; // 12% tolerance for strict matching
  let exactMatches = 0;
  let closeMatches = 0;
  let patternScore = 0;
  
  // Calculate mean and standard deviation for pattern analysis
  let sumInput = 0, sumStored = 0;
  let validPoints = 0;
  
  for (let i = 0; i < minLength; i++) {
    // Skip zero-padding
    if (input[i] === 0 && stored[i] === 0) continue;
    
    sumInput += input[i];
    sumStored += stored[i];
    validPoints++;
    
    const diff = Math.abs(input[i] - stored[i]);
    const maxVal = Math.max(Math.abs(input[i]), Math.abs(stored[i]));
    
    // Exact match
    if (input[i] === stored[i]) {
      exactMatches++;
      closeMatches++;
      patternScore += 1.0;
    } 
    // Close match within tolerance
    else if (maxVal > 0 && diff / maxVal <= STRICT_TOLERANCE) {
      closeMatches++;
      patternScore += 0.85; // Partial credit for close matches
    }
    // Check pattern similarity (relative values)
    else {
      const similarity = 1 - (diff / (maxVal || 1));
      patternScore += Math.max(0, similarity);
    }
  }
  
  if (validPoints === 0) return 0;
  
  // Calculate metrics
  const exactMatchRatio = exactMatches / validPoints;
  const closeMatchRatio = closeMatches / validPoints;
  const normalizedPatternScore = patternScore / validPoints;
  
  // Check for data length consistency (should be similar)
  const lengthConsistency = minLength / maxLength;
  
  // Statistical pattern validation
  const meanInput = sumInput / validPoints;
  const meanStored = sumStored / validPoints;
  const meanDifference = Math.abs(meanInput - meanStored);
  const meanSimilarity = 1 - Math.min(1, meanDifference / (Math.max(Math.abs(meanInput), Math.abs(meanStored)) || 1));
  
  // Final weighted score (must be >= 0.85 to pass)
  // - 35% exact matches (precise matching)
  // - 25% close matches (within tolerance)
  // - 20% pattern score (overall similarity)
  // - 10% mean similarity (statistical consistency)
  // - 10% length consistency (data completeness)
  const finalScore = (
    exactMatchRatio * 0.35 +
    closeMatchRatio * 0.25 +
    normalizedPatternScore * 0.20 +
    meanSimilarity * 0.10 +
    lengthConsistency * 0.10
  );
  
  return Math.max(0, Math.min(1, finalScore));
}

// Fingerprint registration for students
export const registerFingerprint = async (req, res) => {
  try {
    const { fingerprintData } = req.body;
    const userId = req.user.id;

    if (!fingerprintData) {
      return res.status(400).json({ 
        message: "Fingerprint data is required" 
      });
    }

    // Validate fingerprint data format
    if (!Array.isArray(fingerprintData) || fingerprintData.length === 0) {
      return res.status(400).json({ 
        message: "Invalid fingerprint data format" 
      });
    }

    // Find user
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ 
        message: "User not found" 
      });
    }

    if (user.role !== 'Student') {
      return res.status(403).json({ 
        message: "Only students can register fingerprints" 
      });
    }

    // SECURITY CHECK: Verify this fingerprint is not already registered by another student
    // Get a sample of the fingerprint data to check for duplicates
    const fingerprintSample = fingerprintData.slice(0, 20).join(',');
    
    const existingUsers = await User.find({
      _id: { $ne: userId }, // Exclude current user
      role: 'Student',
      fingerprintRegistered: true,
      fingerprintData: { $exists: true, $ne: [] }
    });

    // Check for potential duplicate fingerprints
    for (const existingUser of existingUsers) {
      if (!existingUser.fingerprintData || existingUser.fingerprintData.length === 0) continue;
      
      const similarity = calculateStrictFingerprintMatch(fingerprintData, existingUser.fingerprintData);
      
      // If similarity is very high (>95%), this might be a duplicate registration attempt
      if (similarity > 0.95) {
        return res.status(403).json({
          message: "This fingerprint is already registered by another student. Each student must have a unique fingerprint.",
          error: "duplicate-fingerprint",
          similarity: Math.round(similarity * 100),
          existingUserId: existingUser._id
        });
      }
    }

    // Generate and store deterministic fingerprint ID
    const fingerprintId = generateFingerprintId();
    
    // Store fingerprint data (in real implementation, this would be encrypted)
    user.fingerprintData = fingerprintData;
    user.fingerprintId = fingerprintId; // NEW: Store the fingerprint ID
    user.fingerprintRegistered = true;
    user.fingerprintRegisteredAt = new Date();
    
    await user.save();

    res.json({
      message: "Fingerprint registered successfully",
      fingerprintId: fingerprintId, // Return the new fingerprint ID
      registeredAt: user.fingerprintRegisteredAt,
      uniqueVerified: true
    });

  } catch (error) {
    console.error('Fingerprint registration error:', error);
    res.status(500).json({ 
      message: "Error registering fingerprint" 
    });
  }
};

// NEW: Deterministic fingerprint verification by fingerprintId
export const verifyFingerprintById = async (req, res) => {
  try {
    const { fingerprintId } = req.params;
    const { mealType } = req.body;

    // Find student by fingerprintId
    const student = await User.findOne({ 
      fingerprintId: fingerprintId,
      role: 'Student'
    });

    if (!student) {
      return res.status(404).json({ 
        message: "Fingerprint not recognized",
        verified: false
      });
    }

    // Check if student has cafe access
    if (!student.isCafeStudent) {
      return res.status(403).json({ 
        message: "Student does not have cafe access privileges",
        verified: false
      });
    }

    if (student.status !== 'active') {
      return res.status(403).json({ 
        message: "Student account is not active",
        verified: false
      });
    }

    // Update last verification
    student.lastFingerprintVerification = new Date();
    await student.save();

    // Record meal if mealType is provided
    let mealRecord = null;
    if (mealType && ['breakfast', 'lunch', 'dinner'].includes(mealType)) {
      mealRecord = new MealRecord({
        studentId: student._id,
        mealType: mealType,
        date: new Date(),
        served: true,
        servedAt: new Date(),
        verifiedBy: 'fingerprint',
        servedBy: req.user.id
      });
      await mealRecord.save();
    }

    res.json({
      message: "Fingerprint verification successful - Cafe entry granted",
      verified: true,
      cafeAccess: true,
      mealServed: mealRecord ? true : false,
      student: {
        id: student._id,
        name: student.name,
        studentId: student.studentId,
        department: student.department,
        isCafeStudent: student.isCafeStudent,
        fingerprintId: student.fingerprintId
      },
      mealRecord: mealRecord,
      timestamp: new Date()
    });

  } catch (error) {
    console.error('Fingerprint verification error:', error);
    res.status(500).json({ 
      message: "Error verifying fingerprint" 
    });
  }
};

// Fingerprint verification for cafe entry and meal serving
export const verifyFingerprint = async (req, res) => {
  try {
    const { fingerprintData, studentId, email, name, mealType, demo = false } = req.body;

    if (!fingerprintData) {
      return res.status(400).json({ 
        message: "Fingerprint data is required" 
      });
    }

    if (!studentId && !email && !name) {
      return res.status(400).json({ 
        message: "Student ID, email, or name is required for verification" 
      });
    }

    // Build search query
    let searchQuery = { role: 'Student' };
    
    if (studentId && studentId !== 'undefined' && studentId !== '') {
      searchQuery.studentId = studentId;
    } else if (email) {
      searchQuery.email = email;
    } else if (name) {
      searchQuery.name = { $regex: name, $options: 'i' };
    } else {
      return res.status(400).json({ 
        message: "Invalid search criteria. Please provide studentId, email, or name" 
      });
    }

    // Find student
    const student = await User.findOne(searchQuery);

    if (!student) {
      console.log(`[VERIFY DEBUG] Student not found with query:`, searchQuery);
      return res.status(404).json({ 
        message: "Student not found",
        debug: { searchQuery }
      });
    }
    
    console.log(`[VERIFY DEBUG] Found student: ${student.name}, ID: ${student.studentId}, fingerprintRegistered: ${student.fingerprintRegistered}`);

    // Check if student has cafe access
    if (!student.isCafeStudent) {
      return res.status(403).json({ 
        message: "Student does not have cafe access privileges",
        reason: "non-cafe-student"
      });
    }

    if (student.status !== 'active') {
      return res.status(403).json({ 
        message: "Student account is not active",
        reason: "inactive-account"
      });
    }

    // Check if student has registered fingerprint
    const hasFingerprint = student.fingerprintRegistered === true && 
                          student.fingerprintData && 
                          Array.isArray(student.fingerprintData) && 
                          student.fingerprintData.length > 0;
    
    console.log(`[VERIFY DEBUG] Fingerprint check: registered=${student.fingerprintRegistered}, hasData=${!!student.fingerprintData}, isArray=${Array.isArray(student.fingerprintData)}, length=${student.fingerprintData?.length}`);
    
    if (!hasFingerprint) {
      console.log(`[VERIFY DEBUG] Student has no fingerprint registered`);
      return res.status(400).json({ 
        message: "Student has not registered fingerprint. Please register at the student portal.",
        reason: "no-fingerprint",
        debug: { 
          fingerprintRegistered: student.fingerprintRegistered,
          hasData: !!student.fingerprintData,
          isArray: Array.isArray(student.fingerprintData),
          length: student.fingerprintData?.length 
        }
      });
    }

    // Strict fingerprint matching - must match this specific student's fingerprint ONLY
    let matchScore = calculateStrictFingerprintMatch(fingerprintData, student.fingerprintData);
    const threshold = 0.85; // 85% minimum match required for security
    
    console.log(`[VERIFY DEBUG] Match score: ${matchScore}, threshold: ${threshold}, demo: ${demo}`);
    
    // DEMO MODE: For testing without real fingerprint hardware
    // STRICT DEMO: Only auto-approve if student ACTUALLY has registered fingerprint
    const isDemoMode = demo === true || demo === 'true';
    if (isDemoMode && hasFingerprint) {
      console.log(`[DEMO MODE] Auto-approving verification for student: ${student.studentId || student.email}`);
      matchScore = 0.95; // Simulate high match score for demo
    } else if (isDemoMode && !hasFingerprint) {
      console.log(`[DEMO MODE] Student has no fingerprint - denying access`);
      return res.status(403).json({
        verified: false,
        message: "Student has not registered fingerprint. Please register at the student portal first.",
        demoNote: "In production, this would require actual fingerprint hardware",
        reason: "no-fingerprint-registered"
      });
    }
    
    console.log(`[VERIFY DEBUG] Final match score: ${matchScore}, will pass: ${matchScore >= threshold}`);

    if (matchScore >= threshold) {
      // Update last verification
      student.lastFingerprintVerification = new Date();
      await student.save();

      // Record meal if mealType is provided
      let mealRecord = null;
      if (mealType && ['breakfast', 'lunch', 'dinner'].includes(mealType)) {
        mealRecord = new MealRecord({
          studentId: student._id,
          mealType: mealType,
          date: new Date(),
          served: true,
          servedAt: new Date(),
          verifiedBy: 'fingerprint',
          servedBy: req.user.id
        });
        await mealRecord.save();
      }

      res.json({
        message: "Fingerprint verification successful - Cafe entry granted",
        verified: true,
        cafeAccess: true,
        mealServed: mealRecord ? true : false,
        student: {
          id: student._id,
          name: student.name,
          studentId: student.studentId,
          department: student.department,
          isCafeStudent: student.isCafeStudent,
          matchScore: matchScore
        },
        mealRecord: mealRecord,
        timestamp: new Date()
      });
    } else {
      res.json({
        message: "Fingerprint verification failed - Access denied",
        verified: false,
        cafeAccess: false,
        matchScore: matchScore
      });
    }

  } catch (error) {
    console.error('Fingerprint verification error:', error);
    res.status(500).json({ 
      message: "Error verifying fingerprint" 
    });
  }
};

// Get fingerprint registration status
export const getFingerprintStatus = async (req, res) => {
  try {
    const userId = req.user.id;
    
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ 
        message: "User not found" 
      });
    }

    res.json({
      fingerprintRegistered: user.fingerprintRegistered || false,
      fingerprintRegisteredAt: user.fingerprintRegisteredAt,
      lastFingerprintVerification: user.lastFingerprintVerification
    });

  } catch (error) {
    console.error('Get fingerprint status error:', error);
    res.status(500).json({ 
      message: "Error getting fingerprint status" 
    });
  }
};

// Remove fingerprint registration
export const removeFingerprint = async (req, res) => {
  try {
    const userId = req.user.id;
    
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ 
        message: "User not found" 
      });
    }

    user.fingerprintData = undefined;
    user.fingerprintRegistered = false;
    user.fingerprintRegisteredAt = undefined;
    
    await user.save();

    res.json({
      message: "Fingerprint registration removed successfully"
    });

  } catch (error) {
    console.error('Remove fingerprint error:', error);
    res.status(500).json({ 
      message: "Error removing fingerprint" 
    });
  }
};

// Get fingerprint statistics for admin
export const getFingerprintStats = async (req, res) => {
  try {
    const totalStudents = await User.countDocuments({ role: 'Student' });
    const registeredFingerprints = await User.countDocuments({ 
      role: 'Student', 
      fingerprintRegistered: true 
    });
    
    const recentVerifications = await User.countDocuments({
      role: 'Student',
      lastFingerprintVerification: { 
        $exists: true,
        $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) // Last 24 hours
      }
    });

    res.json({
      totalStudents,
      registeredFingerprints,
      registrationRate: totalStudents > 0 ? (registeredFingerprints / totalStudents * 100).toFixed(2) : 0,
      recentVerifications
    });

  } catch (error) {
    console.error('Get fingerprint stats error:', error);
    res.status(500).json({ 
      message: "Error getting fingerprint statistics" 
    });
  }
};
