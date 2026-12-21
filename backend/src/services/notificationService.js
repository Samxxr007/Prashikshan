import * as notificationRepo from "../repositories/notificationRepo.js";

export async function list(userId) {
  return notificationRepo.listByUser(userId);
}

export async function markRead(userId, notificationId) {
  const notification = await notificationRepo.markRead(notificationId, userId);
  return { notification };
}

export default {
  list,
  markRead,
};
