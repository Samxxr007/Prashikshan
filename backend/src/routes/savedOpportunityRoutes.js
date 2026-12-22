import express from "express";
import { listSavedOpportunities } from "../controllers/savedOpportunityController.js";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { requireRole } from "../middleware/requireRole.js";

const router = express.Router();

router.use(authMiddleware, requireRole("student"));

router.get("/", listSavedOpportunities);

export default router;
