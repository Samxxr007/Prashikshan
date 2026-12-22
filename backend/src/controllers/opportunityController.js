import * as opportunityService from "../services/opportunityService.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const listOpportunities = asyncHandler(async (req, res) => {
  const result = await opportunityService.listOpportunities(
    req.user,
    req.validated?.query || req.query
  );
  res.status(200).json(result);
});

export const getOpportunityDetail = asyncHandler(async (req, res) => {
  const result = await opportunityService.getOpportunityDetail(req.user, req.params.id);
  res.status(200).json(result);
});

export const listMyOpportunities = asyncHandler(async (req, res) => {
  const { status } = req.validated?.query || req.query;
  const result = await opportunityService.listMyOpportunities(req.user.id, status);
  res.status(200).json(result);
});

export const createOpportunity = asyncHandler(async (req, res) => {
  const result = await opportunityService.createOpportunity(req.user, req.body);
  res.status(201).json(result);
});

export const updateOpportunity = asyncHandler(async (req, res) => {
  const result = await opportunityService.updateOpportunity(req.user, req.params.id, req.body);
  res.status(200).json(result);
});

export const deleteOpportunity = asyncHandler(async (req, res) => {
  const result = await opportunityService.deleteOpportunity(req.user, req.params.id);
  res.status(200).json(result);
});

export default {
  listOpportunities,
  getOpportunityDetail,
  listMyOpportunities,
  createOpportunity,
  updateOpportunity,
  deleteOpportunity,
};
