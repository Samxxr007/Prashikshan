import * as studentProfileRepo from "../repositories/studentProfileRepo.js";
import * as applicationRepo from "../repositories/applicationRepo.js";
import { savedOpportunities, learningRoadmaps, users } from "../config/firebase.js";
import { AppError } from "../utils/AppError.js";

const DEFAULT_PRIVACY = {
  profileVisibility: "employers",
  showEmailToIndustry: false,
  showResumeToApplicantsOnly: true,
};

export function computeProfileCompletion(profile) {
  if (!profile) return 0;

  const checks = [
    Boolean(String(profile.name || "").trim()),
    Boolean(String(profile.college || "").trim()),
    Boolean(String(profile.course || "").trim()),
    Boolean(String(profile.semester || "").trim()),
    Boolean(profile.graduationYear),
    Boolean(String(profile.bio || "").trim()),
    Array.isArray(profile.skills) && profile.skills.length > 0,
    Boolean(profile.resume && profile.resume.storageKey),
  ];

  const completed = checks.filter(Boolean).length;
  return Math.round((completed / checks.length) * 100);
}

export function buildInitialStudentProfile({ userId, name, email, now }) {
  const base = {
    userId,
    name,
    email,
    college: "",
    course: "",
    semester: "",
    graduationYear: null,
    bio: "",
    skills: [],
    verifiedSkills: [],
    resume: null,
    privacy: { ...DEFAULT_PRIVACY },
    createdAt: now,
    updatedAt: now,
  };
  base.profileCompletion = computeProfileCompletion(base);
  return base;
}

export async function getOwnProfile(userId) {
  const profile = await studentProfileRepo.findByUserId(userId);
  if (!profile) {
    throw AppError.notFound("Student profile not found", "PROFILE_NOT_FOUND");
  }
  return {
    ...profile,
    privacy: { ...DEFAULT_PRIVACY, ...(profile.privacy || {}) },
    profileCompletion: computeProfileCompletion(profile),
  };
}

export async function updateOwnProfile(userId, input) {
  const existing = await studentProfileRepo.findByUserId(userId);
  if (!existing) {
    throw AppError.notFound("Student profile not found", "PROFILE_NOT_FOUND");
  }

  const dedupedSkills =
    input.skills !== undefined
      ? Array.from(
          new Map(
            input.skills
              .map((s) => s.trim())
              .filter(Boolean)
              .map((s) => [s.toLowerCase(), s])
          ).values()
        )
      : existing.skills || [];

  const nextProfile = {
    ...existing,
    ...(input.name !== undefined ? { name: input.name } : {}),
    ...(input.college !== undefined ? { college: input.college } : {}),
    ...(input.course !== undefined ? { course: input.course } : {}),
    ...(input.semester !== undefined ? { semester: input.semester } : {}),
    ...(input.graduationYear !== undefined ? { graduationYear: input.graduationYear } : {}),
    ...(input.bio !== undefined ? { bio: input.bio } : {}),
    skills: dedupedSkills,
    privacy: {
      ...DEFAULT_PRIVACY,
      ...(existing.privacy || {}),
      ...(input.privacy || {}),
    },
  };

  nextProfile.profileCompletion = computeProfileCompletion(nextProfile);

  if (input.name !== undefined && input.name !== existing.name) {
    await users.doc(userId).update({
      name: input.name,
      updatedAt: new Date().toISOString(),
    });
  }

  return studentProfileRepo.upsert(userId, {
    name: nextProfile.name,
    college: nextProfile.college,
    course: nextProfile.course,
    semester: nextProfile.semester,
    graduationYear: nextProfile.graduationYear,
    bio: nextProfile.bio,
    skills: nextProfile.skills,
    privacy: nextProfile.privacy,
    profileCompletion: nextProfile.profileCompletion,
  });
}

export async function getDashboard(userId) {
  const [profile, appCounts, savedSnap, roadmapsSnap] = await Promise.all([
    getOwnProfile(userId),
    applicationRepo.countByStudentId(userId),
    savedOpportunities.where("studentId", "==", userId).count().get(),
    learningRoadmaps.where("userId", "==", userId).count().get(),
  ]);

  const verifiedSkillsCount = Array.isArray(profile.verifiedSkills)
    ? profile.verifiedSkills.filter((s) => s.verificationStatus === "platform_assessed").length
    : 0;

  return {
    profileCompletion: profile.profileCompletion,
    applications: appCounts,
    savedOpportunitiesCount: savedSnap.data().count,
    roadmapsCount: roadmapsSnap.data().count,
    verifiedSkillsCount,
    hasResume: Boolean(profile.resume && profile.resume.storageKey),
  };
}

export default {
  computeProfileCompletion,
  buildInitialStudentProfile,
  getOwnProfile,
  updateOwnProfile,
  getDashboard,
};
