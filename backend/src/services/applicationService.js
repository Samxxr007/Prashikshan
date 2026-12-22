import * as applicationRepo from "../repositories/applicationRepo.js";
import * as opportunityRepo from "../repositories/opportunityRepo.js";
import * as studentProfileRepo from "../repositories/studentProfileRepo.js";
import * as notificationRepo from "../repositories/notificationRepo.js";
import { computeSkillMatch } from "../utils/skillMatcher.js";
import { AppError } from "../utils/AppError.js";

export async function apply(studentUser, opportunityId, coverNote = "") {
  const [profile, opp] = await Promise.all([
    studentProfileRepo.findByUserId(studentUser.id),
    opportunityRepo.findById(opportunityId),
  ]);

  if (!opp) {
    throw AppError.notFound("Opportunity not found", "OPPORTUNITY_NOT_FOUND");
  }

  const match = computeSkillMatch(
    profile?.skills || [],
    profile?.verifiedSkills || [],
    opp.requiredSkills || []
  );

  const resumeSnapshot = profile?.resume?.storageKey
    ? {
        fileName: profile.resume.fileName,
        mimeType: profile.resume.mimeType,
        sizeBytes: profile.resume.sizeBytes,
        uploadedAt: profile.resume.uploadedAt,
      }
    : null;

  const { application, opportunity } = await applicationRepo.applyTransactional({
    opportunityId,
    studentId: studentUser.id,
    coverNote,
    resumeSnapshot,
    matchScoreSnapshot: match.matchScore,
    matchedSkillsSnapshot: match.matchedSkills,
  });

  if (opportunity.companyId) {
    await notificationRepo.create({
      userId: opportunity.companyId,
      type: "application_received",
      title: "New applicant",
      body: `${studentUser.name} applied to ${opportunity.title}`,
      link: `/industry/opportunities/${opportunity.id}/applicants`,
    });
  }

  return { application };
}

export async function listMyApplications(studentId) {
  const apps = await applicationRepo.listByStudent(studentId);
  const oppIds = apps.map((a) => a.opportunityId);
  const oppMap = await opportunityRepo.findByIds(oppIds);

  const items = apps.map((app) => {
    const opp = oppMap.get(app.opportunityId);
    return {
      ...app,
      opportunityTitle: opp?.title || "Unavailable Opportunity",
      companyName: opp?.companyName || "Unknown Company",
      type: opp?.type || null,
      workMode: opp?.workMode || null,
      location: opp?.location || "",
      deadline: opp?.deadline || null,
      opportunityStatus: opp?.status || "unknown",
    };
  });

  return { items };
}

export async function withdraw(studentId, applicationId) {
  const application = await applicationRepo.withdrawTransactional({
    applicationId,
    studentId,
  });
  return { application };
}

export async function listForOpportunity(caller, opportunityId, { q, status } = {}) {
  const opp = await opportunityRepo.findById(opportunityId);
  if (!opp) {
    throw AppError.notFound("Opportunity not found", "OPPORTUNITY_NOT_FOUND");
  }

  const isAuthorized =
    caller.role === "admin" ||
    (caller.role === "industry" && opp.companyId === caller.id);

  if (!isAuthorized) {
    throw AppError.forbidden(
      "You do not have permission to view applicants for this opportunity",
      "FORBIDDEN"
    );
  }

  const apps = await applicationRepo.listByOpportunity(opportunityId);
  const profileMap = await studentProfileRepo.findByUserIds(apps.map((a) => a.studentId));

  let items = apps.map((app) => {
    const profile = profileMap.get(app.studentId);
    const match = computeSkillMatch(
      profile?.skills || [],
      profile?.verifiedSkills || [],
      opp.requiredSkills || []
    );

    const hasResume = Boolean(profile?.resume?.storageKey);
    const isNonWithdrawn = app.status !== "Withdrawn";
    const isPublicResume =
      profile?.privacy?.profileVisibility === "employers" &&
      profile?.privacy?.showResumeToApplicantsOnly === false;

    const resumeAccessible =
      hasResume && (caller.role === "admin" || isNonWithdrawn || isPublicResume);

    const showEmail =
      caller.role === "admin" ||
      isNonWithdrawn ||
      Boolean(profile?.privacy?.showEmailToIndustry);

    return {
      ...app,
      studentName: profile?.name || "Student",
      studentEmail: showEmail ? profile?.email || null : null,
      college: profile?.college || "",
      course: profile?.course || "",
      semester: profile?.semester || "",
      graduationYear: profile?.graduationYear ?? null,
      skills: Array.isArray(profile?.skills) ? profile.skills : [],
      verifiedSkills: Array.isArray(profile?.verifiedSkills) ? profile.verifiedSkills : [],
      hasResume,
      resumeFileName: profile?.resume?.fileName || app.resumeSnapshot?.fileName || null,
      resumeAccessible,
      matchScore: match.matchScore,
      matchedSkills: match.matchedSkills,
      verifiedMatches: match.verifiedMatches,
      selfReportedMatches: match.selfReportedMatches,
      missingSkills: match.missingSkills,
      matchExplanation: match.explanation,
    };
  });

  if (status) {
    items = items.filter((item) => item.status === status);
  }

  if (q && q.trim().length > 0) {
    const term = q.trim().toLowerCase();
    items = items.filter(
      (item) =>
        String(item.studentName || "").toLowerCase().includes(term) ||
        String(item.college || "").toLowerCase().includes(term) ||
        String(item.course || "").toLowerCase().includes(term) ||
        String(item.coverNote || "").toLowerCase().includes(term) ||
        item.skills.some((s) => String(s).toLowerCase().includes(term))
    );
  }

  return {
    opportunity: {
      id: opp.id,
      title: opp.title,
      status: opp.status,
      requiredSkills: Array.isArray(opp.requiredSkills) ? opp.requiredSkills : [],
    },
    items,
  };
}

export async function updateStatus(industryUser, applicationId, { status, industryNotes }) {
  const { application, opportunity } = await applicationRepo.updateStatusTransactional({
    applicationId,
    companyId: industryUser.id,
    actorId: industryUser.id,
    targetStatus: status,
    industryNotes,
  });

  await notificationRepo.create({
    userId: application.studentId,
    type: "application_status",
    title: "Application status updated",
    body: `Your application for ${opportunity?.title || "an opportunity"} is now ${status}`,
    link: "/student/applications",
  });

  return { application };
}

export default {
  apply,
  listMyApplications,
  withdraw,
  listForOpportunity,
  updateStatus,
};
