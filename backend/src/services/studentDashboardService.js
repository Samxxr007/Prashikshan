import * as studentProfileRepo from "../repositories/studentProfileRepo.js";
import * as applicationRepo from "../repositories/applicationRepo.js";
import * as savedOpportunityRepo from "../repositories/savedOpportunityRepo.js";
import * as learningRoadmapRepo from "../repositories/learningRoadmapRepo.js";
import * as notificationRepo from "../repositories/notificationRepo.js";
import * as opportunityRepo from "../repositories/opportunityRepo.js";
import { computeProfileCompletion } from "./studentProfileService.js";
import { AppError } from "../utils/AppError.js";

function computeMissingFields(profile) {
  const missing = [];
  if (!String(profile?.college || "").trim()) missing.push("college");
  if (!String(profile?.course || "").trim()) missing.push("course");
  if (!String(profile?.semester || "").trim()) missing.push("semester");
  if (!profile?.graduationYear) missing.push("graduationYear");
  if (!String(profile?.bio || "").trim()) missing.push("bio");
  if (!Array.isArray(profile?.skills) || profile.skills.length === 0) missing.push("skills");
  if (!profile?.resume?.storageKey) missing.push("resume");
  return missing;
}

function computeNextAction({ profile, missingProfileFields, counts }) {
  if (missingProfileFields.includes("resume") || missingProfileFields.length >= 3) {
    return {
      type: "complete_profile",
      title: !profile?.resume?.storageKey
        ? "Upload your resume & finish profile details"
        : "Complete your student profile",
      description:
        "Companies review your college, skills, and uploaded PDF/DOCX resume when evaluating applications.",
      ctaLabel: "Complete profile",
      link: "/student/profile",
    };
  }

  if (counts.applicationsTotal === 0) {
    return {
      type: "explore_opportunities",
      title: "Explore matched opportunities",
      description:
        "Browse verified internships and industry projects ranked against your skill profile.",
      ctaLabel: "Browse opportunities",
      link: "/student/opportunities",
    };
  }

  if (counts.verifiedSkills === 0) {
    return {
      type: "verify_skills",
      title: "Earn a platform-assessed skill badge",
      description:
        "Complete a learning roadmap and pass a server-graded assessment to highlight verified skills.",
      ctaLabel: "Open learning workspace",
      link: "/learning",
    };
  }

  return {
    type: "track_applications",
    title: "Track your active applications",
    description:
      "Monitor status updates from employers and discover new opportunities matching your skills.",
    ctaLabel: "View applications",
    link: "/student/applications",
  };
}

export async function getDashboard(studentId) {
  const [profile, apps, savedCount, roadmapsCount, unreadNotifications] = await Promise.all([
    studentProfileRepo.findByUserId(studentId),
    applicationRepo.listByStudent(studentId),
    savedOpportunityRepo.countByStudent(studentId),
    learningRoadmapRepo.countByUser(studentId),
    notificationRepo.countUnreadByUser(studentId),
  ]);

  if (!profile) {
    throw AppError.notFound("Student profile not found", "PROFILE_NOT_FOUND");
  }

  const profileCompletion = computeProfileCompletion(profile);
  const missingProfileFields = computeMissingFields(profile);

  const activeStatuses = new Set(["Submitted", "Under review", "Shortlisted"]);
  const activeApplications = apps.filter((a) => activeStatuses.has(a.status)).length;
  const shortlisted = apps.filter((a) => a.status === "Shortlisted").length;
  const accepted = apps.filter((a) => a.status === "Accepted").length;
  const verifiedSkills = Array.isArray(profile.verifiedSkills)
    ? profile.verifiedSkills.filter((s) => s.verificationStatus === "platform_assessed").length
    : 0;

  const counts = {
    applicationsTotal: apps.length,
    activeApplications,
    shortlisted,
    accepted,
    savedOpportunities: savedCount,
    roadmaps: roadmapsCount,
    verifiedSkills,
    unreadNotifications,
  };

  const recentRaw = apps.slice(0, 5);
  const oppMap = await opportunityRepo.findByIds(recentRaw.map((a) => a.opportunityId));

  const recentApplications = recentRaw.map((app) => {
    const opp = oppMap.get(app.opportunityId);
    return {
      id: app.id,
      opportunityId: app.opportunityId,
      opportunityTitle: opp?.title || "Unavailable Opportunity",
      companyName: opp?.companyName || "Unknown Company",
      type: opp?.type || null,
      workMode: opp?.workMode || null,
      deadline: opp?.deadline || null,
      status: app.status,
      matchScoreSnapshot: app.matchScoreSnapshot ?? null,
      createdAt: app.createdAt,
      updatedAt: app.updatedAt,
    };
  });

  const nextAction = computeNextAction({ profile, missingProfileFields, counts });

  return {
    profileCompletion,
    missingProfileFields,
    counts,
    recentApplications,
    nextAction,
  };
}

export default { getDashboard };
