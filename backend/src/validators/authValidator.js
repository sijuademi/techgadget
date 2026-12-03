import { z } from "zod";

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, "Full name must be at least 2 characters").max(100),
  email: z.string().trim().email("A valid email address is required").toLowerCase(),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128, "Password is too long"),
  phoneNumber: z.string().trim().min(7).max(30).optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email("A valid email address is required").toLowerCase(),
  password: z.string().min(1, "Password is required").max(128),
});

export const googleAuthSchema = z.object({
  credential: z.string().min(10, "Google credential is required"),
});
