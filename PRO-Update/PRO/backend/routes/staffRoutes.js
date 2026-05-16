import express from "express";
import { authMiddleware, roleMiddleware } from "../middleware/authMiddleware.js";
import { verifyFace, markMeal, getTodayServed, registerSpecialCase, getRegisteredSpecialUsers, createStaffNotification, getStaffNotifications, getStaffInboxNotifications } from "../controllers/staffController.js";
import { listStoreSupplies, logStoreUsage, getStoreUsageSummary } from "../controllers/storeController.js";

const router = express.Router();

router.use(authMiddleware, roleMiddleware("CafeStaff", "Admin"));

// POST /api/staff/verify-face
router.post("/verify-face", verifyFace);

// POST /api/staff/mark-meal
router.post("/mark-meal", markMeal);

// GET /api/staff/today-served
router.get("/today-served", getTodayServed);

// POST /api/staff/register-special-case (Cafe Staff registers non-cafe / special case students)
router.post("/register-special-case", registerSpecialCase);

// GET /api/staff/registered-special-users (list special-cafe and non-cafe users)
router.get("/registered-special-users", getRegisteredSpecialUsers);

// GET /api/staff/store/supplies
router.get("/store/supplies", listStoreSupplies);

// POST /api/staff/store/supplies/:id/usage
router.post("/store/supplies/:id/usage", logStoreUsage);

router.get("/store/usage-summary", getStoreUsageSummary);

// POST /api/staff/notifications (send a notification to students)
router.post("/notifications", createStaffNotification);

// GET /api/staff/notifications/inbox (for cafe staff: admin announcements)
router.get("/notifications/inbox", getStaffInboxNotifications);

// GET /api/staff/notifications (list sent notifications)
router.get("/notifications", getStaffNotifications);

export default router;

