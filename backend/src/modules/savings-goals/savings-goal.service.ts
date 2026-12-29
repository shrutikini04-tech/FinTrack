import { prisma } from "../../config/prisma.js";
import { createNotification } from "../notifications/notification.service.js";

import type {
  CreateSavingsGoalInput,
  UpdateSavingsGoalInput,
  AddSavingsInput,
} from "./savings-goal.validation.js";

// Safely generate savings goal completion notification
const createCompletionNotificationSafely = async (
  userId: string,
  goalId: string,
  title: string
) => {
  try {
    await createNotification(
      userId,
      "Savings Goal Completed!",
      `Congratulations! You have completed your savings goal "${title}".`,
      "SAVINGS_GOAL_COMPLETED",
      `savings-goal-completed:${goalId}`
    );
  } catch (error) {
    console.error(
      "Savings goal notification failed:",
      error
    );
  }
};

// Create Savings Goal
export const createSavingsGoal = async (
  userId: string,
  data: CreateSavingsGoalInput
) => {
  return prisma.savingsGoal.create({
    data: {
      title: data.title,
      description: data.description,
      targetAmount: data.targetAmount,
      deadline: data.deadline ? new Date(data.deadline) : null,
      userId,
    },
  });
};

// Get All Savings Goals
export const getSavingsGoals = async (userId: string) => {
  return prisma.savingsGoal.findMany({
    where: { userId },
    orderBy: {
      createdAt: "desc",
    },
  });
};

// Get Savings Goal By ID
export const getSavingsGoalById = async (
  userId: string,
  goalId: string
) => {
  return prisma.savingsGoal.findFirst({
    where: {
      id: goalId,
      userId,
    },
  });
};

// Update Savings Goal
export const updateSavingsGoal = async (
  userId: string,
  goalId: string,
  data: UpdateSavingsGoalInput
) => {
  const existingGoal = await prisma.savingsGoal.findFirst({
    where: {
      id: goalId,
      userId,
    },
  });

  if (!existingGoal) {
    return null;
  }

  const updatedTargetAmount =
    data.targetAmount ?? Number(existingGoal.targetAmount);

  const willBeCompleted =
    Number(existingGoal.savedAmount) >= updatedTargetAmount;

  // Update only if the goal belongs to the authenticated user
  const updateResult = await prisma.savingsGoal.updateMany({
    where: {
      id: goalId,
      userId,
    },
    data: {
      title: data.title,
      description: data.description,
      targetAmount: data.targetAmount,
      deadline:
        data.deadline !== undefined
          ? data.deadline
            ? new Date(data.deadline)
            : null
          : undefined,
      completed: willBeCompleted,
    },
  });

  if (updateResult.count === 0) {
    return null;
  }

  const updatedGoal = await prisma.savingsGoal.findFirst({
    where: {
      id: goalId,
      userId,
    },
  });

  if (!updatedGoal) {
    return null;
  }

  // Generate notification when the goal becomes completed
  if (willBeCompleted && !existingGoal.completed) {
    await createCompletionNotificationSafely(
      userId,
      goalId,
      updatedGoal.title
    );
  }

  return updatedGoal;
};

// Add Money to Savings Goal
export const addSavings = async (
  userId: string,
  goalId: string,
  data: AddSavingsInput
) => {
  const existingGoal = await prisma.savingsGoal.findFirst({
    where: {
      id: goalId,
      userId,
    },
  });

  if (!existingGoal) {
    return null;
  }

  const newSavedAmount =
    Number(existingGoal.savedAmount) + data.amount;

  const isCompleted =
    newSavedAmount >= Number(existingGoal.targetAmount);

  // Update only if the goal belongs to the authenticated user
  const updateResult = await prisma.savingsGoal.updateMany({
    where: {
      id: goalId,
      userId,
    },
    data: {
      savedAmount: newSavedAmount,
      completed: isCompleted,
    },
  });

  if (updateResult.count === 0) {
    return null;
  }

  const updatedGoal = await prisma.savingsGoal.findFirst({
    where: {
      id: goalId,
      userId,
    },
  });

  if (!updatedGoal) {
    return null;
  }

  // Generate notification when the goal becomes completed
  if (isCompleted && !existingGoal.completed) {
    await createCompletionNotificationSafely(
      userId,
      goalId,
      updatedGoal.title
    );
  }

  return updatedGoal;
};

// Delete Savings Goal
export const deleteSavingsGoal = async (
  userId: string,
  goalId: string
) => {
  const existingGoal = await prisma.savingsGoal.findFirst({
    where: {
      id: goalId,
      userId,
    },
  });

  if (!existingGoal) {
    return null;
  }

  // Delete only if the goal belongs to the authenticated user
  const deleteResult = await prisma.savingsGoal.deleteMany({
    where: {
      id: goalId,
      userId,
    },
  });

  if (deleteResult.count === 0) {
    return null;
  }

  return existingGoal;
};