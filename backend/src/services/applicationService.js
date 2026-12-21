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

export default {
  apply,
  listMyApplications,
  withdraw,
};
