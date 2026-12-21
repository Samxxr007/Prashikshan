import express from "express";
import {
  getAdminStats,
  listUsers,
  updateUserStatus,
  provisionAdmin,
  listAuditLogs,
} from "../controllers/adminController.js";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { requireRole } from "../middleware/requireRole.js";
import { validateRequest } from "../middleware/validateRequest.js";
import {
  provisionAdminSchema,
  listUsersQuerySchema,
  updateUserStatusSchema,
  userIdParamsSchema,
  auditLogsQuerySchema,
} from "../validation/adminSchemas.js";

const router = express.Router();

router.use(authMiddleware, requireRole("admin"));

router.get("/stats", getAdminStats);
router.get("/users", validateRequest({ query: listUsersQuerySchema }), listUsers);
router.patch(
  "/users/:id/status",
  validateRequest({ params: userIdParamsSchema, body: updateUserStatusSchema }),
  updateUserStatus
);
router.post("/admins", validateRequest({ body: provisionAdminSchema }), provisionAdmin);
router.get("/audit-logs", validateRequest({ query: auditLogsQuerySchema }), listAuditLogs);

export default router;
