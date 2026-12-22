import * as authService from "../services/authService.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const register = asyncHandler(async (req, res) => {
  const result = await authService.register(req.body);
  res.status(201).json(result);
});

export const login = asyncHandler(async (req, res) => {
  const result = await authService.login(req.body);
  res.status(200).json(result);
});

export const refresh = asyncHandler(async (req, res) => {
  const result = await authService.refresh(req.body);
  res.status(200).json(result);
});

export const logout = asyncHandler(async (req, res) => {
  const result = await authService.logout({
    userId: req.user.id,
    sessionId: req.user.sid,
    refreshToken: req.body?.refreshToken,
  });
  res.status(200).json(result);
});

export const logoutAll = asyncHandler(async (req, res) => {
  const result = await authService.logoutAll({ userId: req.user.id });
  res.status(200).json(result);
});

export const me = asyncHandler(async (req, res) => {
  const result = await authService.getMe(req.user.id);
  res.status(200).json(result);
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const result = await authService.forgotPassword(req.body);
  res.status(200).json(result);
});

export const resetPassword = asyncHandler(async (req, res) => {
  const result = await authService.resetPassword({
    ...req.body,
    ip: req.ip,
  });
  res.status(200).json(result);
});

export default {
  register,
  login,
  refresh,
  logout,
  logoutAll,
  me,
  forgotPassword,
  resetPassword,
};
