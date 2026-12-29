import type { Request, Response } from "express";

import type { AuthenticatedRequest } from "../../middlewares/auth.middleware.js";

import {
  createSavingsGoal,
  getSavingsGoals,
  getSavingsGoalById,
  updateSavingsGoal,
  addSavings,
  deleteSavingsGoal,
} from "./savings-goal.service.js";

import {
  createSavingsGoalSchema,
  updateSavingsGoalSchema,
  addSavingsSchema,
} from "./savings-goal.validation.js";

// Safely extract Savings Goal ID
const getGoalId = (req: Request): string | null => {
  const goalId = req.params.goalId;

  return typeof goalId === "string" ? goalId : null;
};

// Create Savings Goal
export const createSavingsGoalController = async (
  req: Request,
  res: Response
) => {
  try {
    const userId = (req as AuthenticatedRequest).userId;

    const validation = createSavingsGoalSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid savings goal details.",
        errors: validation.error.issues,
      });
    }

    const savingsGoal = await createSavingsGoal(
      userId,
      validation.data
    );

    return res.status(201).json({
      success: true,
      message: "Savings goal created successfully.",
      savingsGoal,
    });
  } catch (error) {
    console.error("Create savings goal error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create savings goal.",
    });
  }
};

// Get All Savings Goals
export const getSavingsGoalsController = async (
  req: Request,
  res: Response
) => {
  try {
    const userId = (req as AuthenticatedRequest).userId;

    const savingsGoals = await getSavingsGoals(userId);

    return res.status(200).json({
      success: true,
      message: "Savings goals retrieved successfully.",
      count: savingsGoals.length,
      savingsGoals,
    });
  } catch (error) {
    console.error("Get savings goals error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve savings goals.",
    });
  }
};

// Get Savings Goal By ID
export const getSavingsGoalByIdController = async (
  req: Request,
  res: Response
) => {
  try {
    const userId = (req as AuthenticatedRequest).userId;
    const goalId = getGoalId(req);

    if (!goalId) {
      return res.status(400).json({
        success: false,
        message: "Invalid savings goal ID.",
      });
    }

    const savingsGoal = await getSavingsGoalById(userId, goalId);

    if (!savingsGoal) {
      return res.status(404).json({
        success: false,
        message: "Savings goal not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Savings goal retrieved successfully.",
      savingsGoal,
    });
  } catch (error) {
    console.error("Get savings goal error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve savings goal.",
    });
  }
};

// Update Savings Goal
export const updateSavingsGoalController = async (
  req: Request,
  res: Response
) => {
  try {
    const userId = (req as AuthenticatedRequest).userId;
    const goalId = getGoalId(req);

    if (!goalId) {
      return res.status(400).json({
        success: false,
        message: "Invalid savings goal ID.",
      });
    }

    const validation = updateSavingsGoalSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid savings goal details.",
        errors: validation.error.issues,
      });
    }

    if (Object.keys(validation.data).length === 0) {
      return res.status(400).json({
        success: false,
        message: "Please provide at least one field to update.",
      });
    }

    const savingsGoal = await updateSavingsGoal(
      userId,
      goalId,
      validation.data
    );

    if (!savingsGoal) {
      return res.status(404).json({
        success: false,
        message: "Savings goal not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Savings goal updated successfully.",
      savingsGoal,
    });
  } catch (error) {
    console.error("Update savings goal error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update savings goal.",
    });
  }
};

// Add Money to Savings Goal
export const addSavingsController = async (
  req: Request,
  res: Response
) => {
  try {
    const userId = (req as AuthenticatedRequest).userId;
    const goalId = getGoalId(req);

    if (!goalId) {
      return res.status(400).json({
        success: false,
        message: "Invalid savings goal ID.",
      });
    }

    const validation = addSavingsSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid savings amount.",
        errors: validation.error.issues,
      });
    }

    const savingsGoal = await addSavings(
      userId,
      goalId,
      validation.data
    );

    if (!savingsGoal) {
      return res.status(404).json({
        success: false,
        message: "Savings goal not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Money added to savings goal successfully.",
      savingsGoal,
    });
  } catch (error) {
    console.error("Add savings error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to add money to savings goal.",
    });
  }
};

// Delete Savings Goal
export const deleteSavingsGoalController = async (
  req: Request,
  res: Response
) => {
  try {
    const userId = (req as AuthenticatedRequest).userId;
    const goalId = getGoalId(req);

    if (!goalId) {
      return res.status(400).json({
        success: false,
        message: "Invalid savings goal ID.",
      });
    }

    const savingsGoal = await deleteSavingsGoal(userId, goalId);

    if (!savingsGoal) {
      return res.status(404).json({
        success: false,
        message: "Savings goal not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Savings goal deleted successfully.",
    });
  } catch (error) {
    console.error("Delete savings goal error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete savings goal.",
    });
  }
};