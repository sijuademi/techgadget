import { z } from "zod";

export const createOrderSchema = z.object({
  customer: z.object({
    fullName: z.string().trim().min(2, "Full name is required").max(100),
    email: z.string().trim().email("Valid email is required").toLowerCase(),
    phoneNumber: z.string().trim().min(7, "Phone number is required").max(30),
  }),
  deliveryAddress: z.object({
    streetAddress: z.string().trim().min(3, "Street address is required").max(200),
    city: z.string().trim().min(2, "City or town is required").max(100),
    state: z.string().trim().min(2, "State is required").max(100),
    postalCode: z.string().trim().max(30).optional(),
    country: z.string().trim().min(2, "Country is required").max(100),
  }),
  items: z
    .array(
      z.object({
        productId: z.coerce.number().int().positive(),
        quantity: z.coerce.number().int().positive().max(100),
      }),
    )
    .min(1, "At least one item is required"),
  idempotencyKey: z.string().trim().min(8).max(128).optional(),
});

export const orderIdParamSchema = z.object({
  id: z.coerce.number().int().positive("Order ID must be a positive integer"),
});
