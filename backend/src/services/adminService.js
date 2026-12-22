import bcrypt from "bcryptjs";
import * as userRepo from "../repositories/userRepo.js";
import * as studentProfileRepo from "../repositories/studentProfileRepo.js";
import * as industryProfileRepo from "../repositories/industryProfileRepo.js";
import * as opportunityRepo from "../repositories/opportunityRepo.js";
import * as applicationRepo from "../repositories/applicationRepo.js";
import * as auditLogRepo from "../repositories/auditLogRepo.js";
import * as auditService from "./auditService.js";
import * as notificationService from "./notificationService.js";
import { toPublicUser } from "./authService.js";
import { invalidateAuthCache } from "../middleware/authMiddleware.js";
import { AppError } from "../utils/AppError.js";
import { newId } from "../utils/uuid.js";

const BCRYPT_ROUNDS = 10;

function paginate(items, page = 1, limit = 20) {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 20));
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / safeLimit));
  const start = (safePage - 1) * safeLimit;
  return {
    items: items.slice(start, start + safeLimit),
    pagination: { page: safePage, limit: safeLimit, total, totalPages },
  };
}

function escapeCsvCell(value) {
  const str = value === null || value === undefined ? "" : String(value);
  // Mitigate CSV formula injection (=, +, -, @, tab, CR)
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

function toCsv(headers, rows) {
  const headLine = headers.map(escapeCsvCell).join(",");
  const bodyLines = rows.map((row) => row.map(escapeCsvCell).join(","));
  return [headLine, ...bodyLines].join("\r\n") + "\r\n";
}

export async function getStats() {
  const [
    totalStudents,
    totalCompanies,
    totalOpportunities,
    pendingCompanies,
    allOpportunities,
    allApplications,
  ] = await Promise.all([
    studentProfileRepo.countAll(),
    industryProfileRepo.countAll(),
    opportunityRepo.countAll(),
    industryProfileRepo.countByVerificationStatus("pending"),
    opportunityRepo.listAll(),
    applicationRepo.listAll(),
  ]);

  const publishedOpportunities = allOpportunities.filter(
    (o) => o.status === "published" && o.moderationStatus === "approved"
  ).length;
  const pendingOpportunities = allOpportunities.filter(
    (o) => o.moderationStatus === "pending"
  ).length;
  const activeApplications = allApplications.filter(
    (a) => a.status !== "Withdrawn" && a.status !== "Rejected"
  ).length;

  return {
    totalStudents,
    totalCompanies,
    totalOpportunities,
    publishedOpportunities,
    pendingApprovals: pendingCompanies,
    pendingOpportunities,
    activeApplications,
    totalApplications: allApplications.length,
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

export async function listCompanies({ verificationStatus, q, page = 1, limit = 20 } = {}) {
  let list = await industryProfileRepo.listAll();
  if (verificationStatus) {
    list = list.filter((c) => (c.verificationStatus || "pending") === verificationStatus);
  }
  if (q && q.trim()) {
    const needle = q.trim().toLowerCase();
    list = list.filter(
      (c) =>
        String(c.companyName || "").toLowerCase().includes(needle) ||
        String(c.sector || "").toLowerCase().includes(needle) ||
        String(c.contactEmail || "").toLowerCase().includes(needle)
    );
  }
  return paginate(list, page, limit);
}

export async function updateCompanyVerification({
  companyId,
  verificationStatus,
  moderationNote = "",
  actor,
  ip = null,
}) {
  const existing = await industryProfileRepo.findByUserId(companyId);
  if (!existing) {
    throw AppError.notFound("Company profile not found", "COMPANY_NOT_FOUND");
  }

  const updated = await industryProfileRepo.updateVerificationStatus(companyId, {
    verificationStatus,
    moderationNote,
    reviewedBy: actor.id,
  });

  await auditService.logEvent({
    actorId: actor.id,
    actorRole: actor.role,
    action: "admin.update_company_verification",
    targetType: "industryProfile",
    targetId: companyId,
    metadata: { verificationStatus, moderationNote },
    ip,
  });

  try {
    await notificationService.notify({
      userId: companyId,
      type: "company_verification",
      title: `Company verification: ${verificationStatus}`,
      body: moderationNote || `Your company profile status is now "${verificationStatus}".`,
      link: "/industry/profile",
    });
  } catch {
    // Non-fatal notification failure
  }

  return updated;
}

export async function listOpportunities({ status, moderationStatus, q, page = 1, limit = 20 } = {}) {
  let list = await opportunityRepo.listAll();
  if (status) {
    list = list.filter((o) => o.status === status);
  }
  if (moderationStatus) {
    list = list.filter((o) => (o.moderationStatus || "pending") === moderationStatus);
  }
  if (q && q.trim()) {
    const needle = q.trim().toLowerCase();
    list = list.filter(
      (o) =>
        String(o.title || "").toLowerCase().includes(needle) ||
        String(o.companyName || "").toLowerCase().includes(needle) ||
        String(o.location || "").toLowerCase().includes(needle)
    );
  }
  return paginate(list, page, limit);
}

export async function moderateOpportunity({
  opportunityId,
  moderationStatus,
  status,
  reason = "",
  actor,
  ip = null,
}) {
  const existing = await opportunityRepo.findById(opportunityId);
  if (!existing) {
    throw AppError.notFound("Opportunity not found", "OPPORTUNITY_NOT_FOUND");
  }

  const updateFields = {
    moderationStatus,
    moderationReason: reason,
    moderatedBy: actor.id,
    moderatedAt: new Date().toISOString(),
  };
  if (status) {
    updateFields.status = status;
  }

  const updated = await opportunityRepo.update(opportunityId, updateFields);

  await auditService.logEvent({
    actorId: actor.id,
    actorRole: actor.role,
    action: "admin.moderate_opportunity",
    targetType: "opportunity",
    targetId: opportunityId,
    metadata: { moderationStatus, status: status || existing.status, reason },
    ip,
  });

  if (existing.companyId) {
    try {
      await notificationService.notify({
        userId: existing.companyId,
        type: "opportunity_moderation",
        title: `Opportunity ${moderationStatus}: ${existing.title || "Untitled"}`,
        body: reason || `Moderation status updated to "${moderationStatus}".`,
        link: "/industry/opportunities",
      });
    } catch {
      // Non-fatal notification failure
    }
  }

  return updated;
}

export async function getReports() {
  const [studentsCount, companies, opportunities, applications] = await Promise.all([
    studentProfileRepo.countAll(),
    industryProfileRepo.listAll(),
    opportunityRepo.listAll(),
    applicationRepo.listAll(),
  ]);

  const oppByStatus = { draft: 0, published: 0, closed: 0, archived: 0 };
  const oppByModeration = { pending: 0, approved: 0, rejected: 0 };
  for (const o of opportunities) {
    if (o.status in oppByStatus) oppByStatus[o.status] += 1;
    const mod = o.moderationStatus || "pending";
    if (mod in oppByModeration) oppByModeration[mod] += 1;
  }

  const appByStatus = {
    Submitted: 0,
    "Under review": 0,
    Shortlisted: 0,
    Accepted: 0,
    Rejected: 0,
    Withdrawn: 0,
  };
  const uniqueApplicants = new Set();
  for (const a of applications) {
    if (a.status in appByStatus) appByStatus[a.status] += 1;
    if (a.studentId) uniqueApplicants.add(a.studentId);
  }

  const companiesByVerification = { pending: 0, verified: 0, rejected: 0 };
  for (const c of companies) {
    const st = c.verificationStatus || "pending";
    if (st in companiesByVerification) companiesByVerification[st] += 1;
  }

  const nonWithdrawnApps = applications.length - appByStatus.Withdrawn;
  const shortlistRate =
    nonWithdrawnApps > 0
      ? Number(
          (((appByStatus.Shortlisted + appByStatus.Accepted) / nonWithdrawnApps) * 100).toFixed(1)
        )
      : null;
  const acceptanceRate =
    nonWithdrawnApps > 0
      ? Number(((appByStatus.Accepted / nonWithdrawnApps) * 100).toFixed(1))
      : null;

  return {
    generatedAt: new Date().toISOString(),
    hasData:
      studentsCount > 0 ||
      companies.length > 0 ||
      opportunities.length > 0 ||
      applications.length > 0,
    participation: {
      totalStudents: studentsCount,
      studentsWithApplications: uniqueApplicants.size,
      totalCompanies: companies.length,
      verifiedCompanies: companiesByVerification.verified,
    },
    opportunities: {
      total: opportunities.length,
      byStatus: oppByStatus,
      byModeration: oppByModeration,
    },
    applications: {
      total: applications.length,
      nonWithdrawn: nonWithdrawnApps,
      byStatus: appByStatus,
      shortlistRate,
      acceptanceRate,
    },
    companiesByVerification,
  };
}

export async function exportReportCsv(dataset = "summary") {
  if (dataset === "opportunities") {
    const list = await opportunityRepo.listAll();
    const headers = [
      "ID",
      "Title",
      "Company",
      "Type",
      "Work Mode",
      "Location",
      "Status",
      "Moderation Status",
      "Applicants",
      "Deadline",
      "Created At",
    ];
    const rows = list.map((o) => [
      o.id,
      o.title || "",
      o.companyName || "",
      o.type || "",
      o.workMode || "",
      o.location || "",
      o.status || "",
      o.moderationStatus || "pending",
      Number(o.applicantCount || 0),
      o.deadline || "",
      o.createdAt || "",
    ]);
    return {
      filename: "prashikshan-opportunities-report.csv",
      csv: toCsv(headers, rows),
    };
  }

  if (dataset === "applications") {
    const list = await applicationRepo.listAll();
    const headers = [
      "Application ID",
      "Opportunity ID",
      "Student ID",
      "Company ID",
      "Status",
      "Match Score",
      "Created At",
      "Updated At",
    ];
    const rows = list.map((a) => [
      a.id,
      a.opportunityId || "",
      a.studentId || "",
      a.companyId || "",
      a.status || "",
      Number(a.matchScoreSnapshot || 0),
      a.createdAt || "",
      a.updatedAt || "",
    ]);
    return {
      filename: "prashikshan-applications-report.csv",
      csv: toCsv(headers, rows),
    };
  }

  if (dataset === "companies") {
    const list = await industryProfileRepo.listAll();
    const headers = [
      "Company ID",
      "Company Name",
      "Sector",
      "Contact Email",
      "Website",
      "Verification Status",
      "Updated At",
    ];
    const rows = list.map((c) => [
      c.id,
      c.companyName || "",
      c.sector || "",
      c.contactEmail || "",
      c.website || "",
      c.verificationStatus || "pending",
      c.updatedAt || "",
    ]);
    return {
      filename: "prashikshan-companies-report.csv",
      csv: toCsv(headers, rows),
    };
  }

  const report = await getReports();
  const headers = ["Metric", "Value"];
  const rows = [
    ["Generated At", report.generatedAt],
    ["Total Students", report.participation.totalStudents],
    ["Students With Applications", report.participation.studentsWithApplications],
    ["Total Companies", report.participation.totalCompanies],
    ["Verified Companies", report.participation.verifiedCompanies],
    ["Total Opportunities", report.opportunities.total],
    ["Published Opportunities", report.opportunities.byStatus.published],
    ["Pending Moderation Opportunities", report.opportunities.byModeration.pending],
    ["Total Applications", report.applications.total],
    ["Non-Withdrawn Applications", report.applications.nonWithdrawn],
    ["Shortlisted Applications", report.applications.byStatus.Shortlisted],
    ["Accepted Applications", report.applications.byStatus.Accepted],
    ["Rejected Applications", report.applications.byStatus.Rejected],
    [
      "Shortlist Rate (%)",
      report.applications.shortlistRate !== null ? report.applications.shortlistRate : "N/A",
    ],
    [
      "Acceptance Rate (%)",
      report.applications.acceptanceRate !== null ? report.applications.acceptanceRate : "N/A",
    ],
  ];
  return {
    filename: "prashikshan-summary-report.csv",
    csv: toCsv(headers, rows),
  };
}

export async function listAuditLogs(query) {
  return auditLogRepo.list(query);
}

export default {
  getStats,
  provisionAdmin,
  listUsers,
  updateUserStatus,
  listCompanies,
  updateCompanyVerification,
  listOpportunities,
  moderateOpportunity,
  getReports,
  exportReportCsv,
  listAuditLogs,
};
