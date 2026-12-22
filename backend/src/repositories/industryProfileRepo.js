import { industryProfiles } from "../config/firebase.js";

function docToProfile(doc) {
  if (!doc || !doc.exists) return null;
  return { id: doc.id, ...doc.data() };
}

export async function findByUserId(userId) {
  const doc = await industryProfiles.doc(userId).get();
  return docToProfile(doc);
}

export async function upsert(userId, fields) {
  const now = new Date().toISOString();
  const payload = {
    ...fields,
    userId,
    updatedAt: now,
  };
  await industryProfiles.doc(userId).set(payload, { merge: true });
  return findByUserId(userId);
}

export async function countAll() {
  const snap = await industryProfiles.count().get();
  return snap.data().count;
}

export async function countByVerificationStatus(status) {
  const snap = await industryProfiles.where("verificationStatus", "==", status).count().get();
  return snap.data().count;
}

export async function listAll() {
  const snap = await industryProfiles.get();
  const list = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
  list.sort((a, b) => String(b.updatedAt || b.createdAt || "").localeCompare(String(a.updatedAt || a.createdAt || "")));
  return list;
}

export async function updateVerificationStatus(userId, { verificationStatus, moderationNote = "", reviewedBy = null }) {
  const now = new Date().toISOString();
  const payload = {
    verificationStatus,
    moderationNote,
    reviewedBy,
    reviewedAt: now,
    updatedAt: now,
  };
  await industryProfiles.doc(userId).set(payload, { merge: true });
  return findByUserId(userId);
}

export default {
  findByUserId,
  upsert,
  countAll,
  countByVerificationStatus,
  listAll,
  updateVerificationStatus,
};
