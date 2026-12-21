import * as industryProfileService from "../services/industryProfileService.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const getProfile = asyncHandler(async (req, res) => {
  const profile = await industryProfileService.getOwnProfile(req.user.id);
  res.status(200).json({ profile });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const profile = await industryProfileService.updateOwnProfile(req.user.id, req.body);
  res.status(200).json({ profile });
});

export const getDashboard = asyncHandler(async (req, res) => {
  const dashboard = await industryProfileService.getDashboard(req.user.id);
  res.status(200).json(dashboard);
});

export const searchTalent = asyncHandler(async (req, res) => {
  const result = await industryProfileService.searchTalent({
    ...(req.validated?.query || req.query),
    caller: req.user,
  });
  res.status(200).json(result);
});

export const getTalentById = asyncHandler(async (req, res) => {
  const student = await industryProfileService.getTalentById(req.params.id, req.user);
  res.status(200).json({ student });
});

export default {
  getProfile,
  updateProfile,
  getDashboard,
  searchTalent,
  getTalentById,
};
