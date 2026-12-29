import { z } from "zod";

// Allowed transaction types
const transactionTypeSchema = z.enum(["INCOME", "EXPENSE"]);

// Currency validation
const currencySchema = z
  .string()
  .trim()
  .length(3, "Currency must contain exactly 3 characters.")
  .regex(/^[a-zA-Z]{3}$/, "Please provide a valid currency code.")
  .transform((value) => value.toUpperCase());

// Amount validation
const amountSchema = z
  .number()
  .positive("Amount must be greater than zero.")
  .max(9999999999.99, "Amount is too large.")
  .refine(
    (value) => Number.isFinite(value) && Number(value.toFixed(2)) === value,
    "Amount can have a maximum of 2 decimal places."
  );

// Create transaction validation
export const createTransactionSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(2, "Transaction title must contain at least 2 characters.")
      .max(100, "Transaction title cannot exceed 100 characters."),

    description: z
      .string()
      .trim()
      .max(500, "Description cannot exceed 500 characters.")
      .optional()
      .nullable(),

    amount: amountSchema,

    type: transactionTypeSchema,

    date: z
      .string()
      .datetime({ message: "Please provide a valid transaction date." }),

    currency: currencySchema.optional(),

    categoryId: z
      .string()
      .uuid("Please provide a valid category ID."),
  })
  .strict();

// Update transaction validation
export const updateTransactionSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(2, "Transaction title must contain at least 2 characters.")
      .max(100, "Transaction title cannot exceed 100 characters.")
      .optional(),

    description: z
      .string()
      .trim()
      .max(500, "Description cannot exceed 500 characters.")
      .optional()
      .nullable(),

    amount: amountSchema.optional(),

    type: transactionTypeSchema.optional(),

    date: z
      .string()
      .datetime({ message: "Please provide a valid transaction date." })
      .optional(),

    currency: currencySchema.optional(),

    categoryId: z
      .string()
      .uuid("Please provide a valid category ID.")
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
export type CreateTransactionInput = z.infer<
  typeof createTransactionSchema
>;

export type UpdateTransactionInput = z.infer<
  typeof updateTransactionSchema
>;