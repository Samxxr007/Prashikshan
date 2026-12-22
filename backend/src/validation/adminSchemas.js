import { z } from "zod";
import { passwordComplexitySchema } from "./authSchemas.js";

export const provisionAdminSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email("Valid email address is required").max(254),
  password: passwordComplexitySchema,
});

export const listUsersQuerySchema = z.object({
  role: z.enum(["student", "industry", "admin"]).optional(),
  status: z.enum(["active", "suspended", "archived"]).optional(),
  q: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const updateUserStatusSchema = z.object({
  status: z.enum(["active", "suspended", "archived"]),
  reason: z.string().trim().max(500).optional(),
});

export const userIdParamsSchema = z.object({
  id: z.string().trim().min(1, "User ID is required").max(128),
});

export const auditLogsQuerySchema = z.object({
  actorId: z.string().trim().max(128).optional(),
  action: z.string().trim().max(128).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const listCompaniesQuerySchema = z.object({
  verificationStatus: z.enum(["pending", "verified", "rejected"]).optional(),
  q: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const updateCompanyVerificationSchema = z.object({
  verificationStatus: z.enum(["pending", "verified", "rejected"]),
  moderationNote: z.string().trim().max(500).optional().default(""),
});

export const listAdminOpportunitiesQuerySchema = z.object({
  status: z.enum(["draft", "published", "closed", "archived"]).optional(),
  moderationStatus: z.enum(["pending", "approved", "rejected"]).optional(),
  q: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const moderateOpportunitySchema = z.object({
  moderationStatus: z.enum(["pending", "approved", "rejected"]),
  status: z.enum(["draft", "published", "closed", "archived"]).optional(),
  reason: z.string().trim().max(500).optional().default(""),
});

export const resourceIdParamsSchema = z.object({
  id: z.string().trim().min(1, "Resource ID is required").max(128),
});

export const reportExportQuerySchema = z.object({
  dataset: z.enum(["summary", "opportunities", "applications", "companies"]).default("summary"),
});

export default {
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
};
