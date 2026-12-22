import { opportunities } from "../config/firebase.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { newId } from "../utils/uuid.js";

export const createProject = asyncHandler(async (req, res) => {
  const { title, description, requiredSkills = [] } = req.body || {};
  if (!title || !description) {
    return res.status(400).json({
      error: { code: "VALIDATION_ERROR", message: "Title and description are required" },
    });
  }

  const now = new Date().toISOString();
  const id = newId();
  const record = {
    id,
    companyId: req.user.id,
    companyName: req.user.name,
    title: String(title).trim(),
    description: String(description).trim(),
    type: "project",
    workMode: "remote",
    location: "",
    stipend: "",
    durationWeeks: 8,
    requiredSkills: Array.isArray(requiredSkills) ? requiredSkills : [],
    deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
    status: "published",
    moderationStatus: "approved",
    applicantCount: 0,
    createdAt: now,
    updatedAt: now,
    publishedAt: now,
  };

  await opportunities.doc(id).set(record);
  return res.status(201).json({ opportunity: record });
});

export const getProjects = asyncHandler(async (_req, res) => {
  const snap = await opportunities
    .where("status", "==", "published")
    .where("moderationStatus", "==", "approved")
    .get();
  const list = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
  return res.status(200).json(list);
});

export default { createProject, getProjects };
