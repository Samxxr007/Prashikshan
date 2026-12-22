import { z } from "zod";

const optionalUrl = z
  .string()
  .trim()
  .max(300)
  .refine(
    (val) => val === "" || /^https?:\/\/.+/i.test(val),
    "Website must be a valid http:// or https:// URL"
  );

const optionalEmail = z
  .string()
  .trim()
  .max(254)
  .refine((val) => val === "" || z.string().email().safeParse(val).success, "Invalid email address");

export const updateIndustryProfileSchema = z.object({
  companyName: z.string().trim().min(2, "Company name must be at least 2 characters").max(160).optional(),
  industry: z.string().trim().max(120).optional(),
  location: z.string().trim().max(120).optional(),
  website: optionalUrl.optional(),
  bio: z.string().trim().max(2000).optional(),
  contactName: z.string().trim().max(120).optional(),
  contactEmail: optionalEmail.optional(),
});

export const talentQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  skill: z.string().trim().max(60).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export const talentIdParamsSchema = z.object({
  id: z.string().trim().min(1, "Student ID is required").max(128),
});

export default {
  updateIndustryProfileSchema,
  talentQuerySchema,
  talentIdParamsSchema,
};
