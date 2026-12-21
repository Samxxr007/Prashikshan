import { z } from "zod";

export const passwordComplexitySchema = z
  .string()
  .min(8, "Password must be at least 8 characters long")
  .max(128, "Password must be at most 128 characters long")
  .regex(/[A-Z]/, "Password must include at least one uppercase letter")
  .regex(/[a-z]/, "Password must include at least one lowercase letter")
  .regex(/[0-9]/, "Password must include at least one digit");

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
  email: z.string().trim().email("Valid email address is required").max(254),
  password: passwordComplexitySchema,
  role: z.enum(["student", "industry"], {
    message: "Role must be either 'student' or 'industry'",
  }),
  companyName: z.string().trim().min(2).max(160).optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Valid email address is required"),
  password: z.string().min(1, "Password is required").max(128),
});

export const refreshSchema = z.object({
  refreshToken: z.string().trim().min(10, "Refresh token is required"),
});

export const logoutSchema = z.object({
  refreshToken: z.string().trim().min(10).optional(),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Valid email address is required"),
});

export const resetPasswordSchema = z.object({
  token: z.string().trim().min(10, "Reset token is required"),
  password: passwordComplexitySchema,
});

export default {
  passwordComplexitySchema,
  registerSchema,
  loginSchema,
  refreshSchema,
  logoutSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
};
