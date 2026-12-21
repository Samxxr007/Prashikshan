import { db, users, sessions, studentProfiles, industryProfiles } from "../config/firebase.js";
import { AppError } from "../utils/AppError.js";

function docToUser(doc) {
  if (!doc || !doc.exists) return null;
  return { id: doc.id, ...doc.data() };
}

export async function findById(userId) {
  const doc = await users.doc(userId).get();
  return docToUser(doc);
}

export async function findByEmailLower(emailLower) {
  const snap = await users.where("emailLower", "==", emailLower).limit(1).get();
  if (snap.empty) return null;
  return docToUser(snap.docs[0]);
}

export async function createUserWithProfileTransaction({ user, studentProfile = null, industryProfile = null }) {
  return db.runTransaction(async (tx) => {
    const existingSnap = await tx.get(users.where("emailLower", "==", user.emailLower).limit(1));
    if (!existingSnap.empty) {
      throw AppError.conflict("An account with this email already exists", "EMAIL_EXISTS");
    }

    const userRef = users.doc(user.id);
    tx.set(userRef, user);

    if (studentProfile) {
      tx.set(studentProfiles.doc(user.id), studentProfile);
    }
    if (industryProfile) {
      tx.set(industryProfiles.doc(user.id), industryProfile);
    }

    return { id: user.id, ...user };
  });
}

export async function createAdminTransaction(adminUser) {
  return db.runTransaction(async (tx) => {
    const existingSnap = await tx.get(users.where("emailLower", "==", adminUser.emailLower).limit(1));
    if (!existingSnap.empty) {
      throw AppError.conflict("An account with this email already exists", "EMAIL_EXISTS");
    }

    tx.set(users.doc(adminUser.id), adminUser);
    return { id: adminUser.id, ...adminUser };
  });
}

export async function updateLastLogin(userId, timestamp = new Date().toISOString()) {
  await users.doc(userId).update({
    lastLoginAt: timestamp,
    updatedAt: timestamp,
  });
}

export async function incrementTokenVersionAndRevokeSessions(userId) {
  const now = new Date().toISOString();
  await db.runTransaction(async (tx) => {
    const userRef = users.doc(userId);
    const userSnap = await tx.get(userRef);
    if (!userSnap.exists) {
      throw AppError.notFound("User not found", "USER_NOT_FOUND");
    }
    const activeSessionsSnap = await tx.get(
      sessions.where("userId", "==", userId).where("revokedAt", "==", null)
    );

    const currentVersion = Number(userSnap.data().tokenVersion || 0);
    tx.update(userRef, {
      tokenVersion: currentVersion + 1,
      updatedAt: now,
    });

    for (const sessionDoc of activeSessionsSnap.docs) {
      tx.update(sessionDoc.ref, { revokedAt: now });
    }
  });
}

export async function updateStatusWithSessionRevocation({ userId, status }) {
  const now = new Date().toISOString();
  return db.runTransaction(async (tx) => {
    const userRef = users.doc(userId);
    const userSnap = await tx.get(userRef);
    if (!userSnap.exists) {
      throw AppError.notFound("User not found", "USER_NOT_FOUND");
    }

    const userData = userSnap.data();
    const shouldRevoke = status === "suspended" || status === "archived";

    let activeSessionsSnap = null;
    if (shouldRevoke) {
      activeSessionsSnap = await tx.get(
        sessions.where("userId", "==", userId).where("revokedAt", "==", null)
      );
    }

    const nextVersion = shouldRevoke
      ? Number(userData.tokenVersion || 0) + 1
      : Number(userData.tokenVersion || 0);

    tx.update(userRef, {
      status,
      tokenVersion: nextVersion,
      updatedAt: now,
    });

    if (activeSessionsSnap) {
      for (const sessionDoc of activeSessionsSnap.docs) {
        tx.update(sessionDoc.ref, { revokedAt: now });
      }
    }

    return {
      id: userSnap.id,
      ...userData,
      status,
      tokenVersion: nextVersion,
      updatedAt: now,
    };
  });
}

export async function listUsers({ role, status, q, page = 1, limit = 20 } = {}) {
  let query = users;
  if (role) {
    query = query.where("role", "==", role);
  }
  const snap = await query.get();
  let items = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));

  if (status) {
    items = items.filter((u) => u.status === status);
  }
  if (q && q.trim().length > 0) {
    const term = q.trim().toLowerCase();
    items = items.filter(
      (u) =>
        String(u.name || "").toLowerCase().includes(term) ||
        String(u.email || "").toLowerCase().includes(term)
    );
  }

  items.sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));

  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const start = (page - 1) * limit;
  const paged = items.slice(start, start + limit);

  return {
    items: paged,
    pagination: { page, limit, total, totalPages },
  };
}

export default {
  findById,
  findByEmailLower,
  createUserWithProfileTransaction,
  createAdminTransaction,
  updateLastLogin,
  incrementTokenVersionAndRevokeSessions,
  updateStatusWithSessionRevocation,
  listUsers,
};
