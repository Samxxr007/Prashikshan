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
  provisionAdmin,
  listAuditLogs,
};
