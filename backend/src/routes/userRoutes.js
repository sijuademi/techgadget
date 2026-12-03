import { Router } from "express";
import { createUserController } from "../controllers/userController.js";
import { requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import {
  createAddressSchema,
  updateProfileSchema,
} from "../validators/userValidator.js";

export function createUserRoutes(controller = createUserController()) {
  const router = Router();

  router.use(requireAuth);
  router.get("/me", controller.getMe);
  router.patch("/me", validate(updateProfileSchema, "body"), controller.updateMe);
  router.get("/me/addresses", controller.listAddresses);
  router.post(
    "/me/addresses",
    validate(createAddressSchema, "body"),
    controller.createAddress,
  );

  return router;
}

export default createUserRoutes();
