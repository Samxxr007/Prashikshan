import * as notificationService from "../services/notificationService.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const listNotifications = asyncHandler(async (req, res) => {
  const result = await notificationService.list(req.user.id);
  res.status(200).json(result);
});

export const markNotificationRead = asyncHandler(async (req, res) => {
  const result = await notificationService.markRead(req.user.id, req.params.id);
  res.status(200).json(result);
});

export default {
  listNotifications,
  markNotificationRead,
};
