import express from "express";
import { listOpportunities, getOpportunityDetail } from "../controllers/opportunityController.js";
import { applyToOpportunity } from "../controllers/applicationController.js";
import { saveOpportunity, unsaveOpportunity } from "../controllers/savedOpportunityController.js";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { requireRole } from "../middleware/requireRole.js";
import { validateRequest } from "../middleware/validateRequest.js";
import {
  listOpportunitiesQuerySchema,
  opportunityIdParamsSchema,
} from "../validation/opportunitySchemas.js";
import { applyOpportunitySchema } from "../validation/applicationSchemas.js";

const router = express.Router();

router.use(authMiddleware);

router.get("/", validateRequest({ query: listOpportunitiesQuerySchema }), listOpportunities);
router.get("/:id", validateRequest({ params: opportunityIdParamsSchema }), getOpportunityDetail);

router.post(
  "/:id/apply",
  requireRole("student"),
  validateRequest({ params: opportunityIdParamsSchema, body: applyOpportunitySchema }),
  applyToOpportunity
);

router.post(
  "/:id/save",
  requireRole("student"),
  validateRequest({ params: opportunityIdParamsSchema }),
  saveOpportunity
);

router.delete(
  "/:id/save",
  requireRole("student"),
  validateRequest({ params: opportunityIdParamsSchema }),
  unsaveOpportunity
);

export default router;
