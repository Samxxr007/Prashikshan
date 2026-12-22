import * as applicationService from "../services/applicationService.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const applyToOpportunity = asyncHandler(async (req, res) => {
  const result = await applicationService.apply(
    req.user,
    req.params.id,
    req.body?.coverNote || ""
  );
  res.status(201).json(result);
});

export const listMyApplications = asyncHandler(async (req, res) => {
  const result = await applicationService.listMyApplications(req.user.id);
  res.status(200).json(result);
});

export const withdrawApplication = asyncHandler(async (req, res) => {
  const result = await applicationService.withdraw(req.user.id, req.params.id);
  res.status(200).json(result);
});

export const listOpportunityApplications = asyncHandler(async (req, res) => {
  const result = await applicationService.listForOpportunity(
    req.user,
    req.params.id,
    req.validated?.query || req.query
  );
  res.status(200).json(result);
});

export const updateApplicationStatus = asyncHandler(async (req, res) => {
  const result = await applicationService.updateStatus(req.user, req.params.id, req.body);
  res.status(200).json(result);
});

export default {
  applyToOpportunity,
  listMyApplications,
  withdrawApplication,
  listOpportunityApplications,
  updateApplicationStatus,
};
