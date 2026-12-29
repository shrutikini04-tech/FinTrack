import { checkBudgetNotifications } from "./budget-notification.service.js";
import { prisma } from "../../config/prisma.js";

import type {
  CreateBudgetInput,
  UpdateBudgetInput,
} from "./budget.validation.js";

// Safely check budget notifications
const checkBudgetNotificationsSafely = async (
  userId: string,
  categoryId: string,
  month: number,
  year: number
) => {
  try {
    await checkBudgetNotifications(
      userId,
      categoryId,
      month,
      year
    );
  } catch (error) {
    console.error("Budget notification check failed:", error);
  }
};

// Create Budget
export const createBudget = async (
  userId: string,
  data: CreateBudgetInput
) => {
  // Check whether the category belongs to the user and is an EXPENSE category
  const category = await prisma.category.findFirst({
    where: {
      id: data.categoryId,
      userId,
      type: "EXPENSE",
    },
  });

  if (!category) {
    throw new Error(
      "Invalid category. Please select an expense category belonging to you."
    );
  }

  const budget = await prisma.budget.create({
    data: {
      amount: data.amount,
      month: data.month,
      year: data.year,
      categoryId: data.categoryId,
      userId,
    },
    include: {
      category: true,
    },
  });

  // Check whether existing spending has crossed a budget threshold
  await checkBudgetNotificationsSafely(
    userId,
    data.categoryId,
    data.month,
    data.year
  );

  return budget;
};

// Get All Budgets
export const getBudgets = async (userId: string) => {
  return prisma.budget.findMany({
    where: {
      userId,
    },
    include: {
      category: true,
    },
    orderBy: [
      { year: "desc" },
      { month: "desc" },
    ],
  });
};

// Get Budget By ID
export const getBudgetById = async (
  userId: string,
  budgetId: string
) => {
  return prisma.budget.findFirst({
    where: {
      id: budgetId,
      userId,
    },
    include: {
      category: true,
    },
  });
};

// Update Budget
export const updateBudget = async (
  userId: string,
  budgetId: string,
  data: UpdateBudgetInput
) => {
  const existingBudget = await prisma.budget.findFirst({
    where: {
      id: budgetId,
      userId,
    },
  });

  if (!existingBudget) {
    return null;
  }

  // Update only if the budget belongs to the authenticated user
  const updateResult = await prisma.budget.updateMany({
    where: {
      id: budgetId,
      userId,
    },
    data: {
      amount: data.amount,
    },
  });

  if (updateResult.count === 0) {
    return null;
  }

  // Fetch the updated budget
  const updatedBudget = await prisma.budget.findFirst({
    where: {
      id: budgetId,
      userId,
    },
    include: {
      category: true,
    },
  });

  if (!updatedBudget) {
    return null;
  }

  // Recheck spending after the budget amount changes
  await checkBudgetNotificationsSafely(
    userId,
    existingBudget.categoryId,
    existingBudget.month,
    existingBudget.year
  );

  return updatedBudget;
};

// Delete Budget
export const deleteBudget = async (
  userId: string,
  budgetId: string
) => {
  const existingBudget = await prisma.budget.findFirst({
    where: {
      id: budgetId,
      userId,
    },
  });

  if (!existingBudget) {
    return null;
  }

  // Delete only if the budget belongs to the authenticated user
  const deleteResult = await prisma.budget.deleteMany({
    where: {
      id: budgetId,
      userId,
    },
  });

  if (deleteResult.count === 0) {
    return null;
  }

  return existingBudget;
};