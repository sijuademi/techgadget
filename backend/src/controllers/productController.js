import { productService } from "../services/productService.js";

export function createProductController(service = productService) {
  return {
    async listProducts(req, res, next) {
      try {
        const products = await service.listProducts(req.query);
        res.status(200).json({
          status: "success",
          data: products,
        });
      } catch (err) {
        next(err);
      }
    },

    async getProductById(req, res, next) {
      try {
        const product = await service.getProductById(req.params.id);
        res.status(200).json({
          status: "success",
          data: product,
        });
      } catch (err) {
        next(err);
      }
    },

    async listCategories(_req, res, next) {
      try {
        const categories = await service.listCategories();
        res.status(200).json({
          status: "success",
          data: categories,
        });
      } catch (err) {
        next(err);
      }
    },
  };
}

export const productController = createProductController();
