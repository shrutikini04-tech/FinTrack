import { Router } from "express";

import { authenticate } from "../../middlewares/auth.middleware.js";

import {
  createBudgetController,
  getBudgetsController,
  getBudgetByIdController,
  updateBudgetController,
  deleteBudgetController,
} from "./budget.controller.js";

const router = Router();

// Protect all budget routes
router.use(authenticate);

// Create Budget
router.post("/", createBudgetController);

// Get All Budgets
router.get("/", getBudgetsController);

// Get Budget By ID
router.get("/:budgetId", getBudgetByIdController);

// Update Budget
router.patch("/:budgetId", updateBudgetController);

// Delete Budget
router.delete("/:budgetId", deleteBudgetController);

export default router;