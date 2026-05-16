import User from "../models/User.js";
import MealRecord from "../models/MealRecord.js";
import Menu from "../models/Menu.js";
import Notification from "../models/Notification.js";
import StoreUsageLog from "../models/StoreUsageLog.js";
import bcrypt from "bcryptjs";

const ADMIN_BROADCAST_AUDIENCES = new Set([
  "cafe",
  "special-cafe",
  "admin",
  "staff",
  "all",
]);

const VALID_IMPORT_YEARS = new Set([
  "1st Year",
  "2nd Year",
  "3rd Year",
  "4th Year",
  "5th Year",
  "Graduate",
]);

const normalizeImportPasswordField = (v) => {
  if (v === undefined || v === null) return "";
  return String(v).trim();
};

/** Default login: sanitized student name + @ + 001, 002, 003 … (per successful import row). */
const buildImportDefaultPassword = (name, sequence) => {
  const base = String(name || "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
  const safeBase = base || "student";
  return `${safeBase}@${String(sequence).padStart(3, "0")}`;
};

// Admin gets list of all students
export const getStudents = async (req, res) => {
  try {
    const { page = 1, limit = 20, search = "", userType, status } = req.query;
    
    // Build filter
    const filter = { role: "Student" };
    
    if (userType) {
      filter.userType = userType;
    }
    
    if (status) {
      filter.status = status;
    }
    
    // Build search filter
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
        { studentId: { $regex: search, $options: "i" } },
        { registrarId: { $regex: search, $options: "i" } },
        { department: { $regex: search, $options: "i" } }
      ];
    }
    
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;
    
    // Get total count for pagination
    const total = await User.countDocuments(filter);
    
    // Get students with pagination
    const students = await User.find(filter)
      .select("-password -faceEmbedding")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum);
    
    res.json({
      students,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum),
        hasNext: pageNum * limitNum < total,
        hasPrev: pageNum > 1
      },
      search: {
        query: search,
        filtered: search ? total : null
      },
      filters: {
        userType,
        status
      }
    });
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
      department,
      year,
      program,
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
      department,
      year,
      program,
      userType: 'cafe',
      canLogin: true,
    });

    res.status(201).json({
      id: student._id,
      name: student.name,
      email: student.email,
      isCafeStudent: student.isCafeStudent,
      registrarId: student.registrarId,
      department: student.department,
      year: student.year,
      program: student.program,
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

    let passwordSequence = 1;

    for (let i = 0; i < students.length; i += 1) {
      const row = students[i] || {};
      const index = i + 1;

      try {
        const name = String(row.name || "").trim();
        const email = String(row.email || "").trim().toLowerCase();
        const studentId = row.studentId ? String(row.studentId).trim() : undefined;
        const registrarId = row.registrarId ? String(row.registrarId).trim() : undefined;
        const department = row.department ? String(row.department).trim() : undefined;
        const yearRaw = row.year ? String(row.year).trim() : "";
        const year = yearRaw && VALID_IMPORT_YEARS.has(yearRaw) ? yearRaw : undefined;
        const program = row.program ? String(row.program).trim() : undefined;
        const rawStatus = row.status ? String(row.status).trim().toLowerCase() : "";

        if (!name || !email) {
          results.skipped += 1;
          results.errors.push({ index, message: "Missing required name/email" });
          continue;
        }

        const generatedPassword = buildImportDefaultPassword(name, passwordSequence);
        const providedPassword = normalizeImportPasswordField(row.password);
        const providedDefaultPassword = normalizeImportPasswordField(row.defaultPassword);
        const selectedPassword = providedPassword || providedDefaultPassword || generatedPassword;
        const hashedPassword = await bcrypt.hash(selectedPassword, 10);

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
          existing.userType = "cafe";
          existing.isCafeStudent = true;
          existing.canLogin = true;
          existing.password = hashedPassword;
          existing.mustChangePassword = true;
          existing.defaultLoginPassword = selectedPassword;
          existing.status = ["active", "inactive", "suspended", "graduated"].includes(rawStatus)
            ? rawStatus
            : existing.status || "active";
          if (studentId) existing.studentId = studentId;
          if (registrarId) existing.registrarId = registrarId;
          if (department) existing.department = department;
          if (year) existing.year = year;
          if (program) existing.program = program;
          existing.lastModifiedById = req.user._id;
          await existing.save();
          passwordSequence += 1;
          results.updated += 1;
          continue;
        }

        await User.create({
          name,
          email,
          password: hashedPassword,
          role: "Student",
          userType: "cafe",
          isCafeStudent: true,
          canLogin: true,
          mustChangePassword: true,
          defaultLoginPassword: selectedPassword,
          status: ["active", "inactive", "suspended", "graduated"].includes(rawStatus)
            ? rawStatus
            : "active",
          studentId,
          registrarId,
          department,
          year,
          program,
          createdById: req.user._id,
          lastModifiedById: req.user._id,
        });
        passwordSequence += 1;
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
      defaultPasswordPattern:
        "sanitizedStudentName@001 (001, 002, 003 … increase for each successfully imported row; omit CSV password to use this)",
      passwordSource:
        "If row.password or row.defaultPassword is non-empty, that value is used; otherwise sanitizedName@001 pattern is used.",
      passwordPolicy: "Imported students must change password after first login.",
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
      .populate("studentId", "name email studentId department year")
      .populate("verifiedBy", "name email")
      .sort({ createdAt: -1 })
      .limit(2500);

    const totalMeals = records.length;
    const byMealType = records.reduce(
      (acc, r) => {
        acc[r.mealType] = (acc[r.mealType] || 0) + 1;
        return acc;
      },
      {}
    );

    const mealDetails = records.map((r) => {
      const when = r.verificationTime || r.createdAt;
      const verifiedByName =
        r.verifiedBy && typeof r.verifiedBy === "object" && r.verifiedBy.name
          ? r.verifiedBy.name
          : "";
      return {
        id: r._id,
        studentName: r.studentId?.name || "",
        studentNumber: r.studentId?.studentId || "",
        email: r.studentId?.email || "",
        department: r.studentId?.department || "",
        year: r.studentId?.year || "",
        mealType: r.mealType,
        servingLocation: r.servingLocation || "",
        verificationMethod: r.verificationMethod || "face",
        verifiedAt: when,
        verifiedByName,
        date: r.date,
      };
    });

    const usageLogs = await StoreUsageLog.find({ usedAt: { $gte: start, $lte: end } })
      .populate("supplyId", "name unit")
      .lean();

    const storeUsageBySupply = {};
    for (const log of usageLogs) {
      const sup = log.supplyId;
      if (!sup?._id) continue;
      const sid = String(sup._id);
      if (!storeUsageBySupply[sid]) {
        storeUsageBySupply[sid] = { name: sup.name, unit: sup.unit, totalQuantityUsed: 0 };
      }
      storeUsageBySupply[sid].totalQuantityUsed += log.quantity || 0;
    }
    const storeUsageSummary = Object.values(storeUsageBySupply).sort((a, b) =>
      String(a.name).localeCompare(String(b.name))
    );

    // Get defaulter students (students who haven't taken meals in last 7 days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const activeStudents = await User.find({ role: "Student", status: "active", isCafeStudent: true });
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
      mealDetails,
      storeUsageSummary,
      defaulters,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

// Admin / system broadcast: multiple audiences via checklist
export const createAdminNotificationBroadcast = async (req, res) => {
  try {
    const { message, type = "info", audiences } = req.body;

    if (!message || typeof message !== "string" || !message.trim()) {
      return res.status(400).json({ message: "Message is required" });
    }

    const rawList = Array.isArray(audiences) ? audiences : [];
    let normalizedAudiences = [
      ...new Set(
        rawList
          .map((a) => String(a || "").toLowerCase().trim())
          .filter((a) => ADMIN_BROADCAST_AUDIENCES.has(a))
      ),
    ].filter((a) => a !== "non-cafe");

    if (normalizedAudiences.includes("all")) {
      normalizedAudiences = ["cafe", "special-cafe", "staff", "admin"];
    }

    normalizedAudiences = [...new Set(normalizedAudiences)];

    if (normalizedAudiences.length === 0) {
      return res.status(400).json({ message: "Select at least one recipient group" });
    }

    const normalizedType = String(type || "info").toLowerCase();
    if (!["info", "warning", "success", "error"].includes(normalizedType)) {
      return res.status(400).json({ message: "Invalid notification type" });
    }

    const notifications = await Promise.all(
      normalizedAudiences.map((audience) =>
        Notification.create({
          message: message.trim(),
          type: normalizedType,
          audience,
          source: "system",
          createdBy: req.user._id,
        })
      )
    );

    res.status(201).json({ count: notifications.length, notifications });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

export const getAdminInboxNotifications = async (req, res) => {
  try {
    const { limit = 100 } = req.query;
    const notifications = await Notification.find({ audience: "admin" })
      .populate("createdBy", "name role")
      .sort({ createdAt: -1 })
      .limit(Number(limit));
    res.json(notifications);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

export const getUsersFilterMeta = async (req, res) => {
  try {
    const departments = await User.distinct("department", {
      department: { $nin: [null, "", undefined] },
    });
    const years = await User.distinct("year", {
      year: { $nin: [null, "", undefined] },
    });
    res.json({
      departments: departments.filter(Boolean).sort((a, b) => String(a).localeCompare(String(b))),
      years: years.filter(Boolean).sort((a, b) => String(a).localeCompare(String(b))),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

export const getAdminDashboard = async (req, res) => {
  try {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);

    const [
      todayMealCount,
      activeCafeStudents,
      fingerprintRegistered,
      faceRegistered,
      todayFp,
      todayFace,
      staffCount,
    ] = await Promise.all([
      MealRecord.countDocuments({ createdAt: { $gte: todayStart, $lte: todayEnd } }),
      User.countDocuments({ role: "Student", status: "active", isCafeStudent: true }),
      User.countDocuments({ role: "Student", fingerprintRegistered: true }),
      User.countDocuments({
        role: "Student",
        $or: [{ faceRegistered: true }, { faceEmbedding: { $exists: true, $ne: [] } }],
      }),
      MealRecord.countDocuments({
        createdAt: { $gte: todayStart, $lte: todayEnd },
        verificationMethod: "fingerprint",
      }),
      MealRecord.countDocuments({
        createdAt: { $gte: todayStart, $lte: todayEnd },
        verificationMethod: "face",
      }),
      User.countDocuments({ role: "CafeStaff" }),
    ]);

    res.json({
      todayMeals: todayMealCount,
      activeCafeStudents,
      fingerprintRegisteredStudents: fingerprintRegistered,
      faceRegisteredStudents: faceRegistered,
      todayVerifications: todayFp + todayFace,
      staffCount,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

// Get all users (for admin user management)
export const getAllUsers = async (req, res) => {
  try {
    const { role, page = 1, limit = 20, search = "", department, year } = req.query;

    // Build filter
    const filter = {};
    if (role) {
      filter.role = role;
    }
    if (department && String(department).trim()) {
      filter.department = String(department).trim();
    }
    if (year && String(year).trim()) {
      filter.year = String(year).trim();
    }
    
    // Build search filter
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
        { studentId: { $regex: search, $options: "i" } },
        { registrarId: { $regex: search, $options: "i" } },
        { department: { $regex: search, $options: "i" } }
      ];
    }
    
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;
    
    // Get total count for pagination
    const total = await User.countDocuments(filter);
    
    // Get users with pagination
    const users = await User.find(filter)
      .select("-password -faceEmbedding")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum);
    
    res.json({
      users,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum),
        hasNext: pageNum * limitNum < total,
        hasPrev: pageNum > 1
      },
      search: {
        query: search,
        filtered: search ? total : null
      }
    });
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

    const computeUserType = (u) => {
      if (!u) return "";
      if (u.role !== "Student") return u.role || "";
      const isSpecial = !!u.isSpecialCase;
      if (u.isCafeStudent && isSpecial) return "special-cafe";
      if (u.isCafeStudent) return "cafe";
      return "non-cafe";
    };

    // Meal records
    const mealActivities = await MealRecord.find()
      .populate("studentId", "name email role isCafeStudent isSpecialCase")
      .populate("verifiedBy", "name email role")
      .sort({ createdAt: -1 })
      .limit(Number(limit))
      .select("studentId mealType verifiedBy createdAt");

    // User creations
    const userActivities = await User.find()
      .sort({ createdAt: -1 })
      .limit(Number(limit))
      .select("name email role status createdAt isCafeStudent isSpecialCase faceRegistered faceRegistrationDate");

    // Published menus
    const menuActivities = await Menu.find({ status: "published" })
      .populate("createdBy", "name role")
      .sort({ createdAt: -1 })
      .limit(Number(limit))
      .select("date status breakfast lunch dinner createdBy createdAt");

    // Face registrations
    const faceActivities = await User.find({
      faceRegistered: true,
      faceRegistrationDate: { $ne: null },
    })
      .sort({ faceRegistrationDate: -1 })
      .limit(Number(limit))
      .select("name role isCafeStudent isSpecialCase faceRegistrationDate createdAt");

    // Special-case registrations (includes non-cafe special cases)
    const specialCaseActivities = await User.find({ isSpecialCase: true })
      .sort({ createdAt: -1 })
      .limit(Number(limit))
      .select("name role isCafeStudent isSpecialCase createdAt");

    const events = [
      ...mealActivities.map((r) => {
        const student = r.studentId;
        return {
          type: "meal_recorded",
          user: student?.name || "Unknown",
          userType: computeUserType(student),
          description: `${student?.name || "Unknown"} received ${r.mealType}`,
          timestamp: r.createdAt,
        };
      }),
      ...userActivities.map((u) => ({
        type: "user_created",
        user: u.name,
        userType: computeUserType(u),
        description: `${u.role} account created: ${u.name}`,
        timestamp: u.createdAt,
      })),
      ...menuActivities.map((m) => {
        const dateStr = m.date ? m.date.toISOString().split("T")[0] : "";
        const breakfastMain = m.breakfast?.main || "N/A";
        const lunchMain = m.lunch?.main || "N/A";
        const dinnerMain = m.dinner?.main || "N/A";
        return {
          type: "menu_published",
          user: m.createdBy?.name || "System",
          userType: m.createdBy?.role || "Admin",
          description: `Menu published for ${dateStr}: Breakfast ${breakfastMain}, Lunch ${lunchMain}, Dinner ${dinnerMain}`,
          timestamp: m.createdAt,
        };
      }),
      ...faceActivities.map((u) => ({
        type: "face_registered",
        user: u.name,
        userType: computeUserType(u),
        description: `Face registered: ${u.name}`,
        timestamp: u.faceRegistrationDate,
      })),
      ...specialCaseActivities.map((u) => ({
        type: "special_case_registered",
        user: u.name,
        userType: computeUserType(u),
        description: `Special-case registered: ${u.name}`,
        timestamp: u.createdAt,
      })),
    ]
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      .slice(0, Number(limit));

    res.json(events);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

// Advanced search for users
export const searchUsers = async (req, res) => {
  try {
    const { 
      query, 
      role, 
      userType, 
      status, 
      department, 
      canLogin,
      page = 1, 
      limit = 20 
    } = req.query;

    if (!query) {
      return res.status(400).json({ message: "Search query is required" });
    }

    // Build filter
    const filter = {};
    
    if (role) filter.role = role;
    if (userType) filter.userType = userType;
    if (status) filter.status = status;
    if (department) filter.department = { $regex: department, $options: "i" };
    if (canLogin !== undefined) filter.canLogin = canLogin === "true";

    // Build search filter
    filter.$or = [
      { name: { $regex: query, $options: "i" } },
      { email: { $regex: query, $options: "i" } },
      { studentId: { $regex: query, $options: "i" } },
      { registrarId: { $regex: query, $options: "i" } },
      { department: { $regex: query, $options: "i" } },
      { phone: { $regex: query, $options: "i" } }
    ];

    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    // Get total count for pagination
    const total = await User.countDocuments(filter);

    // Get users with pagination
    const users = await User.find(filter)
      .select("-password -faceEmbedding")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum);

    res.json({
      users,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum),
        hasNext: pageNum * limitNum < total,
        hasPrev: pageNum > 1
      },
      search: {
        query,
        filtered: total,
        filters: {
          role,
          userType,
          status,
          department,
          canLogin
        }
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

// Parse CSV content into array of objects
const parseCSV = (csvContent) => {
  const lines = csvContent.trim().split('\n');
  if (lines.length < 2) return [];
  
  const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, ''));
  const rows = [];
  
  for (let i = 1; i < lines.length; i++) {
    if (!lines[i].trim()) continue;
    
    const values = lines[i].split(',').map(v => v.trim().replace(/^"|"$/g, ''));
    const row = {};
    
    headers.forEach((header, index) => {
      row[header] = values[index] || '';
    });
    
    rows.push(row);
  }
  
  return rows;
};

// Import students from registrar CSV
export const importStudentsFromRegistrar = async (req, res) => {
  try {
    if (!req.file && !req.body.csvData) {
      return res.status(400).json({ message: "No CSV file or data provided" });
    }

    // Get CSV content from file or body
    let csvContent;
    if (req.file) {
      csvContent = req.file.buffer.toString('utf-8');
    } else {
      csvContent = req.body.csvData;
    }

    const students = parseCSV(csvContent);
    
    if (students.length === 0) {
      return res.status(400).json({ message: "No valid student data found in CSV" });
    }

    const results = {
      imported: 0,
      skipped: 0,
      errors: [],
      defaultPassword: "defaultPassword@123"
    };

    const requiredFields = ['name', 'email', 'studentId', 'registrarId', 'department', 'year', 'program', 'status'];
    
    for (let i = 0; i < students.length; i++) {
      const student = students[i];
      const rowNum = i + 2; // +2 because header is row 1

      // Check required fields
      const missingFields = requiredFields.filter(field => !student[field]);
      if (missingFields.length > 0) {
        results.errors.push(`Row ${rowNum}: Missing required fields: ${missingFields.join(', ')}`);
        results.skipped++;
        continue;
      }

      // Validate institutional email
      if (!student.email.endsWith('@bdu.edu.et')) {
        results.errors.push(`Row ${rowNum}: Email must be institutional (@bdu.edu.et)`);
        results.skipped++;
        continue;
      }

      // Check for existing student
      const existingStudent = await User.findOne({
        $or: [
          { email: student.email },
          { studentId: student.studentId },
          { registrarId: student.registrarId }
        ]
      });

      if (existingStudent) {
        results.errors.push(`Row ${rowNum}: Student already exists (${student.email} or ${student.studentId})`);
        results.skipped++;
        continue;
      }

      // Generate password
      let password = student.password;
      if (!password) {
        // Use name-based pattern: studentName@001, @002...
        password = buildImportDefaultPassword(student.name, results.imported + 1);
        results.defaultPassword = password; // Store last generated password
      }

      // Hash password
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(password, salt);

      // Create new student
      const newStudent = new User({
        name: student.name,
        email: student.email,
        password: hashedPassword,
        role: 'Student',
        userType: 'Student',
        studentId: student.studentId,
        registrarId: student.registrarId,
        department: student.department,
        year: student.year,
        program: student.program,
        status: student.status.toLowerCase() === 'active' ? 'active' : 'inactive',
        isCafeStudent: true,
        canLogin: true,
        loginAttempts: 0,
        biometricRegistered: false,
        fingerprintRegistered: false
      });

      await newStudent.save();
      results.imported++;
    }

    res.json({
      message: `Import completed: ${results.imported} imported, ${results.skipped} skipped`,
      ...results,
      totalProcessed: students.length
    });

  } catch (err) {
    console.error('Import students error:', err);
    res.status(500).json({ message: "Error importing students", error: err.message });
  }
};
