import User from "../models/User.js";
import MealRecord from "../models/MealRecord.js";
import Menu from "../models/Menu.js";
import bcrypt from "bcryptjs";

const normalizeEmbedding = (arr) => {
  const norm = Math.sqrt(arr.reduce((sum, v) => sum + (v * v), 0));
  if (!norm) return arr;
  return arr.map((v) => v / norm);
};

const euclideanDistance = (a, b) => {
  if (!a || !b || a.length !== b.length) return Number.MAX_VALUE;
  let sum = 0;
  for (let i = 0; i < a.length; i++) {
    const diff = a[i] - b[i];
    sum += diff * diff;
  }
  return Math.sqrt(sum);
};

export const verifyFace = async (req, res) => {
  try {
    const { embedding } = req.body; // array of floats from face-api.js
    if (!embedding || !Array.isArray(embedding) || embedding.length !== 128) {
      return res.status(400).json({ message: "Valid 128-length embedding is required" });
    }

    if (embedding.some((v) => Number.isNaN(Number(v)) || !Number.isFinite(Number(v)))) {
      return res.status(400).json({ message: "Embedding contains invalid values" });
    }

    const students = await User.find({ role: "Student", status: "active", faceEmbedding: { $exists: true, $ne: [] } });

    let bestMatch = null;
    let bestDistance = Number.MAX_VALUE;

    const inputEmbedding = normalizeEmbedding(embedding.map(Number));
    for (const student of students) {
      if (!Array.isArray(student.faceEmbedding) || student.faceEmbedding.length !== 128) continue;
      const dist = euclideanDistance(inputEmbedding, normalizeEmbedding(student.faceEmbedding.map(Number)));
      if (dist < bestDistance) {
        bestDistance = dist;
        bestMatch = student;
      }
    }

    const THRESHOLD = 0.75;

    if (!bestMatch || bestDistance > THRESHOLD) {
      return res.status(404).json({ message: "No matching student found", distance: bestDistance });
    }

    // Check if student is cafe user
    if (!bestMatch.isCafeStudent) {
      return res.status(403).json({ 
        message: "Student exists but is not a cafe user", 
        student: {
          id: bestMatch._id,
          name: bestMatch.name,
          email: bestMatch.email,
        }
      });
    }

    res.json({
      student: {
        id: bestMatch._id,
        name: bestMatch.name,
        email: bestMatch.email,
        status: bestMatch.status,
      },
      distance: bestDistance,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

export const markMeal = async (req, res) => {
  try {
    const { studentId, mealType } = req.body;
    if (!studentId || !mealType) {
      return res.status(400).json({ message: "studentId and mealType are required" });
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    try {
      const record = await MealRecord.create({
        studentId,
        date: today,
        mealType,
        verifiedBy: req.user._id,
      });
      res.status(201).json(record);
    } catch (err) {
      if (err.code === 11000) {
        return res.status(400).json({ message: "Meal already marked for this student and meal type today" });
      }
      throw err;
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

export const getTodayServed = async (req, res) => {
  try {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);

    const records = await MealRecord.find({
      date: { $gte: todayStart, $lte: todayEnd },
    })
      .populate("studentId", "name email")
      .populate("verifiedBy", "name email");

    res.json(records);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

// Cafe Staff registers special case / non-cafe students
export const registerSpecialCase = async (req, res) => {
  try {
    const {
      name,
      firstNameAmharic,
      lastNameAmharic,
      studentId,
      email,
      password,
      department,
      year,
      registrarId,
    } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: "Name, email and password are required" });
    }

    const existing = await User.findOne({ $or: [{ email }, { studentId }] });
    if (existing) {
      return res.status(400).json({ message: "Email or Student ID already exists" });
    }

    const hashed = await bcrypt.hash(password, 10);

    const student = await User.create({
      name,
      firstNameAmharic,
      lastNameAmharic,
      studentId,
      email,
      password: hashed,
      role: "Student",
      isCafeStudent: false, // Special case = non-cafe
      isSpecialCase: true,
      department,
      year,
      registrarId,
    });

    res.status(201).json({
      id: student._id,
      name: student.name,
      firstNameAmharic: student.firstNameAmharic,
      lastNameAmharic: student.lastNameAmharic,
      studentId: student.studentId,
      email: student.email,
      isCafeStudent: student.isCafeStudent,
      isSpecialCase: student.isSpecialCase,
      department: student.department,
      year: student.year,
      status: student.status,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

