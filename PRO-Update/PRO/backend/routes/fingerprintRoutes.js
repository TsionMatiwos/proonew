import express from "express";
import { authMiddleware } from "../middleware/authMiddleware.js";
import {
  registerFingerprint,
  verifyFingerprint,
  verifyFingerprintById,
  getFingerprintStatus,
  removeFingerprint,
  getFingerprintStats
} from "../controllers/fingerprintController.js";

const router = express.Router();

// Student fingerprint registration
router.post("/register", authMiddleware, registerFingerprint);

// Staff fingerprint verification
router.post("/verify", authMiddleware, verifyFingerprint);

// NEW: Deterministic fingerprint verification by ID
router.post("/verify/:fingerprintId", authMiddleware, verifyFingerprintById);

// Get fingerprint status
router.get("/status", authMiddleware, getFingerprintStatus);

// Remove fingerprint registration
router.delete("/remove", authMiddleware, removeFingerprint);

// Get fingerprint statistics (admin only)
router.get("/stats", authMiddleware, getFingerprintStats);

export default router;
