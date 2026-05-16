import express from "express";
import { recognizeFace, getFaceRegistrationStats } from "../controllers/studentController.js";

const router = express.Router();

// POST /api/face/recognize - Public face recognition (no auth required)
router.post("/recognize", recognizeFace);

// GET /api/face/stats - Public face registration stats (no auth required)
router.get("/stats", getFaceRegistrationStats);

export default router;
