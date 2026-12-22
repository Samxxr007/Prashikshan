import express from "express";
import {
  getAdminStats,
  listUsers,
  updateUserStatus,
  listCompanies,
  updateCompanyVerification,
  listOpportunities,
  moderateOpportunity,
  getReports,
  exportReportCsv,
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
  listCompaniesQuerySchema,
  updateCompanyVerificationSchema,
  listAdminOpportunitiesQuerySchema,
  moderateOpportunitySchema,
  resourceIdParamsSchema,
  reportExportQuerySchema,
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
router.get("/companies", validateRequest({ query: listCompaniesQuerySchema }), listCompanies);
router.patch(
  "/companies/:id/verification",
  validateRequest({ params: resourceIdParamsSchema, body: updateCompanyVerificationSchema }),
  updateCompanyVerification
);
router.get(
  "/opportunities",
  validateRequest({ query: listAdminOpportunitiesQuerySchema }),
  listOpportunities
);
router.patch(
  "/opportunities/:id/moderation",
  validateRequest({ params: resourceIdParamsSchema, body: moderateOpportunitySchema }),
  moderateOpportunity
);
router.get("/reports", getReports);
router.get(
  "/reports/export",
  validateRequest({ query: reportExportQuerySchema }),
  exportReportCsv
);
router.post("/admins", validateRequest({ body: provisionAdminSchema }), provisionAdmin);
router.get("/audit-logs", validateRequest({ query: auditLogsQuerySchema }), listAuditLogs);

export default router;
