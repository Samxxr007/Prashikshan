import { opportunities } from "../config/firebase.js";

function docToOpp(doc) {
  if (!doc || !doc.exists) return null;
  return { id: doc.id, ...doc.data() };
}

export async function create(opportunity) {
  await opportunities.doc(opportunity.id).set(opportunity);
  return opportunity;
}

export async function update(opportunityId, fields) {
  const now = new Date().toISOString();
  await opportunities.doc(opportunityId).update({
    ...fields,
    updatedAt: now,
  });
  return findById(opportunityId);
}

export async function deleteById(opportunityId) {
  await opportunities.doc(opportunityId).delete();
  return true;
}

export async function findById(opportunityId) {
  const doc = await opportunities.doc(opportunityId).get();
  return docToOpp(doc);
}

export async function findByIds(ids = []) {
  const uniqueIds = Array.from(new Set(ids.filter(Boolean)));
  if (uniqueIds.length === 0) return new Map();
  const docs = await Promise.all(uniqueIds.map((id) => opportunities.doc(id).get()));
  const map = new Map();
  for (const doc of docs) {
    if (doc.exists) {
      map.set(doc.id, { id: doc.id, ...doc.data() });
    }
  }
  return map;
}

export async function listPublishedApproved() {
  const snap = await opportunities
    .where("status", "==", "published")
    .where("moderationStatus", "==", "approved")
    .orderBy("createdAt", "desc")
    .get();
  return snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
}

export async function listAll() {
  const snap = await opportunities.get();
  const list = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
  list.sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
  return list;
}

export async function findByCompanyId(companyId) {
  const snap = await opportunities.where("companyId", "==", companyId).get();
  const list = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
  list.sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
  return list;
}

export async function listByCompany(companyId, statusFilter) {
  let list = await findByCompanyId(companyId);
  if (statusFilter) {
    list = list.filter((opp) => opp.status === statusFilter);
  }
  return list;
}

export async function countByCompanyId(companyId) {
  const list = await findByCompanyId(companyId);
  const counts = {
    total: list.length,
    draft: 0,
    published: 0,
    closed: 0,
    archived: 0,
    totalApplicants: 0,
  };

  for (const opp of list) {
    if (opp.status === "draft") counts.draft += 1;
    else if (opp.status === "published") counts.published += 1;
    else if (opp.status === "closed") counts.closed += 1;
    else if (opp.status === "archived") counts.archived += 1;
    counts.totalApplicants += Number(opp.applicantCount || 0);
  }

  return counts;
}

export async function countAll() {
  const snap = await opportunities.count().get();
  return snap.data().count;
}

export default {
  create,
  update,
  deleteById,
  findById,
  findByIds,
  listPublishedApproved,
  listAll,
  findByCompanyId,
  listByCompany,
  countByCompanyId,
  countAll,
};
