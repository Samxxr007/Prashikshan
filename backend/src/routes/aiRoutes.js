import express from "express";
import {
  getAiStatus,
  generateRoadmap,
  listSavedRoadmaps,
  saveRoadmapProgress,
  getSavedRoadmap,
  listAssessmentCatalog,
  startAssessment,
  submitAssessment,
  listAssessmentAttempts,
} from "../controllers/aiController.js";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { requireRole } from "../middleware/requireRole.js";
import { aiLimiter } from "../config/rateLimit.js";

const router = express.Router();

router.use(authMiddleware, requireRole("student"));

router.get("/status", getAiStatus);
router.post("/roadmap", aiLimiter, generateRoadmap);
router.get("/roadmaps", listSavedRoadmaps);
router.post("/roadmap/save", saveRoadmapProgress);
router.get("/roadmap/:skill", getSavedRoadmap);

router.get("/assessments/catalog", listAssessmentCatalog);
router.post("/assessments/start", startAssessment);
router.post("/assessments/:attemptId/submit", submitAssessment);
router.get("/assessments/attempts", listAssessmentAttempts);

export default router;
