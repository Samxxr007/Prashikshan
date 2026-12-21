import { opportunities } from "../config/firebase.js";

export async function findById(opportunityId) {
  const doc = await opportunities.doc(opportunityId).get();
  if (!doc.exists) return null;
  return { id: doc.id, ...doc.data() };
}

export async function findByCompanyId(companyId) {
  const snap = await opportunities.where("companyId", "==", companyId).get();
  return snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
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
  findById,
  findByCompanyId,
  countByCompanyId,
  countAll,
};
