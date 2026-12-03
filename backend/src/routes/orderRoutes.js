import { Router } from "express";
import { createOrderController } from "../controllers/orderController.js";
import { requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import {
  createOrderSchema,
  orderIdParamSchema,
} from "../validators/orderValidator.js";

export function createOrderRoutes(controller = createOrderController()) {
  const router = Router();

  router.use(requireAuth);
  router.post("/", validate(createOrderSchema, "body"), controller.createOrder);
  router.get("/", controller.listOrders);
  router.get(
    "/:id",
    validate(orderIdParamSchema, "params"),
    controller.getOrderById,
  );

  return router;
}

export default createOrderRoutes();
