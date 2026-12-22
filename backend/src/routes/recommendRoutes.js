import express from "express";
import { getRecommendations } from "../controllers/recommendController.js";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { requireRole } from "../middleware/requireRole.js";

const router = express.Router();

router.get("/", authMiddleware, requireRole("student"), getRecommendations);

export default router;
