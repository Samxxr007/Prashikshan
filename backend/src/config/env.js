import path from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_RESUME_STORAGE_DIR = path.resolve(__dirname, "../../.storage/resumes");
const DEV_FALLBACK_JWT_SECRET = "prashikshan-dev-only-jwt-secret-key-32c";

const envSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    PORT: z.coerce.number().int().positive().max(65535).default(5000),
    JWT_SECRET: z.string().optional(),
    JWT_ACCESS_TTL: z.string().trim().min(1).default("1h"),
    JWT_REFRESH_TTL_DAYS: z.coerce.number().int().positive().max(365).default(7),
    CORS_ORIGINS: z.string().optional().default(""),
    AI_PROVIDER: z.enum(["groq", "null"]).default("groq"),
    AI_MODEL: z.string().trim().min(1).default("llama-3.1-8b-instant"),
    GROQ_API_KEY: z.string().optional().default(""),
    RESUME_STORAGE_DRIVER: z.enum(["local", "firebase"]).default("local"),
    RESUME_STORAGE_DIR: z.string().trim().optional(),
    FIRESTORE_EMULATOR_HOST: z.string().trim().optional(),
    GCLOUD_PROJECT: z.string().trim().optional(),
    FIREBASE_PROJECT_ID: z.string().trim().optional(),
    FIREBASE_CLIENT_EMAIL: z.string().trim().optional(),
    FIREBASE_PRIVATE_KEY: z.string().optional(),
    FIREBASE_STORAGE_BUCKET: z.string().trim().optional(),
    AUTH_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(10),
    AI_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(20),
    API_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(200),
  })
  .superRefine((data, ctx) => {
    if (data.NODE_ENV === "production") {
      if (!data.JWT_SECRET || data.JWT_SECRET.trim().length < 32) {
        ctx.addIssue({
          code: "custom",
          path: ["JWT_SECRET"],
          message: "JWT_SECRET must be at least 32 characters in production",
        });
      } else if (data.JWT_SECRET === DEV_FALLBACK_JWT_SECRET) {
        ctx.addIssue({
          code: "custom",
          path: ["JWT_SECRET"],
          message: "JWT_SECRET cannot use the development fallback value in production",
        });
      }
    } else if (data.JWT_SECRET !== undefined && data.JWT_SECRET.length > 0 && data.JWT_SECRET.trim().length === 0) {
      ctx.addIssue({
        code: "custom",
        path: ["JWT_SECRET"],
        message: "JWT_SECRET cannot be whitespace-only",
      });
    }
  });

export function validateEnv(rawEnv = process.env) {
  const parsed = envSchema.safeParse(rawEnv);
  if (!parsed.success) {
    const formatted = parsed.error.issues
      .map((issue) => `${issue.path.join(".") || "env"}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid environment configuration: ${formatted}`);
  }

  const data = parsed.data;
  return Object.freeze({
    ...data,
    JWT_SECRET:
      data.JWT_SECRET && data.JWT_SECRET.trim().length > 0
        ? data.JWT_SECRET
        : DEV_FALLBACK_JWT_SECRET,
    RESUME_STORAGE_DIR:
      data.RESUME_STORAGE_DIR && data.RESUME_STORAGE_DIR.length > 0
        ? path.resolve(data.RESUME_STORAGE_DIR)
        : DEFAULT_RESUME_STORAGE_DIR,
    IS_PROD: data.NODE_ENV === "production",
    IS_TEST: data.NODE_ENV === "test",
  });
}

export const env = validateEnv(process.env);
export default env;
