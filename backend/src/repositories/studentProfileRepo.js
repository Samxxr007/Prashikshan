import { studentProfiles } from "../config/firebase.js";

function docToProfile(doc) {
  if (!doc || !doc.exists) return null;
  return { id: doc.id, ...doc.data() };
}

export async function findByUserId(userId) {
  const doc = await studentProfiles.doc(userId).get();
  return docToProfile(doc);
}

export async function upsert(userId, fields) {
  const now = new Date().toISOString();
  const payload = {
    ...fields,
    userId,
    updatedAt: now,
  };
  await studentProfiles.doc(userId).set(payload, { merge: true });
  return findByUserId(userId);
}

export async function updateResume(userId, resumeMetadata, profileCompletion) {
  const now = new Date().toISOString();
  await studentProfiles.doc(userId).set(
    {
      resume: resumeMetadata,
      profileCompletion,
      updatedAt: now,
    },
    { merge: true }
  );
  return findByUserId(userId);
}

export async function listDiscoverable({ q, skill, page = 1, limit = 20 } = {}) {
  const snap = await studentProfiles.where("privacy.profileVisibility", "==", "employers").get();
  let items = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));

  if (skill && skill.trim().length > 0) {
    const targetSkill = skill.trim().toLowerCase();
    items = items.filter((profile) => {
      const skills = Array.isArray(profile.skills) ? profile.skills : [];
      const verified = Array.isArray(profile.verifiedSkills) ? profile.verifiedSkills : [];
      return (
        skills.some((s) => String(s).toLowerCase() === targetSkill) ||
        verified.some((vs) => String(vs.skill || "").toLowerCase() === targetSkill)
      );
    });
  }

  if (q && q.trim().length > 0) {
    const term = q.trim().toLowerCase();
    items = items.filter(
      (p) =>
        String(p.name || "").toLowerCase().includes(term) ||
        String(p.college || "").toLowerCase().includes(term) ||
        String(p.course || "").toLowerCase().includes(term) ||
        String(p.bio || "").toLowerCase().includes(term) ||
        (Array.isArray(p.skills) && p.skills.some((s) => String(s).toLowerCase().includes(term)))
    );
  }

  items.sort((a, b) => Number(b.profileCompletion || 0) - Number(a.profileCompletion || 0));

  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const start = (page - 1) * limit;
  return {
    items: items.slice(start, start + limit),
    pagination: { page, limit, total, totalPages },
  };
}

export async function countAll() {
  const snap = await studentProfiles.count().get();
  return snap.data().count;
}

export default {
  findByUserId,
  upsert,
  updateResume,
  listDiscoverable,
  countAll,
};
