const SKILL_ALIASES = new Map([
  ["react", "react"],
  ["react.js", "react"],
  ["reactjs", "react"],
  ["node", "nodejs"],
  ["node.js", "nodejs"],
  ["nodejs", "nodejs"],
  ["vue", "vue"],
  ["vue.js", "vue"],
  ["vuejs", "vue"],
  ["express", "express"],
  ["express.js", "express"],
  ["expressjs", "express"],
  ["next", "nextjs"],
  ["next.js", "nextjs"],
  ["nextjs", "nextjs"],
]);

export function normalizeSkill(skill) {
  if (typeof skill !== "string") return "";
  const cleaned = skill.trim().toLowerCase().replace(/\s+/g, " ");
  if (!cleaned) return "";
  if (SKILL_ALIASES.has(cleaned)) {
    return SKILL_ALIASES.get(cleaned);
  }
  return cleaned.replace(/\.js\b/g, "js");
}

export function computeSkillMatch(studentSkills = [], verifiedSkills = [], requiredSkills = []) {
  const selfSet = new Set(
    (Array.isArray(studentSkills) ? studentSkills : [])
      .map(normalizeSkill)
      .filter(Boolean)
  );

  const verifiedSet = new Set(
    (Array.isArray(verifiedSkills) ? verifiedSkills : [])
      .filter((item) => item && item.verificationStatus === "platform_assessed")
      .map((item) => normalizeSkill(item.skill))
      .filter(Boolean)
  );

  // Deduplicate required skills canonically while preserving display casing
  const uniqueRequired = [];
  const seenRequired = new Set();
  for (const raw of Array.isArray(requiredSkills) ? requiredSkills : []) {
    if (typeof raw !== "string") continue;
    const label = raw.trim();
    const norm = normalizeSkill(label);
    if (!norm || seenRequired.has(norm)) continue;
    seenRequired.add(norm);
    uniqueRequired.push({ label, norm });
  }

  if (uniqueRequired.length === 0) {
    return {
      matchScore: 0,
      matchedSkills: [],
      verifiedMatches: [],
      selfReportedMatches: [],
      missingSkills: [],
      explanation: "No specific required skills listed for this opportunity.",
    };
  }

  const matchedSkills = [];
  const verifiedMatches = [];
  const selfReportedMatches = [];
  const missingSkills = [];

  for (const reqSkill of uniqueRequired) {
    if (verifiedSet.has(reqSkill.norm)) {
      matchedSkills.push(reqSkill.label);
      verifiedMatches.push(reqSkill.label);
    } else if (selfSet.has(reqSkill.norm)) {
      matchedSkills.push(reqSkill.label);
      selfReportedMatches.push(reqSkill.label);
    } else {
      missingSkills.push(reqSkill.label);
    }
  }

  const matchScore = Math.round((matchedSkills.length / uniqueRequired.length) * 100);

  let explanation;
  if (matchedSkills.length === 0) {
    explanation = `0 of ${uniqueRequired.length} required skills matched; missing: ${missingSkills.join(", ")}.`;
  } else if (missingSkills.length === 0) {
    explanation = `Matches all ${uniqueRequired.length} required skills (${verifiedMatches.length} platform-assessed, ${selfReportedMatches.length} self-reported).`;
  } else {
    explanation = `Matches ${matchedSkills.length} of ${uniqueRequired.length} required skills (${verifiedMatches.length} platform-assessed, ${selfReportedMatches.length} self-reported); missing: ${missingSkills.join(", ")}.`;
  }

  return {
    matchScore,
    matchedSkills,
    verifiedMatches,
    selfReportedMatches,
    missingSkills,
    explanation,
  };
}

export default {
  normalizeSkill,
  computeSkillMatch,
};
