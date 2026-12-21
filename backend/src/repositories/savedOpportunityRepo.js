import { savedOpportunities } from "../config/firebase.js";

export async function findByPair(studentId, opportunityId) {
  const doc = await savedOpportunities.doc(`${studentId}__${opportunityId}`).get();
  if (!doc.exists) return null;
  return { id: doc.id, ...doc.data() };
}

export async function save(studentId, opportunityId) {
  const id = `${studentId}__${opportunityId}`;
  const ref = savedOpportunities.doc(id);
  const existing = await ref.get();
  if (existing.exists) {
    return { id: existing.id, ...existing.data() };
  }

  const record = {
    id,
    studentId,
    opportunityId,
    createdAt: new Date().toISOString(),
  };
  await ref.set(record);
  return record;
}

export async function remove(studentId, opportunityId) {
  const id = `${studentId}__${opportunityId}`;
  await savedOpportunities.doc(id).delete();
  return true;
}

export async function listByStudent(studentId) {
  const snap = await savedOpportunities.where("studentId", "==", studentId).get();
  const items = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
  items.sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
  return items;
}

export async function countByStudent(studentId) {
  const snap = await savedOpportunities.where("studentId", "==", studentId).count().get();
  return snap.data().count;
}

export default {
  findByPair,
  save,
  remove,
  listByStudent,
  countByStudent,
};
