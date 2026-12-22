import express from "express";
import {
  listOpportunities,
  getOpportunityDetail,
  listMyOpportunities,
  createOpportunity,
  updateOpportunity,
  deleteOpportunity,
} from "../controllers/opportunityController.js";
import {
  applyToOpportunity,
  listOpportunityApplications,
} from "../controllers/applicationController.js";
import { saveOpportunity, unsaveOpportunity } from "../controllers/savedOpportunityController.js";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { requireRole } from "../middleware/requireRole.js";
import { validateRequest } from "../middleware/validateRequest.js";
import {
  listOpportunitiesQuerySchema,
  myOpportunitiesQuerySchema,
  opportunityIdParamsSchema,
  createOpportunitySchema,
  updateOpportunitySchema,
  listOpportunityApplicationsQuerySchema,
} from "../validation/opportunitySchemas.js";
import { applyOpportunitySchema } from "../validation/applicationSchemas.js";

const router = express.Router();

router.use(authMiddleware);

router.get(
  "/mine",
  requireRole("industry"),
  validateRequest({ query: myOpportunitiesQuerySchema }),
  listMyOpportunities
);

router.get("/", validateRequest({ query: listOpportunitiesQuerySchema }), listOpportunities);
router.post(
  "/",
  requireRole("industry"),
  validateRequest({ body: createOpportunitySchema }),
  createOpportunity
);

router.get("/:id", validateRequest({ params: opportunityIdParamsSchema }), getOpportunityDetail);
router.patch(
  "/:id",
  requireRole("industry"),
  validateRequest({ params: opportunityIdParamsSchema, body: updateOpportunitySchema }),
  updateOpportunity
);
router.delete(
  "/:id",
  requireRole("industry", "admin"),
  validateRequest({ params: opportunityIdParamsSchema }),
  deleteOpportunity
);

router.get(
  "/:id/applications",
  requireRole("industry", "admin"),
  validateRequest({
    params: opportunityIdParamsSchema,
    query: listOpportunityApplicationsQuerySchema,
  }),
  listOpportunityApplications
);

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
