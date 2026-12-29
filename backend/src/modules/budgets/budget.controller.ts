import type { Request, Response } from "express";

import type { AuthenticatedRequest } from "../../middlewares/auth.middleware.js";

import {
  createBudget,
  getBudgets,
  getBudgetById,
  updateBudget,
  deleteBudget,
} from "./budget.service.js";

import {
  createBudgetSchema,
  updateBudgetSchema,
} from "./budget.validation.js";

// Safely extract Budget ID
const getBudgetId = (req: Request): string | null => {
  const budgetId = req.params.budgetId;

  return typeof budgetId === "string" ? budgetId : null;
};

// Create Budget
export const createBudgetController = async (
  req: Request,
  res: Response
) => {
  try {
    const userId = (req as AuthenticatedRequest).userId;

    const validation = createBudgetSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid budget details.",
        errors: validation.error.issues,
      });
    }

    const budget = await createBudget(userId, validation.data);

    return res.status(201).json({
      success: true,
      message: "Budget created successfully.",
      budget,
    });
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2002"
    ) {
      return res.status(409).json({
        success: false,
        message: "A budget already exists for this category and month.",
      });
    }

    if (
      error instanceof Error &&
      error.message.startsWith("Invalid category.")
    ) {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    console.error("Create budget error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create budget.",
    });
  }
};

// Get All Budgets
export const getBudgetsController = async (
  req: Request,
  res: Response
) => {
  try {
    const userId = (req as AuthenticatedRequest).userId;

    const budgets = await getBudgets(userId);

    return res.status(200).json({
      success: true,
      message: "Budgets retrieved successfully.",
      count: budgets.length,
      budgets,
    });
  } catch (error) {
    console.error("Get budgets error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve budgets.",
    });
  }
};

// Get Budget By ID
export const getBudgetByIdController = async (
  req: Request,
  res: Response
) => {
  try {
    const userId = (req as AuthenticatedRequest).userId;
    const budgetId = getBudgetId(req);

    if (!budgetId) {
      return res.status(400).json({
        success: false,
        message: "Invalid budget ID.",
      });
    }

    const budget = await getBudgetById(userId, budgetId);

    if (!budget) {
      return res.status(404).json({
        success: false,
        message: "Budget not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Budget retrieved successfully.",
      budget,
    });
  } catch (error) {
    console.error("Get budget error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve budget.",
    });
  }
};

// Update Budget
export const updateBudgetController = async (
  req: Request,
  res: Response
) => {
  try {
    const userId = (req as AuthenticatedRequest).userId;
    const budgetId = getBudgetId(req);

    if (!budgetId) {
      return res.status(400).json({
        success: false,
        message: "Invalid budget ID.",
      });
    }

    const validation = updateBudgetSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid budget details.",
        errors: validation.error.issues,
      });
    }

    if (Object.keys(validation.data).length === 0) {
      return res.status(400).json({
        success: false,
        message: "Please provide at least one field to update.",
      });
    }

    const budget = await updateBudget(
      userId,
      budgetId,
      validation.data
    );

    if (!budget) {
      return res.status(404).json({
        success: false,
        message: "Budget not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Budget updated successfully.",
      budget,
    });
  } catch (error) {
    console.error("Update budget error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update budget.",
    });
  }
};

// Delete Budget
export const deleteBudgetController = async (
  req: Request,
  res: Response
) => {
  try {
    const userId = (req as AuthenticatedRequest).userId;
    const budgetId = getBudgetId(req);

    if (!budgetId) {
      return res.status(400).json({
        success: false,
        message: "Invalid budget ID.",
      });
    }

    const budget = await deleteBudget(userId, budgetId);

    if (!budget) {
      return res.status(404).json({
        success: false,
        message: "Budget not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Budget deleted successfully.",
    });
  } catch (error) {
    console.error("Delete budget error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete budget.",
    });
  }
};