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
import { StaffDashboard } from "./pages/staff/StaffDashboard.jsx";
import { StaffVerify } from "./pages/staff/StaffVerify.jsx";
import { StaffRegisterSpecial } from "./pages/staff/StaffRegisterSpecial.jsx";
import { StaffTodayServed } from "./pages/staff/StaffTodayServed.jsx";
import { StudentDashboard } from "./pages/student/StudentDashboard.jsx";
import { StudentFaceRegister } from "./pages/student/StudentFaceRegister.jsx";
import { StudentHistory } from "./pages/student/StudentHistory.jsx";
import { StudentMenu } from "./pages/student/StudentMenu.jsx";
import { StudentMealStatus } from "./pages/student/StudentMealStatus.jsx";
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

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export default App;

