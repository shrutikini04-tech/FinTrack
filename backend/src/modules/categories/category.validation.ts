import { z } from "zod";

// Allowed category types
const categoryTypeSchema = z.enum(["INCOME", "EXPENSE"]);

// Create category validation
export const createCategorySchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Category name must contain at least 2 characters.")
      .max(30, "Category name cannot exceed 30 characters."),

    type: categoryTypeSchema,

    color: z
      .string()
      .trim()
      .regex(/^#[0-9A-Fa-f]{6}$/, "Please enter a valid hex color.")
      .optional()
      .nullable(),

    icon: z
      .string()
      .trim()
      .max(50, "Icon name cannot exceed 50 characters.")
      .optional()
      .nullable(),
  })
  .strict();

// Update category validation
export const updateCategorySchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Category name must contain at least 2 characters.")
      .max(30, "Category name cannot exceed 30 characters.")
      .optional(),

    type: categoryTypeSchema.optional(),

    color: z
      .string()
      .trim()
      .regex(/^#[0-9A-Fa-f]{6}$/, "Please enter a valid hex color.")
      .optional()
      .nullable(),

    icon: z
      .string()
      .trim()
      .max(50, "Icon name cannot exceed 50 characters.")
      .optional()
      .nullable(),
  })
  .strict()
  .refine(
    (data) => Object.values(data).some((value) => value !== undefined),
    {
      message: "Please provide at least one field to update.",
    }
  );

// TypeScript types
export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;