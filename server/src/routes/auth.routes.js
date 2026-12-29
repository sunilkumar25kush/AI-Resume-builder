import { Router } from "express";

import * as authController from "../controllers/auth.controller.js";
import { optionalProtect, protect } from "../middlewares/auth.js";
import { authLimiter, forgotPasswordLimiter } from "../middlewares/rateLimiter.js";
import { validate } from "../middlewares/validate.js";
import * as authValidations from "../validations/auth.js";

const router = Router();

router.post(
  "/register",
  authLimiter,
  validate({ body: authValidations.registerSchema }),
  authController.register,
);
router.post("/login", authLimiter, validate({ body: authValidations.loginSchema }), authController.login);
router.post("/logout", authController.logout);
router.post(
  "/google",
  authLimiter,
  validate({ body: authValidations.googleAuthSchema }),
  authController.googleAuth,
);
router.post(
  "/forgot-password",
  forgotPasswordLimiter,
  authLimiter,
  validate({ body: authValidations.forgotPasswordSchema }),
  authController.forgotPassword,
);
router.get(
  "/reset-password/validate",
  authLimiter,
  validate({ query: authValidations.validateResetTokenQuerySchema }),
  authController.validateResetToken,
);
router.post(
  "/reset-password",
  authLimiter,
  validate({ body: authValidations.resetPasswordSchema }),
  authController.resetPassword,
);
router.get("/me", optionalProtect, authController.getMe);

export default router;
