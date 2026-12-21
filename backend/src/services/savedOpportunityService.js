import * as savedOpportunityRepo from "../repositories/savedOpportunityRepo.js";
import * as opportunityRepo from "../repositories/opportunityRepo.js";
import * as applicationRepo from "../repositories/applicationRepo.js";
import * as studentProfileRepo from "../repositories/studentProfileRepo.js";
import { computeSkillMatch } from "../utils/skillMatcher.js";
import { AppError } from "../utils/AppError.js";

export async function save(studentId, opportunityId) {
  const opp = await opportunityRepo.findById(opportunityId);
  if (!opp) {
    throw AppError.notFound("Opportunity not found", "OPPORTUNITY_NOT_FOUND");
  }
  if (opp.status !== "published" || opp.moderationStatus !== "approved") {
    throw AppError.conflict("Only published opportunities can be saved", "OPPORTUNITY_NOT_OPEN");
  }

  const saved = await savedOpportunityRepo.save(studentId, opportunityId);
  return { saved };
}

export async function unsave(studentId, opportunityId) {
  await savedOpportunityRepo.remove(studentId, opportunityId);
  return { removed: true };
}

export async function listSaved(studentId) {
  const [savedDocs, studentApps, profile] = await Promise.all([
    savedOpportunityRepo.listByStudent(studentId),
    applicationRepo.listByStudent(studentId),
    studentProfileRepo.findByUserId(studentId),
  ]);

  const oppMap = await opportunityRepo.findByIds(savedDocs.map((s) => s.opportunityId));
  const appByOppId = new Map(studentApps.map((a) => [a.opportunityId, a]));

  const items = [];
  for (const savedDoc of savedDocs) {
    const opp = oppMap.get(savedDoc.opportunityId);
    if (!opp) continue;

    const existingApp = appByOppId.get(opp.id) || null;
    const match = computeSkillMatch(
      profile?.skills || [],
      profile?.verifiedSkills || [],
      opp.requiredSkills || []
    );

    items.push({
      savedId: savedDoc.id,
      savedAt: savedDoc.createdAt,
      ...opp,
      hasApplied: Boolean(existingApp),
      applicationId: existingApp?.id || null,
      applicationStatus: existingApp?.status || null,
      isSaved: true,
      matchScore: match.matchScore,
      matchedSkills: match.matchedSkills,
      missingSkills: match.missingSkills,
      matchExplanation: match.explanation,
    });
  }

  return { items };
}

export default {
  save,
  unsave,
  listSaved,
};
