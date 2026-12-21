import { auditLogs } from "../config/firebase.js";

export async function create(entry) {
  await auditLogs.doc(entry.id).set(entry);
  return entry;
}

export async function list({ actorId, action, page = 1, limit = 20 } = {}) {
  let query = auditLogs;
  if (actorId) {
    query = query.where("actorId", "==", actorId);
  }
  query = query.orderBy("createdAt", "desc");

  const snap = await query.get();
  let items = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));

  if (action) {
    items = items.filter((item) => item.action === action);
  }

  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const start = (page - 1) * limit;

  return {
    items: items.slice(start, start + limit),
    pagination: { page, limit, total, totalPages },
  };
}

export default {
  create,
  list,
};
