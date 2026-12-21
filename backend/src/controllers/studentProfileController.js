import * as studentProfileService from "../services/studentProfileService.js";
import * as studentDashboardService from "../services/studentDashboardService.js";
import * as resumeService from "../services/resumeService.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const getProfile = asyncHandler(async (req, res) => {
  const profile = await studentProfileService.getOwnProfile(req.user.id);
  res.status(200).json({ profile });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const profile = await studentProfileService.updateOwnProfile(req.user.id, req.body);
  res.status(200).json({ profile });
});

export const getDashboard = asyncHandler(async (req, res) => {
  const dashboard = await studentDashboardService.getDashboard(req.user.id);
  res.status(200).json(dashboard);
});

export const uploadResume = asyncHandler(async (req, res) => {
  const profile = await resumeService.uploadResume({
    studentId: req.user.id,
    file: req.validatedResume,
  });
  res.status(200).json({ profile });
});

export const deleteResume = asyncHandler(async (req, res) => {
  const profile = await resumeService.deleteResume({ studentId: req.user.id });
  res.status(200).json({ profile });
});

export const streamResume = asyncHandler(async (req, res) => {
  const { stream, mimeType, sizeBytes, contentDisposition } =
    await resumeService.getAuthorizedResumeStream({
      targetStudentId: req.params.id,
      caller: req.user,
    });

  res.setHeader("Content-Type", mimeType);
  if (sizeBytes) {
    res.setHeader("Content-Length", String(sizeBytes));
  }
  res.setHeader("Content-Disposition", contentDisposition);
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Cache-Control", "private, no-store");

  stream.on("error", (err) => {
    if (!res.headersSent) {
      res.status(500).json({
        error: { code: "STREAM_ERROR", message: "Failed to stream resume" },
      });
    } else {
      res.destroy(err);
    }
  });

  stream.pipe(res);
});

export default {
  getProfile,
  updateProfile,
  getDashboard,
  uploadResume,
  deleteResume,
  streamResume,
};
