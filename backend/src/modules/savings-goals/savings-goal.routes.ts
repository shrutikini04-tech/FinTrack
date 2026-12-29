import { Router } from "express";

import { authenticate } from "../../middlewares/auth.middleware.js";

import {
  createSavingsGoalController,
  getSavingsGoalsController,
  getSavingsGoalByIdController,
  updateSavingsGoalController,
  addSavingsController,
  deleteSavingsGoalController,
} from "./savings-goal.controller.js";

const router = Router();

// Protect all savings goal routes
router.use(authenticate);

// Create Savings Goal
router.post("/", createSavingsGoalController);

// Get All Savings Goals
router.get("/", getSavingsGoalsController);

// Get Savings Goal By ID
router.get("/:goalId", getSavingsGoalByIdController);

// Update Savings Goal
router.patch("/:goalId", updateSavingsGoalController);

// Add Money to Savings Goal
router.post("/:goalId/add", addSavingsController);

// Delete Savings Goal
router.delete("/:goalId", deleteSavingsGoalController);

export default router;