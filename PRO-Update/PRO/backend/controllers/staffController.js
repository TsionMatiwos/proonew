import User from "../models/User.js";
import MealRecord from "../models/MealRecord.js";
import Menu from "../models/Menu.js";
import bcrypt from "bcryptjs";
import Notification from "../models/Notification.js";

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
      return res.status(404).json({ message: "Unregistered face", distance: bestDistance });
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

const BDU_STUDENT_ID_RE = /^BDU\d+$/i;
const CBE_ACCOUNT_RE = /^\d{13}$/;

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
      accountNumber,
      caseType,
      specialCaseReason,
    } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: "Name, email and password are required" });
    }

    const sid = String(studentId || "").trim().replace(/^bdu/i, "BDU");
    if (!BDU_STUDENT_ID_RE.test(sid)) {
      return res.status(400).json({
        message: "Student ID must start with BDU followed by digits (e.g. BDU1508945)",
      });
    }

    // caseType: "non-cafe" (default) or "special-cafe"
    // - non-cafe: isCafeStudent=false, isSpecialCase=true
    // - special-cafe: isCafeStudent=true, isSpecialCase=true
    const normalizedCaseType = (caseType || "non-cafe").toString().toLowerCase();
    const isSpecialCafe = normalizedCaseType === "special-cafe";

    if (normalizedCaseType === "non-cafe") {
      const acct = String(accountNumber || "").replace(/\D/g, "");
      if (!CBE_ACCOUNT_RE.test(acct)) {
        return res.status(400).json({
          message: "Non-cafe students must use a Commercial Bank of Ethiopia (CBE) account number of exactly 13 digits",
        });
      }
    }

    const existing = await User.findOne({ $or: [{ email }, { studentId: sid }] });
    if (existing) {
      return res.status(400).json({ message: "Email or Student ID already exists" });
    }

    const hashed = await bcrypt.hash(password, 10);

    const student = await User.create({
      name,
      firstNameAmharic,
      lastNameAmharic,
      studentId: sid,
      email,
      password: hashed,
      role: "Student",
      userType: isSpecialCafe ? "special-cafe" : "non-cafe",
      isCafeStudent: isSpecialCafe,
      isSpecialCase: true,
      canLogin: isSpecialCafe,
      specialCaseReason: specialCaseReason || undefined,
      department,
      year,
      accountNumber: normalizedCaseType === "non-cafe" ? String(accountNumber || "").replace(/\D/g, "") : undefined,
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

// CafeStaff gets registered special-case students partitioned by cafe eligibility.
// "special cafe users" here means: isSpecialCase=true AND isCafeStudent=true.
export const getRegisteredSpecialUsers = async (req, res) => {
  try {
    const specialStudents = await User.find({ role: "Student", isSpecialCase: true })
      .select("-password -faceEmbedding")
      .sort({ createdAt: -1 });

    const specialCafe = [];
    const nonCafe = [];

    for (const s of specialStudents) {
      if (s.isCafeStudent) specialCafe.push(s);
      else nonCafe.push(s);
    }

    res.json({
      specialCafe,
      nonCafe,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

// Staff sends notifications to cafe students only OR to administrators only
export const createStaffNotification = async (req, res) => {
  try {
    const { message, type = "info", audience: audienceRaw } = req.body;

    if (!message || typeof message !== "string" || !message.trim()) {
      return res.status(400).json({ message: "Message is required" });
    }

    const normalizedType = (type || "info").toString().toLowerCase();
    const aud = String(audienceRaw || "cafe").toLowerCase();

    if (!["info", "warning", "success", "error"].includes(normalizedType)) {
      return res.status(400).json({ message: "Invalid notification type" });
    }

    if (!["cafe", "admin"].includes(aud)) {
      return res.status(400).json({ message: "Audience must be cafe (cafe students) or admin (administrators only)" });
    }

    const notification = await Notification.create({
      message: message.trim(),
      type: normalizedType,
      audience: aud,
      source: "staff",
      createdBy: req.user._id,
    });

    res.status(201).json(notification);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

// Notifications visible to cafe staff (e.g. from administrators)
export const getStaffInboxNotifications = async (req, res) => {
  try {
    const { limit = 50 } = req.query;
    const notifications = await Notification.find({
      audience: "staff",
      source: { $in: ["staff", "system"] },
    })
      .populate("createdBy", "name role")
      .sort({ createdAt: -1 })
      .limit(Number(limit));
    res.json(notifications);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

// List notifications sent by cafe staff
export const getStaffNotifications = async (req, res) => {
  try {
    const { limit = 20 } = req.query;

    const notifications = await Notification.find({ source: "staff" })
      .populate("createdBy", "name role")
      .sort({ createdAt: -1 })
      .limit(Number(limit));

    res.json(notifications);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

