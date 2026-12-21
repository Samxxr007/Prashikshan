import express from "express";
import { streamResume } from "../controllers/studentProfileController.js";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { requireRole } from "../middleware/requireRole.js";
import { validateRequest } from "../middleware/validateRequest.js";
import { studentIdParamsSchema } from "../validation/studentSchemas.js";

const router = express.Router();

router.get(
  "/:id/resume",
  authMiddleware,
  requireRole("student", "industry", "admin"),
  validateRequest({ params: studentIdParamsSchema }),
  streamResume
);

export default router;
