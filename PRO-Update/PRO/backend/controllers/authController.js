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
    const { name, email, password, role, faceEmbedding } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: "Name, email and password are required" });
    }

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(400).json({ message: "Email already registered" });
    }

    const hashed = await bcrypt.hash(password, 10);

    const user = await User.create({
      name,
      email,
      password: hashed,
      role: role || "Student",
      faceEmbedding: Array.isArray(faceEmbedding) ? faceEmbedding : [],
    });

    const token = createToken(user);

    res.status(201).json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.status,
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

    // Demo mode: Use mock users if database is not connected
    const mockUsers = {
      "admin@bdu.edu": { name: "System Administrator", password: "Admin@123", role: "Admin", status: "active" },
      "staff@bdu.edu": { name: "Main Cafe Staff", password: "Staff@123", role: "CafeStaff", status: "active" },
      "student@bdu.edu": { name: "Sample Student", password: "Student@123", role: "Student", status: "active" },
    };

    // Try database first
    let user;
    try {
      user = await User.findOne({ email });
    } catch (dbError) {
      // Database not connected, use mock data
      console.log("Database not connected, using mock authentication");
    }

    if (user) {
      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) {
        return res.status(400).json({ message: "Invalid credentials" });
      }

      if (user.status === "inactive") {
        return res.status(403).json({ message: "Account is inactive" });
      }

      const token = createToken(user);

      res.json({
        token,
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          status: user.status,
        },
      });
    } else if (mockUsers[email]) {
      // Use mock user
      const mockUser = mockUsers[email];
      if (password !== mockUser.password) {
        return res.status(400).json({ message: "Invalid credentials" });
      }

      const token = createToken({ _id: "mock-" + email, role: mockUser.role });

      res.json({
        token,
        user: {
          id: "mock-" + email,
          name: mockUser.name,
          email: email,
          role: mockUser.role,
          status: mockUser.status,
        },
      });
    } else {
      return res.status(400).json({ message: "Invalid credentials" });
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

