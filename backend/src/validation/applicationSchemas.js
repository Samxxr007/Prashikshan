import { z } from "zod";

export const applyOpportunitySchema = z.object({
  coverNote: z.string().trim().max(2000, "Cover note must be at most 2000 characters").optional().default(""),
});

export const applicationIdParamsSchema = z.object({
  id: z.string().trim().min(1, "Application ID is required").max(260),
});

export const updateApplicationStatusSchema = z.object({
  status: z.enum(["Under review", "Shortlisted", "Accepted", "Rejected"], {
    message: "Status must be one of: Under review, Shortlisted, Accepted, Rejected",
  }),
  industryNotes: z.string().trim().max(2000, "Notes must be at most 2000 characters").optional(),
});

export default {
  applyOpportunitySchema,
  applicationIdParamsSchema,
  updateApplicationStatusSchema,
};
