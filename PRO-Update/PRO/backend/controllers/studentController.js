import MealRecord from "../models/MealRecord.js";
import Menu from "../models/Menu.js";
import User from "../models/User.js";
import Notification from "../models/Notification.js";
import faceRecognitionService from "../services/faceRecognitionService.js";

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
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const menu = await Menu.findOne({ date: today }).maxTimeMS(5000);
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
    }).maxTimeMS(5000);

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
    const user = await User.findById(req.user._id);
    const notifications = [];

    // Check account status
    if (user.status === "inactive") {
      notifications.push({
        message: "የካፌ መግባትዎ ተከልክሏል። እባክዎ ከአስተዳዳሪ ጋር ያገናኙ።",
        type: "warning",
        date: new Date(),
        source: "system",
      });
    }

    // Check if face is registered
    if (!user.faceEmbedding || user.faceEmbedding.length === 0) {
      notifications.push({
        message: "ፊትዎን ለመመዝገብ እባክዎ ወደ ፊት መመዝገብ ገጽ ይሂዱ።",
        type: "info",
        date: new Date(),
        source: "system",
      });
    }

    // Get today's menu
    const today = new Date().toDateString();
    const menu = await Menu.findOne({ date: today }).maxTimeMS(2000);
    if (menu) {
      notifications.push({
        message: `የዛሬ ምናሌ ዝመና: ${menu.breakfast || "ቁርስ"}, ${menu.lunch || "ምሳ"}, ${menu.dinner || "እራት"}`,
        type: "info",
        date: new Date(),
        source: "system",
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
    }).maxTimeMS(2000);

    if (todayMeals.length === 0) {
      notifications.push({
        message: "ዛሬ እስካሁን ምንም ምግብ አልተቀበሉም።",
        type: "info",
        date: new Date(),
        source: "system",
      });
    }

    // Include staff-created notifications relevant to this student's group.
    const studentAudience = user.isCafeStudent
      ? user.isSpecialCase
        ? "special-cafe"
        : "cafe"
      : "non-cafe";

    const staffNotifications = await Notification.find({
      source: { $in: ["staff", "system"] },
      audience: { $in: [studentAudience, "all"] },
    })
      .sort({ createdAt: -1 })
      .limit(10).maxTimeMS(2000);

    for (const n of staffNotifications) {
      notifications.push({
        message: n.message,
        type: n.type,
        date: n.createdAt,
        source: "staff",
      });
    }

    res.json(notifications);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

// Face Recognition Functions

export const recognizeFace = async (req, res) => {
  try {
    const { embedding, options = {} } = req.body;
    
    if (!embedding || !Array.isArray(embedding) || embedding.length !== 128) {
      return res.status(400).json({ 
        message: "Valid 128-length face embedding array is required" 
      });
    }

    const result = await faceRecognitionService.findMatchingFaces(embedding, options);
    
    res.json({
      success: true,
      ...result,
      timestamp: new Date().toISOString()
    });

  } catch (err) {
    console.error("Face recognition error:", err);
    res.status(500).json({ message: err.message || "Face recognition failed" });
  }
};

export const verifyFace = async (req, res) => {
  try {
    const { userId, embedding } = req.body;
    
    if (!userId || !embedding) {
      return res.status(400).json({ 
        message: "User ID and face embedding are required" 
      });
    }

    if (!Array.isArray(embedding) || embedding.length !== 128) {
      return res.status(400).json({ 
        message: "Valid 128-length face embedding array is required" 
      });
    }

    const result = await faceRecognitionService.verifyUserFace(userId, embedding);
    
    res.json({
      success: true,
      ...result,
      timestamp: new Date().toISOString()
    });

  } catch (err) {
    console.error("Face verification error:", err);
    res.status(500).json({ message: err.message || "Face verification failed" });
  }
};

export const getFaceRegistrationStats = async (req, res) => {
  try {
    const stats = await faceRecognitionService.getFaceRegistrationStats();
    
    res.json({
      success: true,
      ...stats,
      timestamp: new Date().toISOString()
    });

  } catch (err) {
    console.error("Face stats error:", err);
    res.status(500).json({ message: err.message || "Failed to get statistics" });
  }
};
