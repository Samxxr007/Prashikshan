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

export default {
  findByUserId,
  upsert,
  countAll,
  countByVerificationStatus,
};
