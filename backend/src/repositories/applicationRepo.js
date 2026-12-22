import { db, applications, opportunities } from "../config/firebase.js";
import { AppError } from "../utils/AppError.js";

const WITHDRAWABLE_STATUSES = ["Submitted", "Under review", "Shortlisted"];
const INDUSTRY_MUTABLE_STATUSES = ["Submitted", "Under review", "Shortlisted"];

function docToApp(doc) {
  if (!doc || !doc.exists) return null;
  return { id: doc.id, ...doc.data() };
}

export async function findById(applicationId) {
  const doc = await applications.doc(applicationId).get();
  return docToApp(doc);
}

export async function findByPair(opportunityId, studentId) {
  const doc = await applications.doc(`${opportunityId}__${studentId}`).get();
  return docToApp(doc);
}

export async function findByOpportunityAndStudent(opportunityId, studentId) {
  return findByPair(opportunityId, studentId);
}

export async function listByStudent(studentId) {
  const snap = await applications
    .where("studentId", "==", studentId)
    .orderBy("createdAt", "desc")
    .get();
  return snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
}

export async function listByOpportunity(opportunityId) {
  const snap = await applications.where("opportunityId", "==", opportunityId).get();
  const list = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
  list.sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
  return list;
}

export async function listByCompany(companyId) {
  const snap = await applications.where("companyId", "==", companyId).get();
  const list = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
  list.sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
  return list;
}

export async function applyTransactional({
  opportunityId,
  studentId,
  coverNote = "",
  resumeSnapshot = null,
  matchScoreSnapshot = 0,
  matchedSkillsSnapshot = [],
}) {
  const applicationId = `${opportunityId}__${studentId}`;
  const now = new Date().toISOString();

  return db.runTransaction(async (tx) => {
    const oppRef = opportunities.doc(opportunityId);
    const appRef = applications.doc(applicationId);

    const [oppSnap, appSnap] = await Promise.all([tx.get(oppRef), tx.get(appRef)]);

    if (!oppSnap.exists) {
      throw AppError.notFound("Opportunity not found", "OPPORTUNITY_NOT_FOUND");
    }

    const opp = { id: oppSnap.id, ...oppSnap.data() };

    if (opp.status !== "published" || opp.moderationStatus !== "approved") {
      throw AppError.conflict(
        "This opportunity is not open for applications",
        "OPPORTUNITY_NOT_OPEN"
      );
    }

    if (opp.deadline && new Date(opp.deadline).getTime() < Date.now()) {
      throw AppError.conflict(
        "The application deadline for this opportunity has passed",
        "OPPORTUNITY_EXPIRED"
      );
    }

    if (appSnap.exists) {
      throw AppError.conflict(
        "You have already applied to this opportunity",
        "ALREADY_APPLIED"
      );
    }

    const application = {
      id: applicationId,
      opportunityId,
      studentId,
      companyId: opp.companyId,
      coverNote,
      resumeSnapshot,
      status: "Submitted",
      industryNotes: "",
      matchScoreSnapshot,
      matchedSkillsSnapshot,
      statusHistory: [
        {
          status: "Submitted",
          changedBy: studentId,
          changedAt: now,
          note: "Application submitted",
        },
      ],
      createdAt: now,
      updatedAt: now,
    };

    tx.set(appRef, application);
    tx.update(oppRef, {
      applicantCount: Number(opp.applicantCount || 0) + 1,
      updatedAt: now,
    });

    return { application, opportunity: opp };
  });
}

export async function withdrawTransactional({ applicationId, studentId }) {
  const now = new Date().toISOString();

  return db.runTransaction(async (tx) => {
    const appRef = applications.doc(applicationId);
    const appSnap = await tx.get(appRef);

    if (!appSnap.exists) {
      throw AppError.notFound("Application not found", "APPLICATION_NOT_FOUND");
    }

    const current = { id: appSnap.id, ...appSnap.data() };
    if (current.studentId !== studentId) {
      throw AppError.forbidden("You do not have permission to withdraw this application", "FORBIDDEN");
    }

    if (!WITHDRAWABLE_STATUSES.includes(current.status)) {
      throw AppError.conflict(
        `Application cannot be withdrawn from status "${current.status}"`,
        "INVALID_STATUS_TRANSITION"
      );
    }

    const nextHistory = [
      ...(Array.isArray(current.statusHistory) ? current.statusHistory : []),
      {
        status: "Withdrawn",
        changedBy: studentId,
        changedAt: now,
        note: "Withdrawn by student",
      },
    ];

    tx.update(appRef, {
      status: "Withdrawn",
      statusHistory: nextHistory,
      updatedAt: now,
    });

    return {
      ...current,
      status: "Withdrawn",
      statusHistory: nextHistory,
      updatedAt: now,
    };
  });
}

export async function updateStatusTransactional({
  applicationId,
  companyId,
  actorId,
  targetStatus,
  industryNotes,
}) {
  const now = new Date().toISOString();

  return db.runTransaction(async (tx) => {
    const appRef = applications.doc(applicationId);
    const appSnap = await tx.get(appRef);

    if (!appSnap.exists) {
      throw AppError.notFound("Application not found", "APPLICATION_NOT_FOUND");
    }

    const current = { id: appSnap.id, ...appSnap.data() };
    const oppRef = opportunities.doc(current.opportunityId);
    const oppSnap = await tx.get(oppRef);

    const oppData = oppSnap.exists ? { id: oppSnap.id, ...oppSnap.data() } : null;
    const ownerCompanyId = oppData?.companyId || current.companyId;

    if (ownerCompanyId !== companyId) {
      throw AppError.forbidden(
        "You do not have permission to update this application",
        "FORBIDDEN"
      );
    }

    if (!INDUSTRY_MUTABLE_STATUSES.includes(current.status)) {
      throw AppError.conflict(
        `Application in status "${current.status}" cannot be transitioned to "${targetStatus}"`,
        "INVALID_STATUS_TRANSITION"
      );
    }

    const nextNotes =
      industryNotes !== undefined ? industryNotes : current.industryNotes || "";

    const nextHistory = [
      ...(Array.isArray(current.statusHistory) ? current.statusHistory : []),
      {
        status: targetStatus,
        changedBy: actorId,
        changedAt: now,
        note: industryNotes ? industryNotes : `Status updated to ${targetStatus}`,
      },
    ];

    tx.update(appRef, {
      status: targetStatus,
      industryNotes: nextNotes,
      statusHistory: nextHistory,
      updatedAt: now,
    });

    return {
      application: {
        ...current,
        status: targetStatus,
        industryNotes: nextNotes,
        statusHistory: nextHistory,
        updatedAt: now,
      },
      opportunity: oppData,
    };
  });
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

export async function listAll() {
  const snap = await applications.get();
  const list = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
  list.sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
  return list;
}

export async function countAll() {
  const snap = await applications.count().get();
  return snap.data().count;
}

export default {
  findById,
  findByPair,
  findByOpportunityAndStudent,
  listByStudent,
  listByOpportunity,
  listByCompany,
  listAll,
  countAll,
  applyTransactional,
  withdrawTransactional,
  updateStatusTransactional,
  hasNonWithdrawnApplicationFromStudentToCompany,
  countByStudentId,
  countByCompanyId,
};
