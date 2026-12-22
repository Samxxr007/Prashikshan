import express from "express";
import {
  listMyApplications,
  withdrawApplication,
  updateApplicationStatus,
} from "../controllers/applicationController.js";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { requireRole } from "../middleware/requireRole.js";
import { validateRequest } from "../middleware/validateRequest.js";
import {
  applicationIdParamsSchema,
  updateApplicationStatusSchema,
} from "../validation/applicationSchemas.js";

const router = express.Router();

router.use(authMiddleware);

router.get("/mine", requireRole("student"), listMyApplications);
router.patch(
  "/:id/withdraw",
  requireRole("student"),
  validateRequest({ params: applicationIdParamsSchema }),
  withdrawApplication
);
router.patch(
  "/:id/status",
  requireRole("industry"),
  validateRequest({ params: applicationIdParamsSchema, body: updateApplicationStatusSchema }),
  updateApplicationStatus
);

export default router;
