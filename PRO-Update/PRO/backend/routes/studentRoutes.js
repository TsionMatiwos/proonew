import express from "express";
import { authMiddleware, roleMiddleware } from "../middleware/authMiddleware.js";
import { getProfile, getMealHistory, getTodayMenu, updateFaceEmbedding, getMealStatus, getNotifications, recognizeFace, verifyFace, getFaceRegistrationStats } from "../controllers/studentController.js";

const router = express.Router();

router.use(authMiddleware, roleMiddleware("Student"));

// GET /api/student/profile
router.get("/profile", getProfile);

// PUT /api/student/face-embedding
router.put("/face-embedding", updateFaceEmbedding);

// GET /api/student/meal-history
router.get("/meal-history", getMealHistory);

// GET /api/student/menu-today
router.get("/menu-today", getTodayMenu);

// GET /api/student/meal-status
router.get("/meal-status", getMealStatus);

// GET /api/student/notifications
router.get("/notifications", getNotifications);

// POST /api/student/face-recognition/recognize
router.post("/face-recognition/recognize", recognizeFace);

// POST /api/student/face-recognition/verify
router.post("/face-recognition/verify", verifyFace);

// GET /api/student/face-recognition/stats
router.get("/face-recognition/stats", getFaceRegistrationStats);

export default router;

