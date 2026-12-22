import express from "express";
import {
  getProfile,
  updateProfile,
  getDashboard,
  searchTalent,
  getTalentById,
} from "../controllers/industryProfileController.js";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { requireRole } from "../middleware/requireRole.js";
import { validateRequest } from "../middleware/validateRequest.js";
import {
  updateIndustryProfileSchema,
  talentQuerySchema,
  talentIdParamsSchema,
} from "../validation/industrySchemas.js";

const router = express.Router();

router.use(authMiddleware);

router.get("/profile", requireRole("industry"), getProfile);
router.put(
  "/profile",
  requireRole("industry"),
  validateRequest({ body: updateIndustryProfileSchema }),
  updateProfile
);
router.get("/dashboard", requireRole("industry"), getDashboard);
router.get(
  "/talent",
  requireRole("industry", "admin"),
  validateRequest({ query: talentQuerySchema }),
  searchTalent
);
router.get(
  "/talent/:id",
  requireRole("industry", "admin"),
  validateRequest({ params: talentIdParamsSchema }),
  getTalentById
);

export default router;
