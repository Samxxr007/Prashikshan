import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import * as userRepo from "../repositories/userRepo.js";
import * as sessionRepo from "../repositories/sessionRepo.js";
import { AppError } from "../utils/AppError.js";

const CACHE_TTL_MS = 5000;
const MAX_CACHE_ENTRIES = 2000;

const userCache = new Map();
const sessionCache = new Map();

function getCached(cache, key) {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.cachedAt > CACHE_TTL_MS) {
    cache.delete(key);
    return null;
  }
  return entry.value;
}

function setCached(cache, key, value) {
  if (cache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey !== undefined) {
      cache.delete(oldestKey);
    }
  }
  cache.set(key, { value, cachedAt: Date.now() });
}

export function invalidateAuthCache({ userId, sessionId } = {}) {
  if (userId) userCache.delete(userId);
  if (sessionId) sessionCache.delete(sessionId);
}

export function clearAuthCache() {
  userCache.clear();
  sessionCache.clear();
}

async function getUserCached(userId) {
  const cached = getCached(userCache, userId);
  if (cached) return cached;
  const user = await userRepo.findById(userId);
  if (user) setCached(userCache, userId, user);
  return user;
}

async function getSessionCached(sessionId) {
  const cached = getCached(sessionCache, sessionId);
  if (cached) return cached;
  const session = await sessionRepo.findById(sessionId);
  if (session) setCached(sessionCache, sessionId, session);
  return session;
}

export async function authMiddleware(req, _res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || typeof authHeader !== "string" || !authHeader.startsWith("Bearer ")) {
      return next(AppError.unauthorized("Missing or malformed authorization header", "UNAUTHORIZED"));
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return next(AppError.unauthorized("Missing bearer token", "UNAUTHORIZED"));
    }

    let decoded;
    try {
      decoded = jwt.verify(token, env.JWT_SECRET);
    } catch {
      return next(AppError.unauthorized("Invalid or expired access token", "INVALID_TOKEN"));
    }

    if (
      !decoded ||
      typeof decoded.sub !== "string" ||
      typeof decoded.sid !== "string" ||
      typeof decoded.tokenVersion !== "number"
    ) {
      return next(AppError.unauthorized("Malformed access token claims", "INVALID_TOKEN"));
    }

    const [user, session] = await Promise.all([
      getUserCached(decoded.sub),
      getSessionCached(decoded.sid),
    ]);

    if (!user) {
      return next(AppError.unauthorized("Account not found", "INVALID_TOKEN"));
    }

    if (user.status !== "active") {
      return next(
        AppError.forbidden(
          user.status === "suspended"
            ? "Account has been suspended"
            : "Account is not active",
          user.status === "suspended" ? "ACCOUNT_SUSPENDED" : "ACCOUNT_ARCHIVED"
        )
      );
    }

    if (Number(user.tokenVersion || 0) !== decoded.tokenVersion) {
      return next(AppError.unauthorized("Session has been invalidated", "INVALID_TOKEN"));
    }

    if (!session || session.userId !== decoded.sub || session.revokedAt !== null) {
      return next(AppError.unauthorized("Session has been revoked", "INVALID_TOKEN"));
    }

    if (new Date(session.expiresAt).getTime() <= Date.now()) {
      return next(AppError.unauthorized("Session has expired", "INVALID_TOKEN"));
    }

    req.user = {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      status: user.status,
      tokenVersion: Number(user.tokenVersion || 0),
      sid: decoded.sid,
    };

    return next();
  } catch (err) {
    return next(err);
  }
}

export default authMiddleware;
