import { z } from "zod";

// Savings amount validation
const savingsAmountSchema = z
  .number()
  .positive("Amount must be greater than zero.")
  .max(9999999999.99, "Amount is too large.")
  .refine(
    (value) => Number(value.toFixed(2)) === value,
    "Amount can have a maximum of 2 decimal places."
  );

// Create Savings Goal Validation
export const createSavingsGoalSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(2, "Savings goal title must contain at least 2 characters.")
      .max(100, "Title cannot exceed 100 characters."),

    description: z
      .string()
      .trim()
      .max(500, "Description cannot exceed 500 characters.")
      .optional()
      .nullable(),

    targetAmount: savingsAmountSchema,

    deadline: z
      .string()
      .datetime({ message: "Please provide a valid deadline." })
      .optional()
      .nullable(),
  })
  .strict();

// Update Savings Goal Validation
export const updateSavingsGoalSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(2, "Savings goal title must contain at least 2 characters.")
      .max(100, "Title cannot exceed 100 characters.")
      .optional(),

    description: z
      .string()
      .trim()
      .max(500, "Description cannot exceed 500 characters.")
      .optional()
      .nullable(),

    targetAmount: savingsAmountSchema.optional(),

    deadline: z
      .string()
      .datetime({ message: "Please provide a valid deadline." })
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

// Add Savings Validation
export const addSavingsSchema = z
  .object({
    amount: savingsAmountSchema,
  })
  .strict();

// TypeScript types
export type CreateSavingsGoalInput = z.infer<
  typeof createSavingsGoalSchema
>;

export type UpdateSavingsGoalInput = z.infer<
  typeof updateSavingsGoalSchema
>;

export type AddSavingsInput = z.infer<typeof addSavingsSchema>;