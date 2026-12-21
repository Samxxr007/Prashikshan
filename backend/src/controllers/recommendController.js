import * as studentProfileRepo from "../repositories/studentProfileRepo.js";
import * as opportunityRepo from "../repositories/opportunityRepo.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { computeSkillMatch } from "../utils/skillMatcher.js";

export const getRecommendations = asyncHandler(async (req, res) => {
  const profile = await studentProfileRepo.findByUserId(req.user.id);
  if (!profile) {
    return res.status(200).json([]);
  }

  const published = await opportunityRepo.listPublishedApproved();
  const now = Date.now();
  const results = [];

  for (const opp of published) {
    if (opp.deadline && new Date(opp.deadline).getTime() < now) {
      continue;
    }

    const match = computeSkillMatch(
      profile.skills || [],
      profile.verifiedSkills || [],
      opp.requiredSkills || []
    );

    results.push({
      opportunity: opp,
      matchScore: match.matchScore,
      matchedSkills: match.matchedSkills,
      missingSkills: match.missingSkills,
      explanation: match.explanation,
    });
  }

  results.sort((a, b) => b.matchScore - a.matchScore);
  return res.status(200).json(results);
});

export default { getRecommendations };
