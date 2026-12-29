import { z } from "zod";

// Validate currency codes
const currencyCodeSchema = z
  .string()
  .trim()
  .length(3, "Currency code must contain exactly 3 characters.")
  .regex(/^[A-Za-z]{3}$/, "Invalid currency code.")
  .transform((value) => value.toUpperCase());

// Validate conversion amounts
const conversionAmountSchema = z.coerce
  .number()
  .finite()
  .min(0, "Amount cannot be negative.")
  .max(9999999999.99, "Amount is too large.")
  .refine(
    (value) => Number(value.toFixed(2)) === value,
    "Amount can have a maximum of 2 decimal places."
  );

// Exchange rate validation
export const exchangeRateSchema = z
  .object({
    from: currencyCodeSchema,
    to: currencyCodeSchema,
  })
  .strict();

// Currency conversion validation
export const currencyConversionSchema = z
  .object({
    amount: conversionAmountSchema,
    from: currencyCodeSchema,
    to: currencyCodeSchema,
  })
  .strict();