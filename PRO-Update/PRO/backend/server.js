import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";
import morgan from "morgan";
import helmet from "helmet";
import rateLimit from "express-rate-limit";

import authRoutes from "./routes/authRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import staffRoutes from "./routes/staffRoutes.js";
import studentRoutes from "./routes/studentRoutes.js";

dotenv.config();

const app = express();

// Middleware
app.use(helmet());
app.use(cors({
  origin: true,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
}));
app.use(express.json({ limit: "5mb" }));
app.use(morgan("dev"));

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many authentication attempts. Please try again later." },
});

// Database connection with retry logic
const MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017/cafe_system";
const MAX_RETRIES = 3;
const RETRY_DELAY = 5000; // 5 seconds

let connectionAttempts = 0;

const connectWithRetry = async () => {
  try {
    connectionAttempts++;
    await mongoose.connect(MONGO_URI);
    console.log("✅ MongoDB connected successfully");
    console.log(`📊 Database: ${mongoose.connection.name}`);
    connectionAttempts = 0; // Reset on success
  } catch (err) {
    console.error(`❌ MongoDB connection attempt ${connectionAttempts}/${MAX_RETRIES} failed:`, err.message);

    // Specific error guidance
    if (err.message.includes("IP that isn't whitelisted")) {
      console.log("\n🔴 IP WHITELIST ERROR - Fix this:");
      console.log("   1. Go to https://cloud.mongodb.com → Network Access");
      console.log("   2. Click '+ ADD IP ADDRESS'");
      console.log("   3. Click 'ADD CURRENT IP ADDRESS'");
      console.log("   4. Wait 1-2 minutes and retry\n");
    } else if (err.message.includes("authentication failed")) {
      console.log("\n🔴 AUTHENTICATION ERROR - Check your:");
      console.log("   - Username and password in MONGO_URI");
      console.log("   - Database user exists in Atlas\n");
    } else if (err.message.includes("getaddrinfo")) {
      console.log("\n🔴 NETWORK ERROR - Check your:");
      console.log("   - Internet connection");
      console.log("   - MongoDB Atlas cluster is running\n");
    }

    if (connectionAttempts < MAX_RETRIES) {
      console.log(`⏳ Retrying in ${RETRY_DELAY / 1000}s...`);
      setTimeout(connectWithRetry, RETRY_DELAY);
    } else {
      console.log("⚠️  Max retries reached. Server running in LIMITED MODE.");
      console.log("   Database features will not work until connection is restored.");
    }
  }
};

// Initial connection - disabled for demo mode
// connectWithRetry();

// Handle connection events - disabled for demo mode
// mongoose.connection.on("disconnected", () => {
//   console.log("⚠️  MongoDB disconnected - attempting to reconnect...");
//   if (connectionAttempts === 0) connectWithRetry();
// });

// mongoose.connection.on("error", (err) => {
//   console.error("❌ MongoDB runtime error:", err.message);
// });

// Routes
app.use("/api/auth", authLimiter, authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/staff", staffRoutes);
app.use("/api/student", studentRoutes);

app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    uptime: process.uptime(),
    database: mongoose.connection.readyState === 1 ? "connected" : "disconnected"
  });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📡 Health check: http://localhost:${PORT}/api/health`);
});