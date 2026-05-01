import React from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

export const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, token } = useAuth();

  if (!token || !user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    // redirect to their own dashboard
    if (user.role === "Admin") return <Navigate to="/admin" replace />;
    if (user.role === "CafeStaff") return <Navigate to="/staff" replace />;
    return <Navigate to="/student" replace />;
  }

  return children;
};

