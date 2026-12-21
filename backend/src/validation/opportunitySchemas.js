import { z } from "zod";

const booleanQueryParam = z
  .union([z.boolean(), z.enum(["true", "false", "1", "0"])])
  .transform((v) => v === true || v === "true" || v === "1");

export const listOpportunitiesQuerySchema = z.object({
  q: z.string().trim().max(120).optional(),
  type: z.enum(["internship", "project", "fellowship"]).optional(),
  workMode: z.enum(["remote", "hybrid", "onsite"]).optional(),
  skill: z.string().trim().max(60).optional(),
  openOnly: booleanQueryParam.optional().default(true),
  sort: z.enum(["newest", "deadline", "match"]).optional().default("newest"),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export const opportunityIdParamsSchema = z.object({
  id: z.string().trim().min(1, "Opportunity ID is required").max(128),
});

export default {
  listOpportunitiesQuerySchema,
  opportunityIdParamsSchema,
};
