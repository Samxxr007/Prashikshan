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

export default {
  listOpportunities,
  getOpportunityDetail,
};
