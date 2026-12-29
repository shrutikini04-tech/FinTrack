import { z } from "zod";

// Registration validation
export const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Name must contain at least 2 characters.")
      .max(50, "Name cannot exceed 50 characters."),

    email: z
      .string()
      .trim()
      .email("Please enter a valid email address.")
      .transform((email) => email.toLowerCase()),

    password: z
      .string()
      .min(8, "Password must contain at least 8 characters.")
      .max(72, "Password cannot exceed 72 characters."),
  })
  .strict();

// Login validation
export const loginSchema = z
  .object({
    email: z
      .string()
      .trim()
      .email("Please enter a valid email address.")
      .transform((email) => email.toLowerCase()),

    password: z.string().min(1, "Password is required."),
  })
  .strict();

// Profile update validation
export const updateProfileSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Name must contain at least 2 characters.")
      .max(50, "Name cannot exceed 50 characters.")
      .optional(),

    email: z
      .string()
      .trim()
      .email("Please enter a valid email address.")
      .transform((email) => email.toLowerCase())
      .optional(),

    currency: z
      .enum(["INR", "USD", "EUR", "GBP"], {
        message: "Please select a supported currency.",
      })
      .optional(),
  })
  .strict()
  .refine(
    (data) => Object.values(data).some((value) => value !== undefined),
    {
      message: "Please provide at least one field to update.",
    }
  );

// TypeScript types
export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;