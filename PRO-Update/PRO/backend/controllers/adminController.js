import User from "../models/User.js";
import MealRecord from "../models/MealRecord.js";
import Menu from "../models/Menu.js";
import bcrypt from "bcryptjs";
import crypto from "crypto";

// Admin gets list of all students
export const getStudents = async (req, res) => {
  try {
    const students = await User.find({ role: "Student" })
      .select("-password -faceEmbedding")
      .sort({ createdAt: -1 });
    res.json(students);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

// Admin creates a student (normal cafe student or non-cafe / special case)
export const createStudent = async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      isCafeStudent = true,
      registrarId,
    } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: "Name, email and password are required" });
    }

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(400).json({ message: "Email already exists" });
    }

    const hashed = await bcrypt.hash(password, 10);

    const student = await User.create({
      name,
      email,
      password: hashed,
      role: "Student",
      isCafeStudent: Boolean(isCafeStudent),
      registrarId,
    });

    res.status(201).json({
      id: student._id,
      name: student.name,
      email: student.email,
      isCafeStudent: student.isCafeStudent,
      registrarId: student.registrarId,
      status: student.status,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

// Admin imports students from registrar records.
// This is an upsert import: existing students are updated, missing students are created.
export const importRegistrarStudents = async (req, res) => {
  try {
    const { students } = req.body;

    if (!Array.isArray(students) || students.length === 0) {
      return res.status(400).json({ message: "students array is required" });
    }

    const results = {
      total: students.length,
      created: 0,
      updated: 0,
      skipped: 0,
      errors: [],
    };

    for (let i = 0; i < students.length; i += 1) {
      const row = students[i] || {};
      const index = i + 1;

      try {
        const name = String(row.name || "").trim();
        const email = String(row.email || "").trim().toLowerCase();
        const studentId = row.studentId ? String(row.studentId).trim() : undefined;
        const registrarId = row.registrarId ? String(row.registrarId).trim() : undefined;
        const department = row.department ? String(row.department).trim() : undefined;
        const year = row.year ? String(row.year).trim() : undefined;
        const program = row.program ? String(row.program).trim() : undefined;

        if (!name || !email) {
          results.skipped += 1;
          results.errors.push({ index, message: "Missing required name/email" });
          continue;
        }

        const query = {
          $or: [{ email }],
        };
        if (studentId) query.$or.push({ studentId });
        if (registrarId) query.$or.push({ registrarId });

        const existing = await User.findOne(query);

        if (existing) {
          existing.name = name;
          existing.email = email;
          existing.role = "Student";
          existing.isCafeStudent = true;
          existing.status = row.status && ["active", "inactive", "suspended", "graduated"].includes(row.status)
            ? row.status
            : existing.status || "active";
          if (studentId) existing.studentId = studentId;
          if (registrarId) existing.registrarId = registrarId;
          if (department) existing.department = department;
          if (year) existing.year = year;
          if (program) existing.program = program;
          existing.lastModifiedById = req.user.id;
          await existing.save();
          results.updated += 1;
          continue;
        }

        const defaultPassword = row.password
          ? String(row.password)
          : `Temp@${crypto.randomBytes(8).toString("hex")}`;
        const hashed = await bcrypt.hash(defaultPassword, 10);

        await User.create({
          name,
          email,
          password: hashed,
          role: "Student",
          isCafeStudent: true,
          status: row.status && ["active", "inactive", "suspended", "graduated"].includes(row.status)
            ? row.status
            : "active",
          studentId,
          registrarId,
          department,
          year,
          program,
          createdById: req.user.id,
          lastModifiedById: req.user.id,
        });
        results.created += 1;
      } catch (rowErr) {
        results.skipped += 1;
        results.errors.push({
          index,
          message: rowErr.message || "Failed to process row",
        });
      }
    }

    res.status(200).json({
      message: "Registrar import completed",
      ...results,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

// Activate / deactivate student account
export const updateStudentStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!["active", "inactive"].includes(status)) {
      return res.status(400).json({ message: "Invalid status" });
    }

    const user = await User.findByIdAndUpdate(
      id,
      { status },
      { new: true }
    ).select("-password");

    if (!user) {
      return res.status(404).json({ message: "Student not found" });
    }

    res.json(user);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

// Admin creates or updates the daily menu
export const uploadMenu = async (req, res) => {
  try {
    const { date, breakfast, lunch, dinner } = req.body;
    const menuDate = date ? new Date(date) : new Date();
    if (Number.isNaN(menuDate.getTime())) {
      return res.status(400).json({ message: "Invalid date" });
    }
    menuDate.setHours(0, 0, 0, 0);

    const menu = await Menu.findOneAndUpdate(
      { date: menuDate },
      {
        date: menuDate,
        breakfast: { main: typeof breakfast === "string" ? breakfast : breakfast?.main || "" },
        lunch: { main: typeof lunch === "string" ? lunch : lunch?.main || "" },
        dinner: { main: typeof dinner === "string" ? dinner : dinner?.main || "" },
        createdBy: req.user._id,
        lastModifiedBy: req.user._id,
        status: "published",
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    res.status(201).json(menu);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

export const getReports = async (req, res) => {
  try {
    const { from, to } = req.query;
    const start = from ? new Date(from) : new Date(new Date().setHours(0, 0, 0, 0));
    const end = to ? new Date(to) : new Date();

    const records = await MealRecord.find({
      createdAt: { $gte: start, $lte: end },
    })
      .populate("studentId", "name email")
      .populate("verifiedBy", "name email");

    const totalMeals = records.length;
    const byMealType = records.reduce(
      (acc, r) => {
        acc[r.mealType] = (acc[r.mealType] || 0) + 1;
        return acc;
      },
      {}
    );

    // Get defaulter students (students who haven't taken meals in last 7 days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const activeStudents = await User.find({ role: "Student", status: "active" });
    const recentMeals = await MealRecord.find({
      createdAt: { $gte: sevenDaysAgo },
    }).distinct("studentId");

    const defaulters = activeStudents.filter(
      s => !recentMeals.some(m => m.toString() === s._id.toString())
    ).map(s => ({
      id: s._id,
      name: s.name,
      email: s.email,
      lastMeal: null,
    }));

    res.json({
      summary: {
        totalMeals,
        byMealType,
        from: start,
        to: end,
        defaultersCount: defaulters.length,
      },
      records,
      defaulters,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

// Get all users (for admin user management)
export const getAllUsers = async (req, res) => {
  try {
    const { role } = req.query;
    const filter = role ? { role } : {};
    const users = await User.find(filter)
      .select("-password -faceEmbedding")
      .sort({ createdAt: -1 });
    res.json(users);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

// Create user (Admin, CafeStaff, or Student)
export const createUser = async (req, res) => {
  try {
    const { name, email, password, role, isCafeStudent } = req.body;

    if (!name || !email || !password || !role) {
      return res.status(400).json({ message: "Name, email, password, and role are required" });
    }

    if (!["Admin", "CafeStaff", "Student"].includes(role)) {
      return res.status(400).json({ message: "Invalid role" });
    }

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(400).json({ message: "Email already exists" });
    }

    const hashed = await bcrypt.hash(password, 10);

    const user = await User.create({
      name,
      email,
      password: hashed,
      role,
      isCafeStudent: role === "Student" ? Boolean(isCafeStudent) : undefined,
    });

    res.status(201).json({
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      status: user.status,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

// Update user status
export const updateUserStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!["active", "inactive"].includes(status)) {
      return res.status(400).json({ message: "Invalid status" });
    }

    const user = await User.findByIdAndUpdate(
      id,
      { status },
      { new: true }
    ).select("-password -faceEmbedding");

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json(user);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

// Get system activity logs
export const getSystemActivity = async (req, res) => {
  try {
    const { limit = 100 } = req.query;

    // Get recent meal records as activity logs
    const mealActivities = await MealRecord.find()
      .populate("studentId", "name email")
      .populate("verifiedBy", "name email role")
      .sort({ createdAt: -1 })
      .limit(Number(limit))
      .select("studentId mealType verifiedBy createdAt");

    // Get recent user creations
    const userActivities = await User.find()
      .sort({ createdAt: -1 })
      .limit(Number(limit))
      .select("name email role status createdAt");

    const activities = [
      ...mealActivities.map(r => ({
        type: "meal_recorded",
        description: `${r.studentId?.name || "Unknown"} received ${r.mealType}`,
        user: r.studentId?.name,
        verifiedBy: r.verifiedBy?.name,
        timestamp: r.createdAt,
      })),
      ...userActivities.map(u => ({
        type: "user_created",
        description: `${u.role} account created: ${u.name}`,
        user: u.name,
        timestamp: u.createdAt,
      })),
    ].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)).slice(0, Number(limit));

    res.json(activities);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};
