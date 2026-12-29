import type { Request, Response } from "express";

import {
  exchangeRateSchema,
  currencyConversionSchema,
} from "./currency.validation.js";

import {
  getExchangeRate,
  convertCurrency,
} from "./currency.service.js";

// Get Exchange Rate
export const getExchangeRateController = async (
  req: Request,
  res: Response
) => {
  try {
    const validation = exchangeRateSchema.safeParse(req.query);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid currency codes.",
        errors: validation.error.issues,
      });
    }

    const { from, to } = validation.data;

    const exchangeRate = await getExchangeRate(from, to);

    return res.status(200).json({
      success: true,
      message: "Exchange rate retrieved successfully.",
      exchangeRate,
    });
  } catch (error) {
    console.error("Get exchange rate error:", error);

    return res.status(502).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to retrieve exchange rate.",
    });
  }
};

// Convert Currency
export const convertCurrencyController = async (
  req: Request,
  res: Response
) => {
  try {
    const validation = currencyConversionSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid conversion details.",
        errors: validation.error.issues,
      });
    }

    const { amount, from, to } = validation.data;

    const conversion = await convertCurrency(amount, from, to);

    return res.status(200).json({
      success: true,
      message: "Currency converted successfully.",
      conversion,
    });
  } catch (error) {
    console.error("Currency conversion error:", error);

    return res.status(502).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Currency conversion failed.",
    });
  }
};