import express from "express";
import { authMiddleware, roleMiddleware } from "../middleware/authMiddleware.js";
import {
  getStudents,
  createStudent,
  importRegistrarStudents,
  updateStudentStatus,
  getReports,
  uploadMenu,
  getAllUsers,
  createUser,
  updateUserStatus,
  getSystemActivity,
} from "../controllers/adminController.js";

const router = express.Router();

router.use(authMiddleware, roleMiddleware("Admin"));

// GET /api/admin/students  (get all students)
router.get("/students", getStudents);

// POST /api/admin/students  (register cafe / non-cafe / special-case student)
router.post("/students", createStudent);

// POST /api/admin/students/import-registrar (bulk import registrar academic records)
router.post("/students/import-registrar", importRegistrarStudents);

// PATCH /api/admin/students/:id/status
router.patch("/students/:id/status", updateStudentStatus);

// GET /api/admin/reports
router.get("/reports", getReports);

// POST /api/admin/menu
router.post("/menu", uploadMenu);

// GET /api/admin/users (get all users - Admin, CafeStaff, Students)
router.get("/users", getAllUsers);

// POST /api/admin/users (create user - Admin, CafeStaff, or Student)
router.post("/users", createUser);

// PATCH /api/admin/users/:id/status (update user status)
router.patch("/users/:id/status", updateUserStatus);

// GET /api/admin/activity (get system activity logs)
router.get("/activity", getSystemActivity);

export default router;

