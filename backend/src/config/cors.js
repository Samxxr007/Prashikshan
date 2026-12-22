import { env } from "./env.js";
import { AppError } from "../utils/AppError.js";

const DEFAULT_DEV_ORIGINS = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
];

export function parseAllowedOrigins(rawOrigins = env.CORS_ORIGINS, isProd = env.IS_PROD) {
  const configured = String(rawOrigins || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0 && origin !== "*");

  if (configured.length > 0) {
    return configured;
  }

  return isProd ? [] : [...DEFAULT_DEV_ORIGINS];
}

export const allowedOrigins = parseAllowedOrigins();

export const corsOptions = {
  origin(origin, callback) {
    // Allow non-browser clients (curl, server-to-server, supertest) with no Origin header
    if (!origin) {
      return callback(null, true);
    }

    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    return callback(new AppError("Origin not allowed by CORS policy", 403, "CORS_FORBIDDEN"));
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  exposedHeaders: ["Content-Disposition"],
  maxAge: 600,
};

export default corsOptions;
