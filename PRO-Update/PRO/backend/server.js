import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";
import morgan from "morgan";
import helmet from "helmet";
import multer from "multer";
import rateLimit from "express-rate-limit";
import mongoSanitize from "express-mongo-sanitize";
import hpp from "hpp";
import compression from "compression";

import authRoutes from "./routes/authRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import staffRoutes from "./routes/staffRoutes.js";
import studentRoutes from "./routes/studentRoutes.js";
import faceRoutes from "./routes/faceRoutes.js";
import faceRegistrationRoutes from "./routes/faceRegistrationRoutes.js";
import fingerprintRoutes from "./routes/fingerprintRoutes.js";
import biometricRoutes from "./routes/biometricRoutes.js";

dotenv.config();

// Multer configuration for file uploads
const upload = multer({
  dest: 'uploads/',
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB max
  },
  fileFilter: (req, file, cb) => {
    // Only allow CSV files
    if (file.mimetype === 'text/csv' || file.originalname.endsWith('.csv')) {
      cb(null, true);
    } else {
      cb(new Error('Only CSV files are allowed'), false);
    }
  }
});

const isDevelopment = process.env.NODE_ENV !== "production";

// Rate limiting configurations
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: isDevelopment ? 1000 : 100, // Higher limit in local development
  message: 'Too many requests from this IP, please try again later',
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.path === "/health", // Never limit health checks
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: isDevelopment ? 100 : 10, // Avoid lockouts while testing locally
  skipSuccessfulRequests: true,
  message: 'Too many login attempts. Please try again after 15 minutes.',
  standardHeaders: true,
  legacyHeaders: false,
});

const app = express();
const CORS_ORIGINS = (process.env.CORS_ORIGINS || "http://localhost:5173,http://localhost:5174")
  .split(",")
  .map((v) => v.trim())
  .filter(Boolean);

// Middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
    },
  },
  crossOriginEmbedderPolicy: false,
}));

// Data sanitization against NoSQL query injection
app.use(mongoSanitize());

// Prevent parameter pollution
app.use(hpp());

// Compression
app.use(compression());
app.use(
  cors({
    origin: (origin, callback) => {
      // Allow same-origin/server-to-server requests with no origin header
      if (!origin) return callback(null, true);
      // Allow all localhost origins for development
      if (origin.includes('localhost') || origin.includes('127.0.0.1')) return callback(null, true);
      if (CORS_ORIGINS.includes(origin)) return callback(null, true);
      console.log('CORS blocked origin:', origin);
      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
  })
);
app.use(express.json({ limit: "5mb" }));
app.use(express.urlencoded({ extended: true, limit: "5mb" }));

// Apply rate limiting
app.use('/api/auth/login', authLimiter); // Strict limit for login
app.use('/api/', generalLimiter); // General limit for all API routes
app.use(morgan("dev"));

// Database connection - removed deprecated options
const MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017/cafe_system";

mongoose
  .connect(MONGO_URI)
  .then(() => {
    console.log("✅ MongoDB connected successfully");
    console.log(`📊 Database: ${mongoose.connection.name}`);
  })
  .catch((err) => {
    console.error("⚠️  MongoDB connection error:", err.message);
    console.log("ℹ️  Server will continue running. Some database features may not work.");
    console.log("ℹ️  To fix:");
    console.log("   1. Install MongoDB locally: https://www.mongodb.com/try/download/community");
    console.log("   2. Or use MongoDB Atlas (cloud): https://www.mongodb.com/cloud/atlas");
    console.log("   3. Set MONGO_URI in .env file if using cloud");
  });

// Handle connection events
mongoose.connection.on("disconnected", () => {
  console.log("⚠️  MongoDB disconnected");
});

mongoose.connection.on("error", (err) => {
  console.error("❌ MongoDB error:", err.message);
});

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/staff", staffRoutes);
app.use("/api/student", studentRoutes);
app.use("/api/face", faceRoutes);
app.use("/api/face-registration", faceRegistrationRoutes);
app.use("/api/fingerprint", fingerprintRoutes);
app.use("/api/biometric", biometricRoutes);

app.get("/api/health", (req, res) => {
  res.json({ 
    status: "ok", 
    uptime: process.uptime(),
    database: mongoose.connection.readyState === 1 ? "connected" : "disconnected",
    timestamp: new Date().toISOString()
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(err.status || 500).json({
    status: 'error',
    message: err.message || 'Internal server error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
});

// Handle unhandled routes
app.all('*', (req, res) => {
  res.status(404).json({
    status: 'fail',
    message: `Can't find ${req.originalUrl} on this server`
  });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📡 Health check: http://localhost:${PORT}/api/health`);
});