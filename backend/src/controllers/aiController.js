import { env } from "../config/env.js";
import { learningRoadmaps } from "../config/firebase.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { AppError } from "../utils/AppError.js";
import { slugify } from "../utils/slugify.js";

function ensureAiAvailable() {
  if (env.AI_PROVIDER === "null" || !env.GROQ_API_KEY) {
    throw AppError.serviceUnavailable(
      "AI generation service is currently unavailable",
      "AI_UNAVAILABLE"
    );
  }
}

export const generateRoadmap = asyncHandler(async (req, _res) => {
  const { skill } = req.body || {};
  if (!skill || typeof skill !== "string" || !skill.trim()) {
    throw AppError.badRequest("Skill is required", "VALIDATION_ERROR");
  }

  ensureAiAvailable();
  throw AppError.serviceUnavailable(
    "AI roadmap generation will be enabled in Phase 6",
    "AI_UNAVAILABLE"
  );
});

export const generateQuiz = asyncHandler(async (req, _res) => {
  const { skill } = req.body || {};
  if (!skill || typeof skill !== "string" || !skill.trim()) {
    throw AppError.badRequest("Skill is required", "VALIDATION_ERROR");
  }

  ensureAiAvailable();
  throw AppError.serviceUnavailable(
    "Server-graded assessment generation will be enabled in Phase 6",
    "AI_UNAVAILABLE"
  );
});

export const saveRoadmapProgress = asyncHandler(async (req, res) => {
  const { skill, steps } = req.body || {};
  if (!skill || !Array.isArray(steps)) {
    throw AppError.badRequest("Skill and steps array are required", "VALIDATION_ERROR");
  }

  const skillSlug = slugify(skill);
  const docId = `${req.user.id}__${skillSlug}`;
  const completedCount = steps.filter((s) => Boolean(s?.isCompleted)).length;
  const progressPercent = steps.length > 0 ? Math.round((completedCount / steps.length) * 100) : 0;
  const now = new Date().toISOString();

  await learningRoadmaps.doc(docId).set(
    {
      userId: req.user.id,
      skill: String(skill).trim(),
      skillSlug,
      steps,
      progressPercent,
      updatedAt: now,
    },
    { merge: true }
  );

  res.status(200).json({ message: "Progress saved", progressPercent });
});

export const getSavedRoadmap = asyncHandler(async (req, res) => {
  const skillSlug = slugify(req.params.skill);
  const docId = `${req.user.id}__${skillSlug}`;
  const doc = await learningRoadmaps.doc(docId).get();
  if (!doc.exists) {
    return res.status(200).json(null);
  }
  return res.status(200).json({ id: doc.id, ...doc.data() });
});

export default {
  generateRoadmap,
  generateQuiz,
  saveRoadmapProgress,
  getSavedRoadmap,
};
