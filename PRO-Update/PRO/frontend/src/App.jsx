import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { Login } from "./pages/Login.jsx";
import { ProtectedRoute } from "./components/ProtectedRoute.jsx";
import { AdminDashboard } from "./pages/admin/AdminDashboard.jsx";
import { AdminStudents } from "./pages/admin/AdminStudents.jsx";
import { AdminMenu } from "./pages/admin/AdminMenu.jsx";
import { AdminReports } from "./pages/admin/AdminReports.jsx";
import { AdminAnalytics } from "./pages/admin/AdminAnalytics.jsx";
import { AdminUsers } from "./pages/admin/AdminUsers.jsx";
import { AdminActivity } from "./pages/admin/AdminActivity.jsx";
import { AdminImportStudents } from "./pages/admin/AdminImportStudents.jsx";
import { AdminFingerprintStats } from "./pages/admin/AdminFingerprintStats.jsx";
import { AdminNotifications } from "./pages/admin/AdminNotifications.jsx";
import { StoreSupplies } from "./pages/shared/StoreSupplies.jsx";
import { StaffDashboard } from "./pages/staff/StaffDashboard.jsx";
import { StaffVerify } from "./pages/staff/StaffVerify.jsx";
import StaffBiometricVerify from "./pages/staff/StaffBiometricVerify.jsx";
import { StaffFingerprintVerify } from "./pages/staff/StaffFingerprintVerify.jsx";
import { StaffRegisterSpecial } from "./pages/staff/StaffRegisterSpecial.jsx";
import { StaffTodayServed } from "./pages/staff/StaffTodayServed.jsx";
import { StaffNotifications } from "./pages/staff/StaffNotifications.jsx";
import { StudentDashboard } from "./pages/student/StudentDashboard.jsx";
import { StudentFaceRegister } from "./pages/student/StudentFaceRegister.jsx";
import { StudentFingerprintRegister } from "./pages/student/StudentFingerprintRegister.jsx";
import { StudentHistory } from "./pages/student/StudentHistory.jsx";
import { StudentMenu } from "./pages/student/StudentMenu.jsx";
import { StudentMealStatus } from "./pages/student/StudentMealStatus.jsx";
import { StudentNotifications } from "./pages/student/StudentNotifications.jsx";
import { useAuth } from "./context/AuthContext.jsx";

const App = () => {
  const { user } = useAuth();

  return (
    <Routes>
      <Route
        path="/"
        element={
          user ? (
            user.role === "Admin" ? (
              <Navigate to="/admin" replace />
            ) : user.role === "CafeStaff" ? (
              <Navigate to="/staff" replace />
            ) : (
              <Navigate to="/student" replace />
            )
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />
      <Route path="/login" element={<Login />} />

      {/* Admin routes */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={["Admin"]}>
            <AdminDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/students"
        element={
          <ProtectedRoute allowedRoles={["Admin"]}>
            <AdminStudents />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/menu"
        element={
          <ProtectedRoute allowedRoles={["Admin"]}>
            <AdminMenu />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/reports"
        element={
          <ProtectedRoute allowedRoles={["Admin"]}>
            <AdminReports />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/analytics"
        element={
          <ProtectedRoute allowedRoles={["Admin"]}>
            <AdminAnalytics />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/users"
        element={
          <ProtectedRoute allowedRoles={["Admin"]}>
            <AdminUsers />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/activity"
        element={
          <ProtectedRoute allowedRoles={["Admin"]}>
            <AdminActivity />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/import-students"
        element={
          <ProtectedRoute allowedRoles={["Admin"]}>
            <AdminImportStudents />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/fingerprint-stats"
        element={
          <ProtectedRoute allowedRoles={["Admin"]}>
            <AdminFingerprintStats />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/notifications"
        element={
          <ProtectedRoute allowedRoles={["Admin"]}>
            <AdminNotifications />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/store"
        element={
          <ProtectedRoute allowedRoles={["Admin"]}>
            <StoreSupplies />
          </ProtectedRoute>
        }
      />

      {/* Staff routes */}
      <Route
        path="/staff"
        element={
          <ProtectedRoute allowedRoles={["CafeStaff"]}>
            <StaffDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/staff/verify"
        element={
          <ProtectedRoute allowedRoles={["CafeStaff"]}>
            <StaffVerify />
          </ProtectedRoute>
        }
      />
      <Route
        path="/staff/register-special"
        element={
          <ProtectedRoute allowedRoles={["CafeStaff"]}>
            <StaffRegisterSpecial />
          </ProtectedRoute>
        }
      />
      <Route
        path="/staff/today"
        element={
          <ProtectedRoute allowedRoles={["CafeStaff"]}>
            <StaffTodayServed />
          </ProtectedRoute>
        }
      />
      <Route
        path="/staff/fingerprint-verify"
        element={
          <ProtectedRoute allowedRoles={["CafeStaff"]}>
            <StaffFingerprintVerify />
          </ProtectedRoute>
        }
      />
      <Route
        path="/staff/biometric-verify"
        element={
          <ProtectedRoute allowedRoles={["CafeStaff"]}>
            <StaffBiometricVerify />
          </ProtectedRoute>
        }
      />
      <Route
        path="/staff/notifications"
        element={
          <ProtectedRoute allowedRoles={["CafeStaff"]}>
            <StaffNotifications />
          </ProtectedRoute>
        }
      />
      <Route
        path="/staff/store"
        element={
          <ProtectedRoute allowedRoles={["CafeStaff"]}>
            <StoreSupplies />
          </ProtectedRoute>
        }
      />

      {/* Student routes */}
      <Route
        path="/student"
        element={
          <ProtectedRoute allowedRoles={["Student"]}>
            <StudentDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/student/face-register"
        element={
          <ProtectedRoute allowedRoles={["Student"]}>
            <StudentFaceRegister />
          </ProtectedRoute>
        }
      />
      <Route
        path="/student/fingerprint-register"
        element={
          <ProtectedRoute allowedRoles={["Student"]}>
            <StudentFingerprintRegister />
          </ProtectedRoute>
        }
      />
      <Route
        path="/student/history"
        element={
          <ProtectedRoute allowedRoles={["Student"]}>
            <StudentHistory />
          </ProtectedRoute>
        }
      />
      <Route
        path="/student/menu"
        element={
          <ProtectedRoute allowedRoles={["Student"]}>
            <StudentMenu />
          </ProtectedRoute>
        }
      />
      <Route
        path="/student/meal-status"
        element={
          <ProtectedRoute allowedRoles={["Student"]}>
            <StudentMealStatus />
          </ProtectedRoute>
        }
      />
      <Route
        path="/student/notifications"
        element={
          <ProtectedRoute allowedRoles={["Student"]}>
            <StudentNotifications />
          </ProtectedRoute>
        }
      />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export default App;

