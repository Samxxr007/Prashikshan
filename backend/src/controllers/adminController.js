import * as adminService from "../services/adminService.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const getAdminStats = asyncHandler(async (_req, res) => {
  const stats = await adminService.getStats();
  res.status(200).json(stats);
});

export const listUsers = asyncHandler(async (req, res) => {
  const result = await adminService.listUsers(req.validated?.query || req.query);
  res.status(200).json(result);
});

export const updateUserStatus = asyncHandler(async (req, res) => {
  const user = await adminService.updateUserStatus({
    targetUserId: req.params.id,
    status: req.body.status,
    reason: req.body.reason,
    actor: req.user,
    ip: req.ip,
  });
  res.status(200).json({ user });
});

export const listCompanies = asyncHandler(async (req, res) => {
  const result = await adminService.listCompanies(req.validated?.query || req.query);
  res.status(200).json(result);
});

export const updateCompanyVerification = asyncHandler(async (req, res) => {
  const company = await adminService.updateCompanyVerification({
    companyId: req.params.id,
    verificationStatus: req.body.verificationStatus,
    moderationNote: req.body.moderationNote,
    actor: req.user,
    ip: req.ip,
  });
  res.status(200).json({ company });
});

export const listOpportunities = asyncHandler(async (req, res) => {
  const result = await adminService.listOpportunities(req.validated?.query || req.query);
  res.status(200).json(result);
});

export const moderateOpportunity = asyncHandler(async (req, res) => {
  const opportunity = await adminService.moderateOpportunity({
    opportunityId: req.params.id,
    moderationStatus: req.body.moderationStatus,
    status: req.body.status,
    reason: req.body.reason,
    actor: req.user,
    ip: req.ip,
  });
  res.status(200).json({ opportunity });
});

export const getReports = asyncHandler(async (_req, res) => {
  const reports = await adminService.getReports();
  res.status(200).json(reports);
});

export const exportReportCsv = asyncHandler(async (req, res) => {
  const dataset = req.validated?.query?.dataset || req.query?.dataset || "summary";
  const { filename, csv } = await adminService.exportReportCsv(dataset);
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.status(200).send(csv);
});

export const provisionAdmin = asyncHandler(async (req, res) => {
  const user = await adminService.provisionAdmin({
    ...req.body,
    actor: req.user,
    ip: req.ip,
  });
  res.status(201).json({ user });
});

export const listAuditLogs = asyncHandler(async (req, res) => {
  const result = await adminService.listAuditLogs(req.validated?.query || req.query);
  res.status(200).json(result);
});

export default {
  getAdminStats,
  listUsers,
  updateUserStatus,
  listCompanies,
  updateCompanyVerification,
  listOpportunities,
  moderateOpportunity,
  getReports,
  exportReportCsv,
  provisionAdmin,
  listAuditLogs,
};
