import User from "../models/User.js";
import faceRecognitionService from "../services/faceRecognitionService.js";

export const registerStudentFace = async (req, res) => {
  try {
    const { studentId, faceEmbedding, photo } = req.body;
    
    // Validate inputs
    if (!studentId || !faceEmbedding) {
      return res.status(400).json({ 
        message: "Student ID and face embedding are required" 
      });
    }

    if (!Array.isArray(faceEmbedding) || faceEmbedding.length !== 128) {
      return res.status(400).json({ 
        message: "Valid 128-length face embedding array is required" 
      });
    }

    // Find the student by student ID
    const student = await User.findOne({ 
      studentId: studentId.trim().toUpperCase(),
      role: "Student"
    });

    if (!student) {
      return res.status(404).json({ 
        message: "Student not found with this ID",
        studentId: studentId
      });
    }

    // Check if student is a cafe user (special cases should NOT be allowed for regular cafe registration)
    if (!student.isCafeStudent) {
      return res.status(403).json({ 
        message: "Student is not authorized to use cafe services",
        student: {
          id: student._id,
          name: student.name,
          studentId: student.studentId,
          isCafeStudent: student.isCafeStudent,
          isSpecialCase: student.isSpecialCase
        },
        reason: "Only registered cafe users can register their faces for cafe services"
      });
    }

    if (student.status !== "active") {
      return res.status(403).json({ 
        message: "Student account is not active",
        status: student.status
      });
    }

    // Check if face is already registered
    if (student.faceEmbedding && student.faceEmbedding.length > 0) {
      return res.status(409).json({ 
        message: "Face already registered for this student",
        student: {
          id: student._id,
          name: student.name,
          studentId: student.studentId,
          faceRegistrationDate: student.faceRegistrationDate
        }
      });
    }

    // Check if this face matches any other registered student (prevent duplicate registrations)
    const existingMatches = await faceRecognitionService.findMatchingFaces(faceEmbedding, {
      threshold: 0.8, // High threshold to detect actual duplicates
      maxMatches: 1
    });

    if (existingMatches.matches.length > 0) {
      const existingStudent = existingMatches.matches[0].user;
      if (existingStudent.id !== student._id.toString()) {
        return res.status(409).json({ 
          message: "This face is already registered to another student",
          existingStudent: {
            name: existingStudent.name,
            studentId: existingStudent.studentId
          },
          similarity: existingMatches.matches[0].similarity
        });
      }
    }

    // Register the face
    const updatedStudent = await User.findByIdAndUpdate(
      student._id,
      { 
        faceEmbedding: faceEmbedding.map(Number),
        faceRegistered: true,
        faceRegistrationDate: new Date(),
        lastModifiedById: req.user?.id || null
      },
      { new: true }
    ).select("-password -faceEmbedding");

    res.json({
      success: true,
      message: "Face registered successfully",
      student: {
        id: updatedStudent._id,
        name: updatedStudent.name,
        email: updatedStudent.email,
        studentId: updatedStudent.studentId,
        department: updatedStudent.department,
        role: updatedStudent.role,
        faceRegistered: updatedStudent.faceRegistered,
        faceRegistrationDate: updatedStudent.faceRegistrationDate
      },
      registrationInfo: {
        registeredAt: new Date().toISOString(),
        embeddingLength: faceEmbedding.length,
        verifiedStudentId: studentId
      }
    });

  } catch (err) {
    console.error("Face registration error:", err);
    res.status(500).json({ message: "Face registration failed" });
  }
};

export const verifyStudentFaceWithId = async (req, res) => {
  try {
    const { studentId, faceEmbedding } = req.body;
    
    if (!studentId || !faceEmbedding) {
      return res.status(400).json({ 
        message: "Student ID and face embedding are required" 
      });
    }

    if (!Array.isArray(faceEmbedding) || faceEmbedding.length !== 128) {
      return res.status(400).json({ 
        message: "Valid 128-length face embedding array is required" 
      });
    }

    // Find the student by student ID
    const student = await User.findOne({ 
      studentId: studentId.trim().toUpperCase(),
      role: "Student"
    }).select("name email studentId department faceEmbedding faceRegistrationDate");

    if (!student) {
      return res.status(404).json({ 
        message: "Student not found with this ID",
        studentId: studentId
      });
    }

    if (!student.faceEmbedding || student.faceEmbedding.length === 0) {
      return res.status(404).json({ 
        message: "No face registered for this student",
        student: {
          id: student._id,
          name: student.name,
          studentId: student.studentId,
          faceRegistered: false
        }
      });
    }

    // Verify the face matches the registered face
    const verification = await faceRecognitionService.verifyUserFace(
      student._id, 
      faceEmbedding
    );

    if (!verification.verified) {
      return res.status(401).json({ 
        message: "Face does not match registered student",
        verification: {
          similarity: verification.similarity,
          threshold: verification.threshold,
          confidence: verification.confidence
        },
        student: {
          id: student._id,
          name: student.name,
          studentId: student.studentId
        }
      });
    }

    res.json({
      success: true,
      message: "Face verification successful",
      verified: true,
      student: {
        id: student._id,
        name: student.name,
        email: student.email,
        studentId: student.studentId,
        department: student.department,
        faceRegistrationDate: student.faceRegistrationDate
      },
      verification: {
        similarity: verification.similarity,
        confidence: verification.confidence,
        threshold: verification.threshold
      },
      timestamp: new Date().toISOString()
    });

  } catch (err) {
    console.error("Face verification error:", err);
    res.status(500).json({ message: "Face verification failed" });
  }
};

export const scanAndIdentifyStudent = async (req, res) => {
  try {
    const { faceEmbedding, requireExactMatch = false } = req.body;
    
    if (!faceEmbedding) {
      return res.status(400).json({ 
        message: "Face embedding is required" 
      });
    }

    if (!Array.isArray(faceEmbedding) || faceEmbedding.length !== 128) {
      return res.status(400).json({ 
        message: "Valid 128-length face embedding array is required" 
      });
    }

    // Find matching students (only cafe users and special cases)
    const result = await faceRecognitionService.findMatchingFaces(faceEmbedding, {
      threshold: requireExactMatch ? 0.9 : 0.7, // Higher threshold for exact match
      maxMatches: requireExactMatch ? 1 : 3,
      role: "Student",
      status: "active"
    });

    // Filter results to only include cafe users (not special cases)
    const filteredMatches = result.matches.filter(match => {
      // Only allow actual cafe users, not special cases
      return match.user.isCafeStudent === true;
    });

    if (filteredMatches.length === 0) {
      return res.status(404).json({ 
        message: "No matching cafe user found",
        scanned: result.totalScanned,
        threshold: result.threshold,
        note: "Only registered cafe users and special case students can be identified"
      });
    }

    // Get detailed information for the best match (from filtered results)
    const bestMatch = filteredMatches[0];
    const detailedStudent = await User.findById(bestMatch.user.id)
      .select("name email studentId department year program isCafeStudent isSpecialCase status faceRegistrationDate")
      .lean();

    // Additional check to ensure this student is actually a cafe user
    if (!detailedStudent.isCafeStudent) {
      return res.status(403).json({
        message: "Student found but not authorized for cafe services",
        student: {
          name: detailedStudent.name,
          studentId: detailedStudent.studentId,
          isCafeStudent: detailedStudent.isCafeStudent,
          isSpecialCase: detailedStudent.isSpecialCase
        }
      });
    }

    res.json({
      success: true,
      message: `Cafe user identified: ${detailedStudent.name}`,
      student: detailedStudent,
      matchInfo: {
        similarity: bestMatch.similarity,
        confidence: bestMatch.confidence,
        distance: bestMatch.distance,
        threshold: result.threshold
      },
      allMatches: filteredMatches,
      scanned: result.totalScanned,
      timestamp: new Date().toISOString()
    });

  } catch (err) {
    console.error("Student identification error:", err);
    res.status(500).json({ message: "Student identification failed" });
  }
};

export const getFaceRegistrationStatus = async (req, res) => {
  try {
    const { studentId } = req.params;
    
    if (!studentId) {
      return res.status(400).json({ 
        message: "Student ID is required" 
      });
    }

    const student = await User.findOne({ 
      studentId: studentId.trim().toUpperCase(),
      role: "Student"
    }).select("name email studentId faceRegistered faceRegistrationDate status");

    if (!student) {
      return res.status(404).json({ 
        message: "Student not found",
        studentId: studentId
      });
    }

    res.json({
      success: true,
      studentId: student.studentId,
      name: student.name,
      email: student.email,
      faceRegistered: student.faceRegistered || false,
      faceRegistrationDate: student.faceRegistrationDate,
      status: student.status,
      canRegisterFace: student.status === "active" && !student.faceRegistered
    });

  } catch (err) {
    console.error("Face registration status error:", err);
    res.status(500).json({ message: "Failed to get registration status" });
  }
};
