import { z } from "zod";

// Budget amount validation
const budgetAmountSchema = z
  .number()
  .positive("Budget amount must be greater than zero.")
  .max(9999999999.99, "Budget amount is too large.")
  .refine(
    (value) => Number(value.toFixed(2)) === value,
    "Budget amount can have a maximum of 2 decimal places."
  );

// Create Budget Validation
export const createBudgetSchema = z
  .object({
    amount: budgetAmountSchema,

    month: z
      .number()
      .int("Month must be a whole number.")
      .min(1, "Month must be between 1 and 12.")
      .max(12, "Month must be between 1 and 12."),

    year: z
      .number()
      .int("Year must be a whole number.")
      .min(2000, "Invalid year.")
      .max(2100, "Invalid year."),

    categoryId: z.string().uuid("Please provide a valid category ID."),
  })
  .strict();

// Update Budget Validation
export const updateBudgetSchema = z
  .object({
    amount: budgetAmountSchema.optional(),
  })
  .strict()
  .refine((data) => data.amount !== undefined, {
    message: "Please provide an amount to update.",
  });

// TypeScript types
export type CreateBudgetInput = z.infer<typeof createBudgetSchema>;
export type UpdateBudgetInput = z.infer<typeof updateBudgetSchema>;