import { notifications } from "../config/firebase.js";
import { AppError } from "../utils/AppError.js";
import { newId } from "../utils/uuid.js";

export async function create({ userId, type, title, body, link = null }) {
  const id = newId();
  const record = {
    id,
    userId,
    type,
    title,
    body,
    link,
    readAt: null,
    createdAt: new Date().toISOString(),
  };
  await notifications.doc(id).set(record);
  return record;
}

export async function listByUser(userId, { limit = 50 } = {}) {
  const snap = await notifications.where("userId", "==", userId).get();
  const items = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
  items.sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
  const unreadCount = items.filter((n) => n.readAt === null).length;
  return {
    items: items.slice(0, limit),
    unreadCount,
  };
}

export async function countUnreadByUser(userId) {
  const snap = await notifications
    .where("userId", "==", userId)
    .where("readAt", "==", null)
    .count()
    .get();
  return snap.data().count;
}

export async function markRead(notificationId, userId) {
  const ref = notifications.doc(notificationId);
  const doc = await ref.get();
  if (!doc.exists) {
    throw AppError.notFound("Notification not found", "NOTIFICATION_NOT_FOUND");
  }
  const data = { id: doc.id, ...doc.data() };
  if (data.userId !== userId) {
    throw AppError.forbidden("You cannot modify another user's notification", "FORBIDDEN");
  }
  if (data.readAt !== null) {
    return data;
  }
  const readAt = new Date().toISOString();
  await ref.update({ readAt });
  return { ...data, readAt };
}

export default {
  create,
  listByUser,
  countUnreadByUser,
  markRead,
};
