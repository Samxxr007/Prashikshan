import multer from "multer";
import { AppError } from "../utils/AppError.js";
import { logger } from "../utils/logger.js";

export function errorHandler(err, req, res, _next) {
  if (err instanceof multer.MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") {
      return res.status(413).json({
        error: {
          code: "FILE_TOO_LARGE",
          message: "Uploaded file exceeds the maximum allowed size of 5 MB",
        },
      });
    }
    return res.status(400).json({
      error: {
        code: "UPLOAD_ERROR",
        message: "File upload failed",
      },
    });
  }

  if (err instanceof SyntaxError && err.type === "entity.parse.failed") {
    return res.status(400).json({
      error: {
        code: "INVALID_JSON",
        message: "Malformed JSON request body",
      },
    });
  }

  if (err instanceof AppError || err?.isOperational) {
    const payload = {
      code: err.code || "REQUEST_ERROR",
      message: err.message,
    };
    if (err.details !== undefined) {
      payload.details = err.details;
    }
    return res.status(err.statusCode || 400).json({ error: payload });
  }

  logger.error("Unhandled server error", {
    method: req.method,
    path: req.originalUrl,
    err,
  });

  return res.status(500).json({
    error: {
      code: "INTERNAL_ERROR",
      message: "An unexpected error occurred",
    },
  });
}

export default errorHandler;
