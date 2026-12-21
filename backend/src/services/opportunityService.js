import * as opportunityRepo from "../repositories/opportunityRepo.js";
import * as applicationRepo from "../repositories/applicationRepo.js";
import * as savedOpportunityRepo from "../repositories/savedOpportunityRepo.js";
import * as studentProfileRepo from "../repositories/studentProfileRepo.js";
import { computeSkillMatch, normalizeSkill } from "../utils/skillMatcher.js";
import { AppError } from "../utils/AppError.js";

export async function listOpportunities(reqUser, query) {
  const { q, type, workMode, skill, openOnly, sort, page, limit } = query;

  const allPublished = await opportunityRepo.listPublishedApproved();
  const now = Date.now();

  let filtered = allPublished.filter((opp) => {
    if (openOnly && opp.deadline && new Date(opp.deadline).getTime() < now) {
      return false;
    }
    if (type && opp.type !== type) {
      return false;
    }
    if (workMode && opp.workMode !== workMode) {
      return false;
    }
    if (skill) {
      const targetNorm = normalizeSkill(skill);
      const oppSkills = Array.isArray(opp.requiredSkills) ? opp.requiredSkills : [];
      if (!oppSkills.some((s) => normalizeSkill(s) === targetNorm)) {
        return false;
      }
    }
    if (q && q.trim().length > 0) {
      const term = q.trim().toLowerCase();
      const inTitle = String(opp.title || "").toLowerCase().includes(term);
      const inCompany = String(opp.companyName || "").toLowerCase().includes(term);
      const inDesc = String(opp.description || "").toLowerCase().includes(term);
      const inLocation = String(opp.location || "").toLowerCase().includes(term);
      const inSkills =
        Array.isArray(opp.requiredSkills) &&
        opp.requiredSkills.some((s) => String(s).toLowerCase().includes(term));
      if (!inTitle && !inCompany && !inDesc && !inLocation && !inSkills) {
        return false;
      }
    }
    return true;
  });

  let studentProfile = null;
  const appByOppId = new Map();
  const savedOppIds = new Set();

  if (reqUser?.role === "student") {
    const [profile, studentApps, studentSaved] = await Promise.all([
      studentProfileRepo.findByUserId(reqUser.id),
      applicationRepo.listByStudent(reqUser.id),
      savedOpportunityRepo.listByStudent(reqUser.id),
    ]);
    studentProfile = profile;
    for (const app of studentApps) {
      appByOppId.set(app.opportunityId, app);
    }
    for (const s of studentSaved) {
      savedOppIds.add(s.opportunityId);
    }
  }

  const enriched = filtered.map((opp) => {
    const existingApp = appByOppId.get(opp.id) || null;
    const isSaved = savedOppIds.has(opp.id);

    if (reqUser?.role === "student") {
      const match = computeSkillMatch(
        studentProfile?.skills || [],
        studentProfile?.verifiedSkills || [],
        opp.requiredSkills || []
      );
      return {
        ...opp,
        hasApplied: Boolean(existingApp),
        applicationId: existingApp?.id || null,
        applicationStatus: existingApp?.status || null,
        isSaved,
        matchScore: match.matchScore,
        matchedSkills: match.matchedSkills,
        missingSkills: match.missingSkills,
        matchExplanation: match.explanation,
      };
    }

    return {
      ...opp,
      hasApplied: false,
      applicationId: null,
      applicationStatus: null,
      isSaved: false,
      matchScore: null,
      matchedSkills: [],
      missingSkills: [],
      matchExplanation: null,
    };
  });

  if (sort === "deadline") {
    enriched.sort((a, b) => {
      const da = a.deadline ? new Date(a.deadline).getTime() : Number.MAX_SAFE_INTEGER;
      const db = b.deadline ? new Date(b.deadline).getTime() : Number.MAX_SAFE_INTEGER;
      return da - db;
    });
  } else if (sort === "match") {
    enriched.sort((a, b) => {
      const diff = Number(b.matchScore ?? -1) - Number(a.matchScore ?? -1);
      if (diff !== 0) return diff;
      return String(b.createdAt || "").localeCompare(String(a.createdAt || ""));
    });
  } else {
    enriched.sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
  }

  const total = enriched.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const start = (page - 1) * limit;

  return {
    items: enriched.slice(start, start + limit),
    pagination: { page, limit, total, totalPages },
  };
}

export async function getOpportunityDetail(reqUser, opportunityId) {
  const opp = await opportunityRepo.findById(opportunityId);
  if (!opp) {
    throw AppError.notFound("Opportunity not found", "OPPORTUNITY_NOT_FOUND");
  }

  const isPubliclyVisible = opp.status === "published" && opp.moderationStatus === "approved";
  const isOwnerOrAdmin =
    reqUser?.role === "admin" ||
    (reqUser?.role === "industry" && opp.companyId === reqUser.id);

  if (!isPubliclyVisible && !isOwnerOrAdmin) {
    throw AppError.forbidden(
      "You do not have permission to view this opportunity",
      "FORBIDDEN"
    );
  }

  if (reqUser?.role === "student") {
    const [profile, existingApp, savedDoc] = await Promise.all([
      studentProfileRepo.findByUserId(reqUser.id),
      applicationRepo.findByPair(opportunityId, reqUser.id),
      savedOpportunityRepo.findByPair(reqUser.id, opportunityId),
    ]);

    const match = computeSkillMatch(
      profile?.skills || [],
      profile?.verifiedSkills || [],
      opp.requiredSkills || []
    );

    return {
      opportunity: {
        ...opp,
        hasApplied: Boolean(existingApp),
        applicationId: existingApp?.id || null,
        applicationStatus: existingApp?.status || null,
        isSaved: Boolean(savedDoc),
        matchScore: match.matchScore,
        matchedSkills: match.matchedSkills,
        verifiedMatches: match.verifiedMatches,
        selfReportedMatches: match.selfReportedMatches,
        missingSkills: match.missingSkills,
        matchExplanation: match.explanation,
      },
    };
  }

  return {
    opportunity: {
      ...opp,
      hasApplied: false,
      applicationId: null,
      applicationStatus: null,
      isSaved: false,
      matchScore: null,
      matchedSkills: [],
      verifiedMatches: [],
      selfReportedMatches: [],
      missingSkills: [],
      matchExplanation: null,
    },
  };
}

export default {
  listOpportunities,
  getOpportunityDetail,
};
