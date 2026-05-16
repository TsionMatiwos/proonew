import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import dotenv from "dotenv";

dotenv.config();

const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = "7d";
if (!JWT_SECRET) {
  throw new Error("JWT_SECRET is required. Set it in your environment.");
}

const createToken = (user) => {
  return jwt.sign(
    {
      id: user._id,
      role: user.role,
    },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );
};

export const register = async (req, res) => {
  try {
    const { 
      name, 
      email, 
      password, 
      role, 
      userType, // "cafe", "special-cafe", or "non-cafe"
      studentId,
      department,
      year,
      faceEmbedding 
    } = req.body;

    if (!name || !email || !password || !userType) {
      return res.status(400).json({ 
        message: "Name, email, password, and user type are required" 
      });
    }

    // Validate user type
    const validUserTypes = ["cafe", "special-cafe", "non-cafe"];
    if (!validUserTypes.includes(userType)) {
      return res.status(400).json({ 
        message: "Invalid user type. Must be: cafe, special-cafe, or non-cafe" 
      });
    }

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(400).json({ message: "Email already registered" });
    }

    const hashed = await bcrypt.hash(password, 10);

    // Set user permissions based on type
    let isCafeStudent = false;
    let isSpecialCase = false;
    let canLogin = false;

    switch (userType) {
      case "cafe":
        isCafeStudent = true;
        isSpecialCase = false;
        canLogin = true;
        break;
      case "special-cafe":
        isCafeStudent = false;
        isSpecialCase = true;
        canLogin = true;
        break;
      case "non-cafe":
        isCafeStudent = false;
        isSpecialCase = false;
        canLogin = false;
        break;
    }

    const user = await User.create({
      name,
      email,
      password: hashed,
      role: role || "Student",
      studentId,
      department,
      year,
      userType,
      isCafeStudent,
      isSpecialCase,
      canLogin,
      faceEmbedding: Array.isArray(faceEmbedding) ? faceEmbedding : [],
    });

    const token = canLogin ? createToken(user) : null;

    res.status(201).json({
      message: canLogin 
        ? "Registration successful. You can now login." 
        : "Registration successful. However, you do not have access to login to the system.",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        userType: user.userType,
        isCafeStudent: user.isCafeStudent,
        isSpecialCase: user.isSpecialCase,
        canLogin: user.canLogin,
        status: user.status,
        studentId: user.studentId,
        department: user.department,
        year: user.year,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const user = await User.findOne({ email }).maxTimeMS(5000);
    if (!user) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    if (user.status === "inactive") {
      return res.status(403).json({ message: "Account is inactive" });
    }

    // Check if student has cafe access (only for Student role)
    if (user.role === 'Student') {
      // Non-cafe students cannot login to the system
      if (!user.isCafeStudent && !user.isSpecialCase) {
        return res.status(403).json({ 
          message: "Access denied. Only cafe students and special cases can login to the system.",
          reason: "non-cafe-student",
          canLogin: false
        });
      }
    }

    const token = createToken(user);

    // Update last login timestamp
    await User.findByIdAndUpdate(user._id, { lastLogin: new Date() }).catch(() => {});

    res.json({
      message: "Login successful",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        userType: user.userType,
        isCafeStudent: user.isCafeStudent,
        isSpecialCase: user.isSpecialCase,
        canLogin: user.canLogin,
        status: user.status,
        studentId: user.studentId,
        department: user.department,
        year: user.year,
        lastLogin: new Date(),
        mustChangePassword: Boolean(user.mustChangePassword),
      },
    });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

export const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: "Current password and new password are required" });
    }

    if (String(newPassword).length < 8) {
      return res.status(400).json({ message: "New password must be at least 8 characters" });
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: "Current password is incorrect" });
    }

    user.password = await bcrypt.hash(newPassword, 10);
    user.mustChangePassword = false;
    user.defaultLoginPassword = undefined;
    await user.save();

    res.json({ message: "Password changed successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

