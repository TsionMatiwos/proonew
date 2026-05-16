import express from "express";
import { authMiddleware, roleMiddleware } from "../middleware/authMiddleware.js";
import multer from "multer";
import MealRecord from "../models/MealRecord.js";
import {
  createStudent,
  updateStudentStatus,
  getReports,
  uploadMenu,
  getAllUsers,
  createUser,
  updateUserStatus,
  getSystemActivity,
  searchUsers,
  createAdminNotificationBroadcast,
  getAdminInboxNotifications,
  getUsersFilterMeta,
  getAdminDashboard,
} from "../controllers/adminController.js";
import {
  importRegistrarStudents,
  getImportStats,
} from "../controllers/registrarImportController.js";
import {
  getUserById,
  updateUser,
  updateUserStatusById,
  getStudentsWithFilters,
  deleteUsersByIds,
  deleteUserById,
} from "../controllers/adminUserManagementController.js";
import {
  listStoreSupplies,
  createStoreSupply,
  updateStoreSupply,
  logStoreUsage,
  getStoreUsageSummary,
} from "../controllers/storeController.js";

const router = express.Router();
const upload = multer({ dest: 'uploads/' });

router.use(authMiddleware, roleMiddleware("Admin"));

router.get("/dashboard", getAdminDashboard);

// GET /api/admin/students  (get all students)
router.get("/students", getStudentsWithFilters);

// POST /api/admin/students  (register cafe / non-cafe / special-case student)
router.post("/students", createStudent);

// POST /api/admin/students/import-registrar (bulk import registrar academic records as JSON)
router.post("/students/import-registrar", importRegistrarStudents);

// GET /api/admin/import-stats (get import statistics)
router.get("/import-stats", getImportStats);

// PATCH /api/admin/students/:id/status
router.patch("/students/:id/status", updateStudentStatus);

// GET /api/admin/reports
router.get("/reports", getReports);

// POST /api/admin/menu
router.post("/menu", uploadMenu);

// GET /api/admin/users (get all users - Admin, CafeStaff, Students)
router.get("/users", getAllUsers);

router.get("/users/meta", getUsersFilterMeta);

// GET /api/admin/users/search (advanced search for users)
router.get("/users/search", searchUsers);

// POST /api/admin/users (create user - Admin, CafeStaff, or Student)
router.post("/users", createUser);

// PATCH /api/admin/users/:id/status (update user status)
router.patch("/users/:id/status", updateUserStatus);

// GET /api/admin/users/:id (get specific user)
router.get("/users/:id", getUserById);

// PUT /api/admin/users/:id (update user)
router.put("/users/:id", updateUser);

// PATCH /api/admin/users/:id/status (update user status by ID)
router.patch("/users/:id/status", updateUserStatusById);

// POST /api/admin/users/delete (bulk delete users)
router.post("/users/delete", deleteUsersByIds);

// DELETE /api/admin/users/:id (delete single user)
router.delete("/users/:id", deleteUserById);

// GET /api/admin/activity (get system activity logs)
router.get("/activity", getSystemActivity);

// GET /api/admin/meal-records (get all meal records with filters)
router.get("/meal-records", async (req, res) => {
  try {
    const { date, studentId, limit = 100 } = req.query;
    
    const filter = {};
    if (studentId) filter.studentId = studentId;
    if (date) {
      const queryDate = new Date(date);
      queryDate.setHours(0, 0, 0, 0);
      const nextDay = new Date(queryDate);
      nextDay.setDate(nextDay.getDate() + 1);
      filter.date = { $gte: queryDate, $lt: nextDay };
    }
    
    const meals = await MealRecord.find(filter)
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .populate('studentId', 'name email studentId')
      .populate('verifiedBy', 'name');
    
    res.json({ meals, count: meals.length });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

// GET /api/admin/meal-records/today (get today's meal records)
router.get("/meal-records/today", async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    const meals = await MealRecord.find({
      date: { $gte: today, $lt: tomorrow }
    })
      .sort({ createdAt: -1 })
      .populate('studentId', 'name email studentId')
      .populate('verifiedBy', 'name');
    
    res.json({ meals, count: meals.length, date: today });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

// Admin notification broadcast (checklist audiences)
router.post("/notifications/broadcast", createAdminNotificationBroadcast);

// Alerts targeted at administrators (e.g. supply shortage from staff)
router.get("/notifications/inbox", getAdminInboxNotifications);

// Admin notifications endpoints
// GET /api/admin/notifications (get admin sent notifications)
router.get("/notifications", async (req, res) => {
  try {
    const Notification = (await import("../models/Notification.js")).default;
    const notifications = await Notification.find({ createdBy: req.user._id })
      .sort({ createdAt: -1 })
      .limit(100);
    res.json(notifications);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

// DELETE /api/admin/notifications/:id (delete a notification)
router.delete("/notifications/:id", async (req, res) => {
  try {
    const Notification = (await import("../models/Notification.js")).default;
    await Notification.findByIdAndDelete(req.params.id);
    res.json({ message: "Notification deleted" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

// Store / supplies
router.get("/store/supplies", listStoreSupplies);
router.post("/store/supplies", createStoreSupply);
router.put("/store/supplies/:id", updateStoreSupply);
router.post("/store/supplies/:id/usage", logStoreUsage);
router.get("/store/usage-summary", getStoreUsageSummary);

export default router;

