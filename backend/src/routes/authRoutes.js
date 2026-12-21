import express from "express";
import {
  register,
  login,
  refresh,
  logout,
  logoutAll,
  me,
  forgotPassword,
  resetPassword,
} from "../controllers/authController.js";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { validateRequest } from "../middleware/validateRequest.js";
import { authLimiter } from "../config/rateLimit.js";
import {
  registerSchema,
  loginSchema,
  refreshSchema,
  logoutSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} from "../validation/authSchemas.js";

const router = express.Router();

router.post("/register", authLimiter, validateRequest({ body: registerSchema }), register);
router.post("/login", authLimiter, validateRequest({ body: loginSchema }), login);
router.post("/refresh", authLimiter, validateRequest({ body: refreshSchema }), refresh);
router.post("/logout", authMiddleware, validateRequest({ body: logoutSchema }), logout);
router.post("/logout-all", authMiddleware, logoutAll);
router.get("/me", authMiddleware, me);
router.post(
  "/forgot-password",
  authLimiter,
  validateRequest({ body: forgotPasswordSchema }),
  forgotPassword
);
router.post(
  "/reset-password",
  authLimiter,
  validateRequest({ body: resetPasswordSchema }),
  resetPassword
);

export default router;
