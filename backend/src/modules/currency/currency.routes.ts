import { Router } from "express";

import { authenticate } from "../../middlewares/auth.middleware.js";

import {
  getExchangeRateController,
  convertCurrencyController,
} from "./currency.controller.js";

const router = Router();

// Protect currency routes
router.use(authenticate);

// Get exchange rate
// GET /api/currency/rate?from=USD&to=INR
router.get("/rate", getExchangeRateController);

// Convert currency
// POST /api/currency/convert
router.post("/convert", convertCurrencyController);

export default router;