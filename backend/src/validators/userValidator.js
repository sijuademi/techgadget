import { z } from "zod";

export const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(100).optional(),
  phoneNumber: z.string().trim().min(7).max(30).nullable().optional(),
});

export const createAddressSchema = z.object({
  recipientName: z.string().trim().min(2).max(100),
  phoneNumber: z.string().trim().min(7).max(30),
  streetAddress: z.string().trim().min(3).max(200),
  city: z.string().trim().min(2).max(100),
  state: z.string().trim().min(2).max(100),
  postalCode: z.string().trim().max(30).optional(),
  country: z.string().trim().min(2).max(100),
});
