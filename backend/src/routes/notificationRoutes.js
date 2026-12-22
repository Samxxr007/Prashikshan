import express from "express";
import { listNotifications, markNotificationRead } from "../controllers/notificationController.js";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { validateRequest } from "../middleware/validateRequest.js";
import { z } from "zod";

const notificationIdParamsSchema = z.object({
  id: z.string().trim().min(1, "Notification ID is required").max(128),
});

const router = express.Router();

router.use(authMiddleware);

router.get("/", listNotifications);
router.patch("/:id/read", validateRequest({ params: notificationIdParamsSchema }), markNotificationRead);

export default router;
