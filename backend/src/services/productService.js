import prisma from "../db/prisma.js";
import { AppError } from "../middleware/errorHandler.js";

function serializeProduct(product) {
  return {
    id: product.id,
    name: product.name,
    description: product.description,
    sku: product.sku,
    price: Number(product.price),
    currency: product.currency,
    stockQuantity: product.stockQuantity,
    category: product.category,
    image: product.image,
    images: product.images,
    isActive: product.isActive,
  };
}

export function createProductService(db = prisma) {
  return {
    async listProducts({ category, search } = {}) {
      const where = {
        isActive: true,
        ...(category
          ? { category: { equals: category, mode: "insensitive" } }
          : {}),
        ...(search
          ? {
              OR: [
                { name: { contains: search, mode: "insensitive" } },
                { description: { contains: search, mode: "insensitive" } },
              ],
            }
          : {}),
      };

      const products = await db.product.findMany({
        where,
        orderBy: { id: "asc" },
      });

      return products.map(serializeProduct);
    },

    async getProductById(id) {
      const product = await db.product.findFirst({
        where: {
          id: Number(id),
          isActive: true,
        },
      });

      if (!product) {
        throw new AppError("Product not found", 404);
      }

      return serializeProduct(product);
    },

    async listCategories() {
      const rows = await db.product.findMany({
        where: { isActive: true },
        select: { category: true },
        distinct: ["category"],
        orderBy: { category: "asc" },
      });

      return rows.map((row) => row.category);
    },
  };
}

export const productService = createProductService();
