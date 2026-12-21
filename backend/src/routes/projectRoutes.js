import express from "express";
import { createProject, getProjects } from "../controllers/projectController.js";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { requireRole } from "../middleware/requireRole.js";

const router = express.Router();

router.post("/", authMiddleware, requireRole("industry"), createProject);
router.get("/", authMiddleware, getProjects);

export default router;
