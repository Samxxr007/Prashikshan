import bcrypt from "bcryptjs";
import * as userRepo from "../repositories/userRepo.js";
import * as studentProfileRepo from "../repositories/studentProfileRepo.js";
import * as industryProfileRepo from "../repositories/industryProfileRepo.js";
import * as opportunityRepo from "../repositories/opportunityRepo.js";
import * as auditLogRepo from "../repositories/auditLogRepo.js";
import * as auditService from "./auditService.js";
import { toPublicUser } from "./authService.js";
import { invalidateAuthCache } from "../middleware/authMiddleware.js";
import { AppError } from "../utils/AppError.js";
import { newId } from "../utils/uuid.js";

const BCRYPT_ROUNDS = 10;

export async function getStats() {
  const [totalStudents, totalCompanies, totalOpportunities, pendingCompanies] = await Promise.all([
    studentProfileRepo.countAll(),
    industryProfileRepo.countAll(),
    opportunityRepo.countAll(),
    industryProfileRepo.countByVerificationStatus("pending"),
  ]);

  return {
    totalStudents,
    totalCompanies,
    totalOpportunities,
    pendingApprovals: pendingCompanies,
  };
}

export async function provisionAdmin({ name, email, password, actor, ip = null }) {
  const cleanEmail = email.trim();
  const emailLower = cleanEmail.toLowerCase();
  const now = new Date().toISOString();
  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

  const adminUser = {
    id: newId(),
    email: cleanEmail,
    emailLower,
    name: name.trim(),
    passwordHash,
    role: "admin",
    status: "active",
    tokenVersion: 0,
    emailVerified: true,
    createdAt: now,
    updatedAt: now,
    lastLoginAt: null,
  };

  const created = await userRepo.createAdminTransaction(adminUser);

  await auditService.logEvent({
    actorId: actor?.id || "cli",
    actorRole: actor?.role || "system",
    action: "admin.provision_admin",
    targetType: "user",
    targetId: created.id,
    metadata: { email: cleanEmail },
    ip,
  });

  return toPublicUser(created);
}

export async function listUsers(query) {
  const result = await userRepo.listUsers(query);
  return {
    items: result.items.map(toPublicUser),
    pagination: result.pagination,
  };
}

export async function updateUserStatus({ targetUserId, status, reason = "", actor, ip = null }) {
  if (actor && actor.id === targetUserId && status !== "active") {
    throw AppError.badRequest("Administrators cannot suspend or archive their own account", "SELF_MODERATION_FORBIDDEN");
  }

  const updated = await userRepo.updateStatusWithSessionRevocation({
    userId: targetUserId,
    status,
  });

  if (status === "suspended" || status === "archived") {
    invalidateAuthCache({ userId: targetUserId });
  }

  await auditService.logEvent({
    actorId: actor.id,
    actorRole: actor.role,
    action: "admin.update_user_status",
    targetType: "user",
    targetId: targetUserId,
    metadata: { status, reason },
    ip,
  });

  return toPublicUser(updated);
}

export async function listAuditLogs(query) {
  return auditLogRepo.list(query);
}

export default {
  getStats,
  provisionAdmin,
  listUsers,
  updateUserStatus,
  listAuditLogs,
};
