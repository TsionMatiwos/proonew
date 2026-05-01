import express from "express";
import { authMiddleware, roleMiddleware } from "../middleware/authMiddleware.js";
import { verifyFace, markMeal, getTodayServed, registerSpecialCase } from "../controllers/staffController.js";

const router = express.Router();

router.use(authMiddleware, roleMiddleware("CafeStaff"));

// POST /api/staff/verify-face
router.post("/verify-face", verifyFace);

// POST /api/staff/mark-meal
router.post("/mark-meal", markMeal);

// GET /api/staff/today-served
router.get("/today-served", getTodayServed);

// POST /api/staff/register-special-case (Cafe Staff registers non-cafe / special case students)
router.post("/register-special-case", registerSpecialCase);

export default router;

