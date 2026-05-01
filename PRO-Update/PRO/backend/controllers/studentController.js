import MealRecord from "../models/MealRecord.js";
import Menu from "../models/Menu.js";
import User from "../models/User.js";

export const getProfile = async (req, res) => {
  res.json({
    ...req.user.toObject(),
    hasFaceEmbedding: Array.isArray(req.user.faceEmbedding) && req.user.faceEmbedding.length === 128,
  });
};

export const updateFaceEmbedding = async (req, res) => {
  try {
    const { embedding } = req.body;
    if (!embedding || !Array.isArray(embedding) || embedding.length !== 128) {
      return res.status(400).json({ message: "Valid 128-length face embedding array is required" });
    }
    if (embedding.some((v) => Number.isNaN(Number(v)) || !Number.isFinite(Number(v)))) {
      return res.status(400).json({ message: "Embedding contains invalid values" });
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { faceEmbedding: embedding.map(Number) },
      { new: true }
    ).select("-password");

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json({
      message: "Face embedding updated successfully",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        hasFaceEmbedding: user.faceEmbedding && user.faceEmbedding.length > 0,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

export const getMealHistory = async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const skip = (Number(page) - 1) * Number(limit);

    const [records, total] = await Promise.all([
      MealRecord.find({ studentId: req.user._id })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      MealRecord.countDocuments({ studentId: req.user._id }),
    ]);

    res.json({
      data: records,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

export const getTodayMenu = async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const menu = await Menu.findOne({ date: today });
    if (!menu) {
      return res.json({ date: today.toDateString(), breakfast: "", lunch: "", dinner: "" });
    }

    res.json({
      date: menu.date?.toDateString() || today.toDateString(),
      breakfast: menu.breakfast?.main || "",
      lunch: menu.lunch?.main || "",
      dinner: menu.dinner?.main || "",
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

// Get meal status for a specific date
export const getMealStatus = async (req, res) => {
  try {
    const { date } = req.query;
    const targetDate = date ? new Date(date) : new Date();
    targetDate.setHours(0, 0, 0, 0);
    const nextDay = new Date(targetDate);
    nextDay.setDate(nextDay.getDate() + 1);

    const records = await MealRecord.find({
      studentId: req.user._id,
      createdAt: { $gte: targetDate, $lt: nextDay },
    });

    const status = {
      date: targetDate.toISOString().split('T')[0],
      breakfast: records.some(r => r.mealType === "Breakfast"),
      lunch: records.some(r => r.mealType === "Lunch"),
      dinner: records.some(r => r.mealType === "Dinner"),
    };

    res.json(status);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

// Get notifications for student
export const getNotifications = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    const notifications = [];

    // Check account status
    if (user.status === "inactive") {
      notifications.push({
        message: "የካፌ መግባትዎ ተከልክሏል። እባክዎ ከአስተዳዳሪ ጋር ያገናኙ።",
        type: "warning",
        date: new Date(),
      });
    }

    // Check if face is registered
    if (!user.faceEmbedding || user.faceEmbedding.length === 0) {
      notifications.push({
        message: "ፊትዎን ለመመዝገብ እባክዎ ወደ ፊት መመዝገብ ገጽ ይሂዱ።",
        type: "info",
        date: new Date(),
      });
    }

    // Get today's menu
    const today = new Date().toDateString();
    const menu = await Menu.findOne({ date: today });
    if (menu) {
      notifications.push({
        message: `የዛሬ ምናሌ ዝመና: ${menu.breakfast || "ቁርስ"}, ${menu.lunch || "ምሳ"}, ${menu.dinner || "እራት"}`,
        type: "info",
        date: new Date(),
      });
    }

    // Check meal status for today
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);
    
    const todayMeals = await MealRecord.find({
      studentId: req.user._id,
      createdAt: { $gte: todayStart, $lte: todayEnd },
    });

    if (todayMeals.length === 0) {
      notifications.push({
        message: "ዛሬ እስካሁን ምንም ምግብ አልተቀበሉም።",
        type: "info",
        date: new Date(),
      });
    }

    res.json(notifications);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};
