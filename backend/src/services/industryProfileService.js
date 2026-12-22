import * as industryProfileRepo from "../repositories/industryProfileRepo.js";
import * as opportunityRepo from "../repositories/opportunityRepo.js";
import * as applicationRepo from "../repositories/applicationRepo.js";
import * as studentProfileRepo from "../repositories/studentProfileRepo.js";
import { AppError } from "../utils/AppError.js";

export function buildInitialIndustryProfile({ userId, companyName, contactName, contactEmail, now }) {
  return {
    userId,
    companyName,
    industry: "",
    location: "",
    website: "",
    bio: "",
    contactName,
    contactEmail,
    verificationStatus: "pending",
    verificationNotes: "",
    verifiedBy: null,
    verifiedAt: null,
    createdAt: now,
    updatedAt: now,
  };
}

export function computeIndustryProfileCompletion(profile) {
  if (!profile) return 0;
  const checks = [
    Boolean(String(profile.companyName || "").trim()),
    Boolean(String(profile.industry || "").trim()),
    Boolean(String(profile.location || "").trim()),
    Boolean(String(profile.website || "").trim()),
    Boolean(String(profile.bio || "").trim()),
    Boolean(String(profile.contactName || "").trim()),
    Boolean(String(profile.contactEmail || "").trim()),
  ];
  const completed = checks.filter(Boolean).length;
  return Math.round((completed / checks.length) * 100);
}

function projectTalentProfile(profile, callerRole, { hasApplicantAccess = false } = {}) {
  const showEmail = callerRole === "admin" || Boolean(profile.privacy?.showEmailToIndustry);
  const hasResume = Boolean(profile.resume && profile.resume.storageKey);
  const resumeAccessible =
    hasResume &&
    (callerRole === "admin" ||
      hasApplicantAccess ||
      (profile.privacy?.profileVisibility === "employers" &&
        profile.privacy?.showResumeToApplicantsOnly === false));

  return {
    userId: profile.userId || profile.id,
    name: profile.name || "",
    email: showEmail ? profile.email || null : null,
    college: profile.college || "",
    course: profile.course || "",
    semester: profile.semester || "",
    graduationYear: profile.graduationYear ?? null,
    bio: profile.bio || "",
    skills: Array.isArray(profile.skills) ? profile.skills : [],
    verifiedSkills: Array.isArray(profile.verifiedSkills) ? profile.verifiedSkills : [],
    hasResume,
    resumeAccessible,
    canDownloadResume: resumeAccessible,
    profileCompletion: Number(profile.profileCompletion || 0),
  };
}

export async function getOwnProfile(userId) {
  const profile = await industryProfileRepo.findByUserId(userId);
  if (!profile) {
    throw AppError.notFound("Industry profile not found", "PROFILE_NOT_FOUND");
  }
  return {
    ...profile,
    profileCompletion: computeIndustryProfileCompletion(profile),
  };
}

export async function updateOwnProfile(userId, input) {
  const existing = await industryProfileRepo.findByUserId(userId);
  if (!existing) {
    throw AppError.notFound("Industry profile not found", "PROFILE_NOT_FOUND");
  }

  const updated = await industryProfileRepo.upsert(userId, {
    ...(input.companyName !== undefined ? { companyName: input.companyName } : {}),
    ...(input.industry !== undefined ? { industry: input.industry } : {}),
    ...(input.location !== undefined ? { location: input.location } : {}),
    ...(input.website !== undefined ? { website: input.website } : {}),
    ...(input.bio !== undefined ? { bio: input.bio } : {}),
    ...(input.contactName !== undefined ? { contactName: input.contactName } : {}),
    ...(input.contactEmail !== undefined ? { contactEmail: input.contactEmail } : {}),
  });

  return {
    ...updated,
    profileCompletion: computeIndustryProfileCompletion(updated),
  };
}

export async function getDashboard(userId) {
  const [profile, opps, apps] = await Promise.all([
    getOwnProfile(userId),
    opportunityRepo.listByCompany(userId),
    applicationRepo.listByCompany(userId),
  ]);

  const opportunityCounts = {
    total: opps.length,
    draft: opps.filter((o) => o.status === "draft").length,
    published: opps.filter((o) => o.status === "published").length,
    closed: opps.filter((o) => o.status === "closed").length,
    archived: opps.filter((o) => o.status === "archived").length,
  };

  const applicantCounts = {
    total: apps.length,
    submitted: apps.filter((a) => a.status === "Submitted").length,
    underReview: apps.filter((a) => a.status === "Under review").length,
    shortlisted: apps.filter((a) => a.status === "Shortlisted").length,
    accepted: apps.filter((a) => a.status === "Accepted").length,
    rejected: apps.filter((a) => a.status === "Rejected").length,
    withdrawn: apps.filter((a) => a.status === "Withdrawn").length,
  };

  const recentOpportunities = opps.slice(0, 5).map((opp) => ({
    id: opp.id,
    title: opp.title,
    type: opp.type,
    workMode: opp.workMode,
    status: opp.status,
    applicantCount: Number(opp.applicantCount || 0),
    deadline: opp.deadline,
    createdAt: opp.createdAt,
  }));

  const recentAppsRaw = apps.slice(0, 5);
  const oppMap = new Map(opps.map((o) => [o.id, o]));
  const profileMap = await studentProfileRepo.findByUserIds(
    recentAppsRaw.map((a) => a.studentId)
  );

  const recentApplicants = recentAppsRaw.map((app) => {
    const opp = oppMap.get(app.opportunityId);
    const stu = profileMap.get(app.studentId);
    return {
      id: app.id,
      opportunityId: app.opportunityId,
      opportunityTitle: opp?.title || "Opportunity",
      studentId: app.studentId,
      studentName: stu?.name || "Student",
      college: stu?.college || "",
      status: app.status,
      matchScoreSnapshot: app.matchScoreSnapshot ?? null,
      createdAt: app.createdAt,
    };
  });

  return {
    verificationStatus: profile.verificationStatus || "pending",
    profileCompletion: computeIndustryProfileCompletion(profile),
    opportunityCounts,
    applicantCounts,
    recentOpportunities,
    recentApplicants,
  };
}

export async function listTalent(caller, { q, skill, page, limit }) {
  const result = await studentProfileRepo.listDiscoverable({ q, skill, page, limit });
  return {
    items: result.items.map((p) => projectTalentProfile(p, caller.role)),
    pagination: result.pagination,
  };
}

export async function getTalentDetail(caller, studentId) {
  const profile = await studentProfileRepo.findByUserId(studentId);
  if (!profile) {
    throw AppError.notFound("Student profile not found", "PROFILE_NOT_FOUND");
  }

  if (caller.role !== "admin" && profile.privacy?.profileVisibility !== "employers") {
    throw AppError.forbidden("This student profile is private", "PROFILE_PRIVATE");
  }

  const hasApplicantAccess =
    caller.role === "industry"
      ? await applicationRepo.hasNonWithdrawnApplicationFromStudentToCompany(studentId, caller.id)
      : false;

  return projectTalentProfile(profile, caller.role, { hasApplicantAccess });
}

// Legacy-named helpers preserved for internal callers
export async function searchTalent({ q, skill, page, limit, caller }) {
  return listTalent(caller, { q, skill, page, limit });
}

export async function getTalentById(studentId, caller) {
  return getTalentDetail(caller, studentId);
}

export default {
  buildInitialIndustryProfile,
  computeIndustryProfileCompletion,
  getOwnProfile,
  updateOwnProfile,
  getDashboard,
  listTalent,
  getTalentDetail,
  searchTalent,
  getTalentById,
};
