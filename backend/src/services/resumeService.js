import crypto from "node:crypto";
import * as studentProfileRepo from "../repositories/studentProfileRepo.js";
import * as applicationRepo from "../repositories/applicationRepo.js";
import { computeProfileCompletion } from "./studentProfileService.js";
import { getResumeStorageAdapter } from "./storage/resumeStorageAdapter.js";
import { AppError } from "../utils/AppError.js";
import { newId } from "../utils/uuid.js";

export function sanitizeResumeFilename(fileName, fallbackExt = "pdf") {
  const noControl = Array.from(String(fileName || `resume.${fallbackExt}`))
    .filter((ch) => {
      const code = ch.charCodeAt(0);
      return code >= 32 && code !== 127;
    })
    .join("");

  const base = noControl
    .replace(/[/\\";]/g, "_")
    .trim()
    .slice(0, 120);

  const safeName = base || `resume.${fallbackExt}`;
  const asciiFallback = Array.from(safeName)
    .map((ch) => {
      const code = ch.charCodeAt(0);
      return code >= 32 && code <= 126 && ch !== '"' ? ch : "_";
    })
    .join("");

  return {
    safeName,
    asciiFallback: asciiFallback || `resume.${fallbackExt}`,
  };
}

export function buildContentDisposition(fileName, fallbackExt = "pdf") {
  const { safeName, asciiFallback } = sanitizeResumeFilename(fileName, fallbackExt);
  const encoded = encodeURIComponent(safeName).replace(/['()*]/g, (c) =>
    `%${c.charCodeAt(0).toString(16).toUpperCase()}`
  );
  return `attachment; filename="${asciiFallback}"; filename*=UTF-8''${encoded}`;
}

export async function uploadResume({ studentId, file }) {
  const profile = await studentProfileRepo.findByUserId(studentId);
  if (!profile) {
    throw AppError.notFound("Student profile not found", "PROFILE_NOT_FOUND");
  }

  const adapter = getResumeStorageAdapter();
  const storageKey = `${studentId}/${newId()}.${file.extension}`;
  const sha256 = crypto.createHash("sha256").update(file.buffer).digest("hex");

  await adapter.put({
    key: storageKey,
    buffer: file.buffer,
    mimeType: file.mimeType,
  });

  const previousKey = profile.resume?.storageKey;

  const { safeName } = sanitizeResumeFilename(file.originalName, file.extension);
  const resumeMeta = {
    storageKey,
    fileName: safeName,
    mimeType: file.mimeType,
    sizeBytes: file.sizeBytes,
    sha256,
    uploadedAt: new Date().toISOString(),
  };

  const nextCompletion = computeProfileCompletion({
    ...profile,
    resume: resumeMeta,
  });

  const updated = await studentProfileRepo.updateResume(studentId, resumeMeta, nextCompletion);

  if (previousKey && previousKey !== storageKey) {
    await adapter.delete(previousKey).catch(() => {});
  }

  return updated;
}

export async function deleteResume({ studentId }) {
  const profile = await studentProfileRepo.findByUserId(studentId);
  if (!profile) {
    throw AppError.notFound("Student profile not found", "PROFILE_NOT_FOUND");
  }

  const adapter = getResumeStorageAdapter();
  if (profile.resume?.storageKey) {
    await adapter.delete(profile.resume.storageKey);
  }

  const nextCompletion = computeProfileCompletion({
    ...profile,
    resume: null,
  });

  return studentProfileRepo.updateResume(studentId, null, nextCompletion);
}

export async function getAuthorizedResumeStream({ targetStudentId, caller }) {
  const profile = await studentProfileRepo.findByUserId(targetStudentId);
  if (!profile || !profile.resume || !profile.resume.storageKey) {
    throw AppError.notFound("Resume not found", "RESUME_NOT_FOUND");
  }

  let authorized = false;

  if (caller.role === "admin") {
    authorized = true;
  } else if (caller.role === "student" && caller.id === targetStudentId) {
    authorized = true;
  } else if (caller.role === "industry") {
    const hasApplicant = await applicationRepo.hasNonWithdrawnApplicationFromStudentToCompany(
      targetStudentId,
      caller.id
    );
    const isPublicOptIn =
      profile.privacy?.profileVisibility === "employers" &&
      profile.privacy?.showResumeToApplicantsOnly === false;

    authorized = hasApplicant || isPublicOptIn;
  }

  if (!authorized) {
    throw AppError.forbidden("You are not authorized to access this resume", "FORBIDDEN");
  }

  const adapter = getResumeStorageAdapter();
  const stream = await adapter.getStream(profile.resume.storageKey);
  const ext = profile.resume.mimeType === "application/pdf" ? "pdf" : "docx";

  return {
    stream,
    mimeType: profile.resume.mimeType,
    sizeBytes: profile.resume.sizeBytes,
    contentDisposition: buildContentDisposition(profile.resume.fileName, ext),
  };
}

export default {
  sanitizeResumeFilename,
  buildContentDisposition,
  uploadResume,
  deleteResume,
  getAuthorizedResumeStream,
};
