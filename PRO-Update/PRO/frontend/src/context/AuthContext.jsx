import React, { createContext, useContext, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { API } from "../services/api.js";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem("token"));
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    if (storedUser && token) {
      setUser(JSON.parse(storedUser));
    }
  }, [token]);

  const login = async (email, password) => {
    setLoading(true);
    try {
      const res = await API.post("/auth/login", { email, password });
      const { token: t, user: u } = res.data;
      localStorage.setItem("token", t);
      localStorage.setItem("user", JSON.stringify(u));
      setToken(t);
      setUser(u);

      if (u.role === "Admin") navigate("/admin");
      else if (u.role === "CafeStaff") navigate("/staff");
      else navigate("/student");
    } catch (error) {
      console.warn("API login failed, checking for mock credentials...", error.message);

      // Fallback for development/offline mode
      if (email === "student@bdu.edu" && password === "Student@123") {
        const mockUser = {
          id: "mock-123",
          name: "Demo Student",
          email: "student@bdu.edu",
          role: "Student",
        };
        const mockToken = "mock-token-123";

        localStorage.setItem("token", mockToken);
        localStorage.setItem("user", JSON.stringify(mockUser));
        setToken(mockToken);
        setUser(mockUser);

        navigate("/student");
        return;
      }

      throw error;
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setToken(null);
    setUser(null);
    navigate("/login");
  };

  const value = { user, token, loading, login, logout };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => useContext(AuthContext);

