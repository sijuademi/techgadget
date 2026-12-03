import { Router } from "express";
import { createAuthController } from "../controllers/authController.js";
import { requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import {
  googleAuthSchema,
  loginSchema,
  registerSchema,
} from "../validators/authValidator.js";

export function createAuthRoutes(controller = createAuthController()) {
  const router = Router();

  router.post("/register", validate(registerSchema, "body"), controller.register);
  router.post("/login", validate(loginSchema, "body"), controller.login);
  router.post("/google", validate(googleAuthSchema, "body"), controller.googleAuth);
  router.post("/logout", controller.logout);
  router.get("/me", requireAuth, controller.me);

  return router;
}

export default createAuthRoutes();
