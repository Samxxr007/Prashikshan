import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import * as userRepo from "../repositories/userRepo.js";
import * as sessionRepo from "../repositories/sessionRepo.js";
import * as passwordResetRepo from "../repositories/passwordResetRepo.js";
import * as studentProfileRepo from "../repositories/studentProfileRepo.js";
import * as industryProfileRepo from "../repositories/industryProfileRepo.js";
import { buildInitialStudentProfile } from "./studentProfileService.js";
import { buildInitialIndustryProfile } from "./industryProfileService.js";
import * as mailOutbox from "./mailOutbox.js";
import * as auditService from "./auditService.js";
import { invalidateAuthCache } from "../middleware/authMiddleware.js";
import { AppError } from "../utils/AppError.js";
import { newId } from "../utils/uuid.js";

const BCRYPT_ROUNDS = 10;
const RESET_TTL_MS = 15 * 60 * 1000;

function sha256Hex(value) {
  return crypto.createHash("sha256").update(value, "utf8").digest("hex");
}

function timingSafeMatchHex(rawSecret, expectedHex) {
  if (!rawSecret || !expectedHex) return false;
  const candidate = Buffer.from(sha256Hex(rawSecret), "hex");
  const expected = Buffer.from(expectedHex, "hex");
  if (candidate.length !== expected.length) return false;
  return crypto.timingSafeEqual(candidate, expected);
}

function parseCompositeToken(token) {
  if (typeof token !== "string") return null;
  const dotIdx = token.indexOf(".");
  if (dotIdx <= 0 || dotIdx === token.length - 1) return null;
  const id = token.slice(0, dotIdx).trim();
  const secret = token.slice(dotIdx + 1).trim();
  if (!id || !secret) return null;
  return { id, secret };
}

export function toPublicUser(user) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    status: user.status,
    emailVerified: Boolean(user.emailVerified),
    createdAt: user.createdAt,
  };
}

function signAccessToken({ user, sessionId }) {
  return jwt.sign(
    {
      sub: user.id,
      role: user.role,
      tokenVersion: Number(user.tokenVersion || 0),
      sid: sessionId,
      jti: newId(),
    },
    env.JWT_SECRET,
    { expiresIn: env.JWT_ACCESS_TTL }
  );
}

async function createSessionForUser(user) {
  const sessionId = newId();
  const rawSecret = crypto.randomBytes(32).toString("hex");
  const now = new Date();
  const expiresAt = new Date(
    now.getTime() + env.JWT_REFRESH_TTL_DAYS * 24 * 60 * 60 * 1000
  ).toISOString();

  await sessionRepo.create({
    id: sessionId,
    userId: user.id,
    refreshTokenHash: sha256Hex(rawSecret),
    expiresAt,
    revokedAt: null,
    createdAt: now.toISOString(),
  });

  const accessToken = signAccessToken({ user, sessionId });
  const refreshToken = `${sessionId}.${rawSecret}`;

  return { accessToken, refreshToken };
}

export async function register({ name, email, password, role, companyName }) {
  if (role !== "student" && role !== "industry") {
    throw AppError.forbidden("Registration is only allowed for student or industry accounts", "FORBIDDEN");
  }

  const cleanEmail = email.trim();
  const emailLower = cleanEmail.toLowerCase();
  const cleanName = name.trim();
  const now = new Date().toISOString();
  const userId = newId();
  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

  const user = {
    id: userId,
    email: cleanEmail,
    emailLower,
    name: cleanName,
    passwordHash,
    role,
    status: "active",
    tokenVersion: 0,
    emailVerified: false,
    createdAt: now,
    updatedAt: now,
    lastLoginAt: now,
  };

  const studentProfile =
    role === "student"
      ? buildInitialStudentProfile({ userId, name: cleanName, email: cleanEmail, now })
      : null;

  const industryProfile =
    role === "industry"
      ? buildInitialIndustryProfile({
          userId,
          companyName: companyName?.trim() || cleanName,
          contactName: cleanName,
          contactEmail: cleanEmail,
          now,
        })
      : null;

  const createdUser = await userRepo.createUserWithProfileTransaction({
    user,
    studentProfile,
    industryProfile,
  });

  const tokens = await createSessionForUser(createdUser);

  return {
    ...tokens,
    user: toPublicUser(createdUser),
  };
}

export async function login({ email, password }) {
  const emailLower = email.trim().toLowerCase();
  const user = await userRepo.findByEmailLower(emailLower);

  if (!user || !user.passwordHash) {
    throw AppError.unauthorized("Invalid email or password", "INVALID_CREDENTIALS");
  }

  const passwordValid = await bcrypt.compare(password, user.passwordHash);
  if (!passwordValid) {
    throw AppError.unauthorized("Invalid email or password", "INVALID_CREDENTIALS");
  }

  if (user.status !== "active") {
    throw AppError.forbidden(
      user.status === "suspended"
        ? "Account has been suspended"
        : "Account is archived or inactive",
      user.status === "suspended" ? "ACCOUNT_SUSPENDED" : "ACCOUNT_ARCHIVED"
    );
  }

  const now = new Date().toISOString();
  await userRepo.updateLastLogin(user.id, now);
  const tokens = await createSessionForUser(user);

  return {
    ...tokens,
    user: toPublicUser(user),
  };
}

export async function refresh({ refreshToken }) {
  const parsed = parseCompositeToken(refreshToken);
  if (!parsed) {
    throw AppError.unauthorized("Invalid refresh token format", "INVALID_TOKEN");
  }

  const { id: sessionId, secret: rawSecret } = parsed;
  const session = await sessionRepo.findById(sessionId);

  if (!session) {
    throw AppError.unauthorized("Invalid refresh session", "INVALID_TOKEN");
  }

  if (session.revokedAt !== null) {
    invalidateAuthCache({ sessionId });
    throw AppError.unauthorized("Refresh token has been revoked", "TOKEN_REUSE_DETECTED");
  }

  if (new Date(session.expiresAt).getTime() <= Date.now()) {
    await sessionRepo.revokeById(sessionId);
    invalidateAuthCache({ sessionId });
    throw AppError.unauthorized("Refresh token has expired", "INVALID_TOKEN");
  }

  if (!timingSafeMatchHex(rawSecret, session.refreshTokenHash)) {
    // Replay / tampering detected: revoke the entire session immediately
    await sessionRepo.revokeById(sessionId);
    invalidateAuthCache({ sessionId });
    throw AppError.unauthorized("Refresh token reuse detected", "TOKEN_REUSE_DETECTED");
  }

  const user = await userRepo.findById(session.userId);
  if (!user) {
    await sessionRepo.revokeById(sessionId);
    invalidateAuthCache({ sessionId });
    throw AppError.unauthorized("User account not found", "INVALID_TOKEN");
  }

  if (user.status !== "active") {
    await sessionRepo.revokeById(sessionId);
    invalidateAuthCache({ userId: user.id, sessionId });
    throw AppError.forbidden(
      user.status === "suspended" ? "Account has been suspended" : "Account is inactive",
      user.status === "suspended" ? "ACCOUNT_SUSPENDED" : "ACCOUNT_ARCHIVED"
    );
  }

  const nextSecret = crypto.randomBytes(32).toString("hex");
  const nextExpiresAt = new Date(
    Date.now() + env.JWT_REFRESH_TTL_DAYS * 24 * 60 * 60 * 1000
  ).toISOString();

  await sessionRepo.rotateToken(sessionId, {
    refreshTokenHash: sha256Hex(nextSecret),
    expiresAt: nextExpiresAt,
  });

  invalidateAuthCache({ sessionId });

  return {
    accessToken: signAccessToken({ user, sessionId }),
    refreshToken: `${sessionId}.${nextSecret}`,
    user: toPublicUser(user),
  };
}

export async function logout({ userId, sessionId, refreshToken }) {
  await sessionRepo.revokeById(sessionId);
  invalidateAuthCache({ sessionId });

  if (refreshToken) {
    const parsed = parseCompositeToken(refreshToken);
    if (parsed && parsed.id !== sessionId) {
      const targetSession = await sessionRepo.findById(parsed.id);
      if (targetSession && targetSession.userId === userId) {
        await sessionRepo.revokeById(parsed.id);
        invalidateAuthCache({ sessionId: parsed.id });
      }
    }
  }

  return { message: "Logged out successfully" };
}

export async function logoutAll({ userId }) {
  await userRepo.incrementTokenVersionAndRevokeSessions(userId);
  invalidateAuthCache({ userId });
  return { message: "All sessions revoked" };
}

export async function getMe(userId) {
  const user = await userRepo.findById(userId);
  if (!user) {
    throw AppError.notFound("User not found", "USER_NOT_FOUND");
  }

  let profile = null;
  if (user.role === "student") {
    profile = await studentProfileRepo.findByUserId(userId);
  } else if (user.role === "industry") {
    profile = await industryProfileRepo.findByUserId(userId);
  }

  return {
    user: toPublicUser(user),
    profile,
  };
}

export async function forgotPassword({ email }) {
  const emailLower = email.trim().toLowerCase();
  const user = await userRepo.findByEmailLower(emailLower);

  if (user && user.status === "active") {
    const resetId = newId();
    const rawSecret = crypto.randomBytes(32).toString("hex");
    const now = new Date();
    const expiresAt = new Date(now.getTime() + RESET_TTL_MS).toISOString();

    await passwordResetRepo.create({
      id: resetId,
      userId: user.id,
      tokenHash: sha256Hex(rawSecret),
      expiresAt,
      usedAt: null,
      createdAt: now.toISOString(),
    });

    const resetToken = `${resetId}.${rawSecret}`;
    mailOutbox.sendPasswordReset({ email: user.email, resetToken });
  }

  return {
    message: "If an account exists for that email, a password reset link has been sent.",
  };
}

export async function resetPassword({ token, password, ip = null }) {
  const parsed = parseCompositeToken(token);
  if (!parsed) {
    throw AppError.badRequest("Invalid or expired password reset token", "INVALID_RESET_TOKEN");
  }

  const { id: resetId, secret: rawSecret } = parsed;
  const resetRecord = await passwordResetRepo.findById(resetId);

  if (!resetRecord || resetRecord.usedAt !== null) {
    throw AppError.badRequest("Invalid or expired password reset token", "INVALID_RESET_TOKEN");
  }

  if (new Date(resetRecord.expiresAt).getTime() <= Date.now()) {
    throw AppError.badRequest("Password reset token has expired", "INVALID_RESET_TOKEN");
  }

  if (!timingSafeMatchHex(rawSecret, resetRecord.tokenHash)) {
    throw AppError.badRequest("Invalid or expired password reset token", "INVALID_RESET_TOKEN");
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  await passwordResetRepo.markUsedAndResetPasswordTransaction({
    resetId,
    userId: resetRecord.userId,
    passwordHash,
  });

  invalidateAuthCache({ userId: resetRecord.userId });

  await auditService.logEvent({
    actorId: resetRecord.userId,
    actorRole: "user",
    action: "auth.password_reset",
    targetType: "user",
    targetId: resetRecord.userId,
    metadata: { resetId },
    ip,
  });

  return {
    message: "Password has been reset successfully. Please sign in again.",
  };
}

export default {
  toPublicUser,
  register,
  login,
  refresh,
  logout,
  logoutAll,
  getMe,
  forgotPassword,
  resetPassword,
};
