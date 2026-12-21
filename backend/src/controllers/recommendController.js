import { studentProfiles, opportunities } from "../config/firebase.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { normalizeSkillName } from "../utils/slugify.js";

export const getRecommendations = asyncHandler(async (req, res) => {
  const profileSnap = await studentProfiles.doc(req.user.id).get();
  if (!profileSnap.exists) {
    return res.status(200).json([]);
  }

  const student = profileSnap.data();
  const studentSkills = new Set((student.skills || []).map(normalizeSkillName).filter(Boolean));

  const oppSnap = await opportunities
    .where("status", "==", "published")
    .where("moderationStatus", "==", "approved")
    .get();

  const now = Date.now();
  const results = [];

  for (const doc of oppSnap.docs) {
    const opp = { id: doc.id, ...doc.data() };
    if (opp.deadline && new Date(opp.deadline).getTime() < now) {
      continue;
    }

    const required = Array.isArray(opp.requiredSkills) ? opp.requiredSkills : [];
    if (required.length === 0) {
      results.push({
        opportunity: opp,
        matchScore: 0,
        matchedSkills: [],
        missingSkills: [],
      });
      continue;
    }

    const matchedSkills = [];
    const missingSkills = [];
    for (const skill of required) {
      if (studentSkills.has(normalizeSkillName(skill))) {
        matchedSkills.push(skill);
      } else {
        missingSkills.push(skill);
      }
    }

    const matchScore = Math.round((matchedSkills.length / required.length) * 100);
    results.push({
      opportunity: opp,
      matchScore,
      matchedSkills,
      missingSkills,
    });
  }

  results.sort((a, b) => b.matchScore - a.matchScore);
  return res.status(200).json(results);
});

export default { getRecommendations };
