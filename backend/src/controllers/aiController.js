import { learningRoadmaps } from "../config/firebase.js";
import * as aiService from "../services/ai/aiService.js";
import * as assessmentService from "../services/assessmentService.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { AppError } from "../utils/AppError.js";
import { slugify } from "../utils/slugify.js";

export const getAiStatus = asyncHandler(async (_req, res) => {
  res.status(200).json({ configured: aiService.isAiConfigured() });
});

export const generateRoadmap = asyncHandler(async (req, res) => {
  const { skill } = req.body || {};
  if (!skill || typeof skill !== "string" || !skill.trim()) {
    throw AppError.badRequest("Skill is required", "VALIDATION_ERROR");
  }
  const roadmap = await aiService.generateStructuredRoadmap(skill);
  res.status(200).json(roadmap);
});

export const listSavedRoadmaps = asyncHandler(async (req, res) => {
  const snap = await learningRoadmaps.where("userId", "==", req.user.id).get();
  const items = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
  items.sort((a, b) => String(b.updatedAt || "").localeCompare(String(a.updatedAt || "")));
  res.status(200).json({ items });
});

export const saveRoadmapProgress = asyncHandler(async (req, res) => {
  const { skill, summary = "", steps, prerequisites = [], freeResources = [], estimatedHours } =
    req.body || {};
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
      id: docId,
      userId: req.user.id,
      skill: String(skill).trim(),
      skillSlug,
      summary: String(summary || "").slice(0, 500),
      steps,
      ...(Array.isArray(prerequisites) ? { prerequisites } : {}),
      ...(Array.isArray(freeResources) ? { freeResources } : {}),
      ...(typeof estimatedHours === "number" ? { estimatedHours } : {}),
      progressPercent,
      updatedAt: now,
    },
    { merge: true }
  );

  res.status(200).json({ id: docId, message: "Progress saved", progressPercent });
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

export const listAssessmentCatalog = asyncHandler(async (_req, res) => {
  res.status(200).json({ items: assessmentService.listCatalog() });
});

export const startAssessment = asyncHandler(async (req, res) => {
  const { skill } = req.body || {};
  const payload = await assessmentService.startAssessment({
    userId: req.user.id,
    skill,
  });
  res.status(201).json(payload);
});

export const submitAssessment = asyncHandler(async (req, res) => {
  const result = await assessmentService.submitAssessment({
    userId: req.user.id,
    attemptId: req.params.attemptId,
    answers: req.body?.answers,
  });
  res.status(200).json(result);
});

export const listAssessmentAttempts = asyncHandler(async (req, res) => {
  const items = await assessmentService.listAttempts(req.user.id);
  res.status(200).json({ items });
});

export default {
  getAiStatus,
  generateRoadmap,
  listSavedRoadmaps,
  saveRoadmapProgress,
  getSavedRoadmap,
  listAssessmentCatalog,
  startAssessment,
  submitAssessment,
  listAssessmentAttempts,
};
