import express from "express";
import { listMyApplications, withdrawApplication } from "../controllers/applicationController.js";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { requireRole } from "../middleware/requireRole.js";
import { validateRequest } from "../middleware/validateRequest.js";
import { applicationIdParamsSchema } from "../validation/applicationSchemas.js";

const router = express.Router();

router.use(authMiddleware, requireRole("student"));

router.get("/mine", listMyApplications);
router.patch(
  "/:id/withdraw",
  validateRequest({ params: applicationIdParamsSchema }),
  withdrawApplication
);

export default router;
