import express from "express";
import {
  generateRoadmap,
  generateQuiz,
  saveRoadmapProgress,
  getSavedRoadmap,
} from "../controllers/aiController.js";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { requireRole } from "../middleware/requireRole.js";
import { aiLimiter } from "../config/rateLimit.js";

const router = express.Router();

router.use(authMiddleware, requireRole("student"));

router.post("/roadmap", aiLimiter, generateRoadmap);
router.post("/test", aiLimiter, generateQuiz);
router.post("/roadmap/save", saveRoadmapProgress);
router.get("/roadmap/:skill", getSavedRoadmap);

export default router;
