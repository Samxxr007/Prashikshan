import multer from "multer";
import path from "node:path";
import { AppError } from "../utils/AppError.js";

export const MAX_RESUME_SIZE_BYTES = 5 * 1024 * 1024;

const PDF_MIME = "application/pdf";
const DOCX_MIME = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

const PDF_MAGIC = Buffer.from([0x25, 0x50, 0x44, 0x46, 0x2d]); // %PDF-
const ZIP_MAGIC = Buffer.from([0x50, 0x4b, 0x03, 0x04]); // PK\x03\x04

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_RESUME_SIZE_BYTES,
    files: 1,
  },
});

export const uploadResumeMiddleware = upload.single("resume");

export function detectResumeMagicType(buffer, originalName = "", declaredMime = "") {
  if (!Buffer.isBuffer(buffer) || buffer.length < 5) {
    return null;
  }

  const ext = path.extname(String(originalName)).toLowerCase();

  if (buffer.subarray(0, 5).equals(PDF_MAGIC)) {
    if (declaredMime && declaredMime !== PDF_MIME && declaredMime !== "application/octet-stream") {
      return null;
    }
    if (ext && ext !== ".pdf") {
      return null;
    }
    return { mimeType: PDF_MIME, extension: "pdf" };
  }

  if (buffer.subarray(0, 4).equals(ZIP_MAGIC)) {
    const isDocxMime = declaredMime === DOCX_MIME || declaredMime === "application/octet-stream" || !declaredMime;
    const isDocxExt = ext === ".docx";
    if (!isDocxExt && declaredMime !== DOCX_MIME) {
      return null;
    }
    if (!isDocxMime) {
      return null;
    }
    return { mimeType: DOCX_MIME, extension: "docx" };
  }

  return null;
}

export function validateResumeFile(req, _res, next) {
  if (!req.file) {
    return next(AppError.badRequest("Resume file is required (field name: resume)", "RESUME_REQUIRED"));
  }

  if (req.file.size > MAX_RESUME_SIZE_BYTES) {
    return next(new AppError("Resume file exceeds 5 MB limit", 413, "FILE_TOO_LARGE"));
  }

  const detected = detectResumeMagicType(
    req.file.buffer,
    req.file.originalname,
    req.file.mimetype
  );

  if (!detected) {
    return next(
      AppError.badRequest(
        "Invalid resume file type. Only valid PDF or DOCX files are accepted.",
        "INVALID_FILE_TYPE"
      )
    );
  }

  req.validatedResume = {
    buffer: req.file.buffer,
    originalName: req.file.originalname || `resume.${detected.extension}`,
    mimeType: detected.mimeType,
    extension: detected.extension,
    sizeBytes: req.file.size,
  };

  return next();
}

export default {
  uploadResumeMiddleware,
  validateResumeFile,
  detectResumeMagicType,
  MAX_RESUME_SIZE_BYTES,
};
