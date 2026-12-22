import { sessions } from "../config/firebase.js";

function docToSession(doc) {
  if (!doc || !doc.exists) return null;
  return { id: doc.id, ...doc.data() };
}

export async function create(session) {
  await sessions.doc(session.id).set(session);
  return session;
}

export async function findById(sessionId) {
  const doc = await sessions.doc(sessionId).get();
  return docToSession(doc);
}

export async function rotateToken(sessionId, { refreshTokenHash, expiresAt }) {
  const now = new Date().toISOString();
  await sessions.doc(sessionId).update({
    refreshTokenHash,
    expiresAt,
    updatedAt: now,
  });
}

export async function revokeById(sessionId) {
  const now = new Date().toISOString();
  const ref = sessions.doc(sessionId);
  const doc = await ref.get();
  if (!doc.exists) return false;
  if (!doc.data().revokedAt) {
    await ref.update({ revokedAt: now, updatedAt: now });
  }
  return true;
}

export async function revokeAllForUser(userId) {
  const now = new Date().toISOString();
  const snap = await sessions
    .where("userId", "==", userId)
    .where("revokedAt", "==", null)
    .get();

  if (snap.empty) return 0;

  const batch = sessions.firestore.batch();
  for (const doc of snap.docs) {
    batch.update(doc.ref, { revokedAt: now, updatedAt: now });
  }
  await batch.commit();
  return snap.size;
}

export default {
  create,
  findById,
  rotateToken,
  revokeById,
  revokeAllForUser,
};
