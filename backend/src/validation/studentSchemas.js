import { z } from "zod";

export const studentPrivacySchema = z.object({
  profileVisibility: z.enum(["employers", "private"]).optional(),
  showEmailToIndustry: z.boolean().optional(),
  showResumeToApplicantsOnly: z.boolean().optional(),
});

export const updateStudentProfileSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  college: z.string().trim().max(160).optional(),
  course: z.string().trim().max(120).optional(),
  semester: z.string().trim().max(40).optional(),
  graduationYear: z.union([z.coerce.number().int().min(2000).max(2040), z.null()]).optional(),
  bio: z.string().trim().max(2000).optional(),
  skills: z
    .array(z.string().trim().min(1).max(60))
    .max(50, "Cannot exceed 50 skills")
    .optional(),
  privacy: studentPrivacySchema.optional(),
});

export const studentIdParamsSchema = z.object({
  id: z.string().trim().min(1, "Student ID is required").max(128),
});

export default {
  studentPrivacySchema,
  updateStudentProfileSchema,
  studentIdParamsSchema,
};
