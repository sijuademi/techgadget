import { z } from "zod";

export const listProductsQuerySchema = z.object({
  category: z.string().trim().min(1).max(100).optional(),
  search: z.string().trim().min(1).max(100).optional(),
});

export const productIdParamSchema = z.object({
  id: z.coerce.number().int().positive("Product ID must be a positive integer"),
});
