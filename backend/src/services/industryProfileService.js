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

function projectTalentProfile(profile, callerRole) {
  const showEmail = callerRole === "admin" || Boolean(profile.privacy?.showEmailToIndustry);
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
    hasResume: Boolean(profile.resume && profile.resume.storageKey),
    canDownloadResume:
      callerRole === "admin" ||
      (profile.privacy?.profileVisibility === "employers" &&
        profile.privacy?.showResumeToApplicantsOnly === false &&
        Boolean(profile.resume && profile.resume.storageKey)),
    profileCompletion: Number(profile.profileCompletion || 0),
  };
}

export async function getOwnProfile(userId) {
  const profile = await industryProfileRepo.findByUserId(userId);
  if (!profile) {
    throw AppError.notFound("Industry profile not found", "PROFILE_NOT_FOUND");
  }
  return profile;
}

export async function updateOwnProfile(userId, input) {
  const existing = await industryProfileRepo.findByUserId(userId);
  if (!existing) {
    throw AppError.notFound("Industry profile not found", "PROFILE_NOT_FOUND");
  }

  return industryProfileRepo.upsert(userId, {
    ...(input.companyName !== undefined ? { companyName: input.companyName } : {}),
    ...(input.industry !== undefined ? { industry: input.industry } : {}),
    ...(input.location !== undefined ? { location: input.location } : {}),
    ...(input.website !== undefined ? { website: input.website } : {}),
    ...(input.bio !== undefined ? { bio: input.bio } : {}),
    ...(input.contactName !== undefined ? { contactName: input.contactName } : {}),
    ...(input.contactEmail !== undefined ? { contactEmail: input.contactEmail } : {}),
  });
}

export async function getDashboard(userId) {
  const [profile, oppCounts, appCounts] = await Promise.all([
    getOwnProfile(userId),
    opportunityRepo.countByCompanyId(userId),
    applicationRepo.countByCompanyId(userId),
  ]);

  return {
    verificationStatus: profile.verificationStatus || "pending",
    opportunities: {
      total: oppCounts.total,
      draft: oppCounts.draft,
      published: oppCounts.published,
      closed: oppCounts.closed,
      archived: oppCounts.archived,
    },
    applicants: {
      total: appCounts.total,
      active: appCounts.active,
    },
  };
}

export async function searchTalent({ q, skill, page, limit, caller }) {
  const result = await studentProfileRepo.listDiscoverable({ q, skill, page, limit });
  return {
    items: result.items.map((p) => projectTalentProfile(p, caller.role)),
    pagination: result.pagination,
  };
}

export async function getTalentById(studentId, caller) {
  const profile = await studentProfileRepo.findByUserId(studentId);
  if (!profile) {
    throw AppError.notFound("Student profile not found", "PROFILE_NOT_FOUND");
  }

  if (caller.role !== "admin" && profile.privacy?.profileVisibility !== "employers") {
    throw AppError.forbidden("This student profile is private", "PROFILE_PRIVATE");
  }

  return projectTalentProfile(profile, caller.role);
}

export default {
  buildInitialIndustryProfile,
  getOwnProfile,
  updateOwnProfile,
  getDashboard,
  searchTalent,
  getTalentById,
};
