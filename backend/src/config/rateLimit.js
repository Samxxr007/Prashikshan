import { rateLimit, ipKeyGenerator } from "express-rate-limit";
import { env } from "./env.js";

const FIFTEEN_MINUTES_MS = 15 * 60 * 1000;

function rateLimitHandler(_req, res) {
  res.status(429).json({
    error: {
      code: "RATE_LIMITED",
      message: "Too many requests. Please wait and try again later.",
    },
  });
}

export function createAuthLimiter(max = env.AUTH_RATE_LIMIT_MAX) {
  return rateLimit({
    windowMs: FIFTEEN_MINUTES_MS,
    limit: max,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => ipKeyGenerator(req.ip || "127.0.0.1"),
    handler: rateLimitHandler,
  });
}

export function createAiLimiter(max = env.AI_RATE_LIMIT_MAX) {
  return rateLimit({
    windowMs: FIFTEEN_MINUTES_MS,
    limit: max,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => (req.user?.id ? `user:${req.user.id}` : ipKeyGenerator(req.ip || "127.0.0.1")),
    handler: rateLimitHandler,
  });
}

export function createApiLimiter(max = env.API_RATE_LIMIT_MAX) {
  return rateLimit({
    windowMs: FIFTEEN_MINUTES_MS,
    limit: max,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => ipKeyGenerator(req.ip || "127.0.0.1"),
    handler: rateLimitHandler,
  });
}

export const authLimiter = createAuthLimiter();
export const aiLimiter = createAiLimiter();
export const apiLimiter = createApiLimiter();

export default {
  authLimiter,
  aiLimiter,
  apiLimiter,
  createAuthLimiter,
  createAiLimiter,
  createApiLimiter,
};
