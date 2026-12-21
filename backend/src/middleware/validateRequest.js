import { AppError } from "../utils/AppError.js";

function formatIssues(error) {
  return error.issues.map((issue) => ({
    path: issue.path.join("."),
    message: issue.message,
  }));
}

export function validateRequest({ body, query, params } = {}) {
  return (req, _res, next) => {
    req.validated = req.validated || {};

    if (params) {
      const result = params.safeParse(req.params);
      if (!result.success) {
        return next(
          AppError.badRequest("Invalid route parameters", "VALIDATION_ERROR", formatIssues(result.error))
        );
      }
      req.params = result.data;
      req.validated.params = result.data;
    }

    if (query) {
      const result = query.safeParse(req.query);
      if (!result.success) {
        return next(
          AppError.badRequest("Invalid query parameters", "VALIDATION_ERROR", formatIssues(result.error))
        );
      }
      // Express 5 defines req.query as a getter-only property on request prototype
      Object.defineProperty(req, "query", {
        value: result.data,
        configurable: true,
        enumerable: true,
        writable: true,
      });
      req.validated.query = result.data;
    }

    if (body) {
      const result = body.safeParse(req.body ?? {});
      if (!result.success) {
        return next(
          AppError.badRequest("Validation failed", "VALIDATION_ERROR", formatIssues(result.error))
        );
      }
      req.body = result.data;
      req.validated.body = result.data;
    }

    return next();
  };
}

export default validateRequest;
