import express from "express";
import { authMiddleware } from "../middleware/authMiddleware.js";
import {
  getRegistrationChallenge,
  registerBiometric,
  getVerificationChallenge,
  verifyBiometric,
  getBiometricStatus,
  removeBiometric,
  getBiometricStats,
  createVerificationSession,
  getVerificationSessionStatus,
  approveVerificationSession,
  verifyFingerprintOnly
} from "../controllers/biometricController.js";

const router = express.Router();

// WebAuthn Registration - Generate challenge
router.get("/register-challenge", authMiddleware, getRegistrationChallenge);

// WebAuthn Registration - Store credential
router.post("/register", authMiddleware, registerBiometric);

// WebAuthn Verification - Generate challenge
router.post("/verify-challenge", authMiddleware, getVerificationChallenge);

// WebAuthn Verification - Authenticate
router.post("/verify", authMiddleware, verifyBiometric);

// Cross-device session flow (PC staff + phone student)
router.post("/session/create", authMiddleware, createVerificationSession);
router.get("/session/:sessionId/status", authMiddleware, getVerificationSessionStatus);
router.post("/session/:sessionId/approve", authMiddleware, approveVerificationSession);

// Get biometric status
router.get("/status", authMiddleware, getBiometricStatus);

// Remove biometric registration
router.delete("/remove", authMiddleware, removeBiometric);

// Get biometric statistics
router.get("/stats", authMiddleware, getBiometricStats);

// Fingerprint-only verification (auto-identification - no ID required)
router.post("/verify-fingerprint", authMiddleware, verifyFingerprintOnly);

// Legacy fingerprint routes (backward compatibility)
router.post("/register-legacy", authMiddleware, async (req, res) => {
  // Import legacy controller
  const { registerFingerprint } = await import("../controllers/fingerprintController.js");
  return registerFingerprint(req, res);
});

router.post("/verify-legacy", authMiddleware, async (req, res) => {
  const { verifyFingerprint } = await import("../controllers/fingerprintController.js");
  return verifyFingerprint(req, res);
});

export default router;
