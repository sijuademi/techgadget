import { Router } from "express";
import { createProductController } from "../controllers/productController.js";
import { validate } from "../middleware/validate.js";
import {
  listProductsQuerySchema,
  productIdParamSchema,
} from "../validators/productValidator.js";

export function createProductRoutes(controller = createProductController()) {
  const router = Router();

  router.get(
    "/products",
    validate(listProductsQuerySchema, "query"),
    controller.listProducts,
  );

  router.get(
    "/products/:id",
    validate(productIdParamSchema, "params"),
    controller.getProductById,
  );

  router.get("/categories", controller.listCategories);

  return router;
}

export default createProductRoutes();
