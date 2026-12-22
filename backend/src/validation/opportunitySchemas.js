import { z } from "zod";

const booleanQueryParam = z
  .union([z.boolean(), z.enum(["true", "false", "1", "0"])])
  .transform((v) => v === true || v === "true" || v === "1");

const isoDateString = z
  .string()
  .trim()
  .refine((val) => !Number.isNaN(Date.parse(val)), "Deadline must be a valid ISO date");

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

export const myOpportunitiesQuerySchema = z.object({
  status: z.enum(["draft", "published", "closed", "archived"]).optional(),
});

export const opportunityIdParamsSchema = z.object({
  id: z.string().trim().min(1, "Opportunity ID is required").max(128),
});

export const createOpportunitySchema = z
  .object({
    title: z.string().trim().min(3, "Title must be at least 3 characters").max(160),
    description: z.string().trim().min(20, "Description must be at least 20 characters").max(5000),
    type: z.enum(["internship", "project", "fellowship"]),
    workMode: z.enum(["remote", "hybrid", "onsite"]),
    location: z.string().trim().max(120).optional().default(""),
    stipend: z.string().trim().max(80).optional().default(""),
    durationWeeks: z.coerce.number().int().min(1).max(104).optional().default(8),
    requiredSkills: z
      .array(z.string().trim().min(1).max(60))
      .min(1, "At least 1 required skill must be specified")
      .max(20, "Cannot exceed 20 required skills"),
    deadline: isoDateString,
    status: z.enum(["draft", "published"]).optional().default("draft"),
  })
  .superRefine((data, ctx) => {
    if (data.status === "published" && new Date(data.deadline).getTime() <= Date.now()) {
      ctx.addIssue({
        code: "custom",
        path: ["deadline"],
        message: "Deadline must be in the future when publishing an opportunity",
      });
    }
  });

export const updateOpportunitySchema = z.object({
  title: z.string().trim().min(3, "Title must be at least 3 characters").max(160).optional(),
  description: z.string().trim().min(20, "Description must be at least 20 characters").max(5000).optional(),
  type: z.enum(["internship", "project", "fellowship"]).optional(),
  workMode: z.enum(["remote", "hybrid", "onsite"]).optional(),
  location: z.string().trim().max(120).optional(),
  stipend: z.string().trim().max(80).optional(),
  durationWeeks: z.coerce.number().int().min(1).max(104).optional(),
  requiredSkills: z
    .array(z.string().trim().min(1).max(60))
    .min(1, "At least 1 required skill must be specified")
    .max(20, "Cannot exceed 20 required skills")
    .optional(),
  deadline: isoDateString.optional(),
  status: z.enum(["draft", "published", "closed", "archived"]).optional(),
});

export const listOpportunityApplicationsQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  status: z
    .enum(["Submitted", "Under review", "Shortlisted", "Accepted", "Rejected", "Withdrawn"])
    .optional(),
});

export default {
  listOpportunitiesQuerySchema,
  myOpportunitiesQuerySchema,
  opportunityIdParamsSchema,
  createOpportunitySchema,
  updateOpportunitySchema,
  listOpportunityApplicationsQuerySchema,
};
