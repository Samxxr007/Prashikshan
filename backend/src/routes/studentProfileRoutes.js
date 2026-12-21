import express from "express";
import {
  getProfile,
  updateProfile,
  getDashboard,
  uploadResume,
  deleteResume,
} from "../controllers/studentProfileController.js";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { requireRole } from "../middleware/requireRole.js";
import { validateRequest } from "../middleware/validateRequest.js";
import { uploadResumeMiddleware, validateResumeFile } from "../middleware/uploadResume.js";
import { updateStudentProfileSchema } from "../validation/studentSchemas.js";

const router = express.Router();

router.use(authMiddleware, requireRole("student"));

router.get("/profile", getProfile);
router.put("/profile", validateRequest({ body: updateStudentProfileSchema }), updateProfile);
router.get("/dashboard", getDashboard);
router.post("/resume", uploadResumeMiddleware, validateResumeFile, uploadResume);
router.delete("/resume", deleteResume);

export default router;
