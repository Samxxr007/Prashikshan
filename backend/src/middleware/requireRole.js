import { AppError } from "../utils/AppError.js";

export function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(AppError.unauthorized("Authentication required", "UNAUTHORIZED"));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(
        AppError.forbidden("You do not have permission to access this resource", "FORBIDDEN")
      );
    }

    return next();
  };
}

export default requireRole;
