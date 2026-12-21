import { applications } from "../config/firebase.js";

export async function findByOpportunityAndStudent(opportunityId, studentId) {
  const doc = await applications.doc(`${opportunityId}__${studentId}`).get();
  if (!doc.exists) return null;
  return { id: doc.id, ...doc.data() };
}

export async function hasNonWithdrawnApplicationFromStudentToCompany(studentId, companyId) {
  const snap = await applications
    .where("studentId", "==", studentId)
    .where("companyId", "==", companyId)
    .get();

  return snap.docs.some((doc) => doc.data().status !== "Withdrawn");
}

export async function countByStudentId(studentId) {
  const snap = await applications.where("studentId", "==", studentId).get();
  const counts = {
    total: 0,
    submitted: 0,
    underReview: 0,
    shortlisted: 0,
    accepted: 0,
    rejected: 0,
    withdrawn: 0,
  };

  for (const doc of snap.docs) {
    const status = doc.data().status;
    counts.total += 1;
    if (status === "Submitted") counts.submitted += 1;
    else if (status === "Under review") counts.underReview += 1;
    else if (status === "Shortlisted") counts.shortlisted += 1;
    else if (status === "Accepted") counts.accepted += 1;
    else if (status === "Rejected") counts.rejected += 1;
    else if (status === "Withdrawn") counts.withdrawn += 1;
  }

  return counts;
}

export async function countByCompanyId(companyId) {
  const snap = await applications.where("companyId", "==", companyId).get();
  let total = 0;
  let active = 0;
  for (const doc of snap.docs) {
    total += 1;
    const status = doc.data().status;
    if (status !== "Withdrawn" && status !== "Rejected") {
      active += 1;
    }
  }
  return { total, active };
}

export default {
  findByOpportunityAndStudent,
  hasNonWithdrawnApplicationFromStudentToCompany,
  countByStudentId,
  countByCompanyId,
};
