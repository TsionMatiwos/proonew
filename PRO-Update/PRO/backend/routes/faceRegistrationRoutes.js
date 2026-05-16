import express from "express";
import { authMiddleware, roleMiddleware } from "../middleware/authMiddleware.js";
import { 
  registerStudentFace, 
  verifyStudentFaceWithId, 
  scanAndIdentifyStudent, 
  getFaceRegistrationStatus 
} from "../controllers/faceRegistrationController.js";

const router = express.Router();

// Public routes (no authentication required for face scanning/registration kiosks)

// POST /api/face-registration/register - Register face with student ID
router.post("/register", registerStudentFace);

// POST /api/face-registration/verify - Verify face matches specific student ID
router.post("/verify", verifyStudentFaceWithId);

// POST /api/face-registration/scan - Scan face and identify student
router.post("/scan", scanAndIdentifyStudent);

// GET /api/face-registration/status/:studentId - Check face registration status
router.get("/status/:studentId", getFaceRegistrationStatus);

// Protected routes (require authentication)

// POST /api/face-registration/register-authenticated - Register face for authenticated user
router.post("/register-authenticated", 
  authMiddleware, 
  roleMiddleware("Student", "CafeStaff", "Admin"), 
  registerStudentFace
);

export default router;
