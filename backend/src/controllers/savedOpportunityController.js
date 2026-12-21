import * as savedOpportunityService from "../services/savedOpportunityService.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const saveOpportunity = asyncHandler(async (req, res) => {
  const result = await savedOpportunityService.save(req.user.id, req.params.id);
  res.status(201).json(result);
});

export const unsaveOpportunity = asyncHandler(async (req, res) => {
  const result = await savedOpportunityService.unsave(req.user.id, req.params.id);
  res.status(200).json(result);
});

export const listSavedOpportunities = asyncHandler(async (req, res) => {
  const result = await savedOpportunityService.listSaved(req.user.id);
  res.status(200).json(result);
});

export default {
  saveOpportunity,
  unsaveOpportunity,
  listSavedOpportunities,
};
