import express from "express";
import { register, login, changePassword } from "../controllers/authController.js";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { validate, registerSchema, loginSchema } from "../middleware/validation.js";

const router = express.Router();

// POST /api/auth/register
router.post("/register", validate(registerSchema), register);

// POST /api/auth/login
router.post("/login", validate(loginSchema), login);

// POST /api/auth/change-password
router.post("/change-password", authMiddleware, changePassword);

export default router;

