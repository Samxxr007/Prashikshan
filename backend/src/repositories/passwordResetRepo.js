import { db, passwordResets, users, sessions } from "../config/firebase.js";
import { AppError } from "../utils/AppError.js";

function docToReset(doc) {
  if (!doc || !doc.exists) return null;
  return { id: doc.id, ...doc.data() };
}

export async function create(resetRecord) {
  await passwordResets.doc(resetRecord.id).set(resetRecord);
  return resetRecord;
}

export async function findById(resetId) {
  const doc = await passwordResets.doc(resetId).get();
  return docToReset(doc);
}

export async function markUsedAndResetPasswordTransaction({ resetId, userId, passwordHash }) {
  const now = new Date().toISOString();

  return db.runTransaction(async (tx) => {
    const resetRef = passwordResets.doc(resetId);
    const userRef = users.doc(userId);

    const resetSnap = await tx.get(resetRef);
    const userSnap = await tx.get(userRef);
    const activeSessionsSnap = await tx.get(
      sessions.where("userId", "==", userId).where("revokedAt", "==", null)
    );

    if (!resetSnap.exists) {
      throw AppError.badRequest("Invalid or expired password reset token", "INVALID_RESET_TOKEN");
    }
    const resetData = resetSnap.data();
    if (resetData.usedAt !== null) {
      throw AppError.badRequest("Password reset token has already been used", "INVALID_RESET_TOKEN");
    }
    if (new Date(resetData.expiresAt).getTime() <= Date.now()) {
      throw AppError.badRequest("Password reset token has expired", "INVALID_RESET_TOKEN");
    }
    if (!userSnap.exists) {
      throw AppError.notFound("User account no longer exists", "USER_NOT_FOUND");
    }

    const currentVersion = Number(userSnap.data().tokenVersion || 0);

    tx.update(resetRef, { usedAt: now });
    tx.update(userRef, {
      passwordHash,
      tokenVersion: currentVersion + 1,
      updatedAt: now,
    });

    for (const sessionDoc of activeSessionsSnap.docs) {
      tx.update(sessionDoc.ref, { revokedAt: now, updatedAt: now });
    }

    return { userId, resetId };
  });
}

export default {
  create,
  findById,
  markUsedAndResetPasswordTransaction,
};
