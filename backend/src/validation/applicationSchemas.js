import { z } from "zod";

export const applyOpportunitySchema = z.object({
  coverNote: z.string().trim().max(2000, "Cover note must be at most 2000 characters").optional().default(""),
});

export const applicationIdParamsSchema = z.object({
  id: z.string().trim().min(1, "Application ID is required").max(260),
});

export default {
  applyOpportunitySchema,
  applicationIdParamsSchema,
};
