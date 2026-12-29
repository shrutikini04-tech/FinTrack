import { prisma } from "../../config/prisma.js";
import { checkBudgetNotifications } from "../budgets/budget-notification.service.js";

import type {
  CreateTransactionInput,
  UpdateTransactionInput,
} from "./transaction.validation.js";

// Check whether category belongs to user and matches transaction type
const validateCategory = async (
  userId: string,
  categoryId: string,
  type: "INCOME" | "EXPENSE"
) => {
  const category = await prisma.category.findFirst({
    where: {
      id: categoryId,
      userId,
      type,
    },
  });

  return category;
};

// Check budget notifications for an expense
const checkExpenseBudget = async (
  userId: string,
  categoryId: string,
  date: Date,
  type: "INCOME" | "EXPENSE"
) => {
  if (type !== "EXPENSE") {
    return;
  }

  const month = date.getUTCMonth() + 1;
  const year = date.getUTCFullYear();

  await checkBudgetNotifications(
    userId,
    categoryId,
    month,
    year
  );
};

// Safely check budget notifications without affecting transaction operations
const checkExpenseBudgetSafely = async (
  userId: string,
  categoryId: string,
  date: Date,
  type: "INCOME" | "EXPENSE"
) => {
  try {
    await checkExpenseBudget(
      userId,
      categoryId,
      date,
      type
    );
  } catch (error) {
    console.error("Budget notification check failed:", error);
  }
};

// Create a transaction
export const createTransaction = async (
  userId: string,
  data: CreateTransactionInput
) => {
  const category = await validateCategory(
    userId,
    data.categoryId,
    data.type
  );

  if (!category) {
    throw new Error(
      "Invalid category. Please select a category belonging to you with the correct transaction type."
    );
  }

  const transactionDate = new Date(data.date);

  const transaction = await prisma.transaction.create({
    data: {
      title: data.title,
      description: data.description,
      amount: data.amount,
      type: data.type,
      date: transactionDate,
      currency: data.currency || "INR",
      categoryId: data.categoryId,
      userId,
    },
    include: {
      category: true,
    },
  });

  // Check budget notifications after creating an expense
  await checkExpenseBudgetSafely(
    userId,
    data.categoryId,
    transactionDate,
    data.type
  );

  return transaction;
};

// Get all transactions belonging to a user
export const getTransactions = async (userId: string) => {
  return prisma.transaction.findMany({
    where: {
      userId,
    },
    include: {
      category: true,
    },
    orderBy: {
      date: "desc",
    },
  });
};

// Get a single transaction
export const getTransactionById = async (
  userId: string,
  transactionId: string
) => {
  return prisma.transaction.findFirst({
    where: {
      id: transactionId,
      userId,
    },
    include: {
      category: true,
    },
  });
};

// Update a transaction
export const updateTransaction = async (
  userId: string,
  transactionId: string,
  data: UpdateTransactionInput
) => {
  const existingTransaction = await prisma.transaction.findFirst({
    where: {
      id: transactionId,
      userId,
    },
  });

  if (!existingTransaction) {
    return null;
  }

  const updatedType = data.type ?? existingTransaction.type;

  const updatedCategoryId =
    data.categoryId ?? existingTransaction.categoryId;

  const updatedDate = data.date
    ? new Date(data.date)
    : existingTransaction.date;

  const category = await validateCategory(
    userId,
    updatedCategoryId,
    updatedType
  );

  if (!category) {
    throw new Error(
      "Invalid category. Please select a category belonging to you with the correct transaction type."
    );
  }

  // Update only if the transaction belongs to the authenticated user
  const updateResult = await prisma.transaction.updateMany({
    where: {
      id: transactionId,
      userId,
    },
    data: {
      ...data,
      date: data.date ? updatedDate : undefined,
    },
  });

  if (updateResult.count === 0) {
    return null;
  }

  // Fetch the updated transaction
  const updatedTransaction = await prisma.transaction.findFirst({
    where: {
      id: transactionId,
      userId,
    },
    include: {
      category: true,
    },
  });

  if (!updatedTransaction) {
    return null;
  }

  // Recheck the old budget if the original transaction was an expense
  await checkExpenseBudgetSafely(
    userId,
    existingTransaction.categoryId,
    existingTransaction.date,
    existingTransaction.type
  );

  // Recheck the new budget if the updated transaction is an expense
  await checkExpenseBudgetSafely(
    userId,
    updatedCategoryId,
    updatedDate,
    updatedType
  );

  return updatedTransaction;
};

// Delete a transaction
export const deleteTransaction = async (
  userId: string,
  transactionId: string
) => {
  const existingTransaction = await prisma.transaction.findFirst({
    where: {
      id: transactionId,
      userId,
    },
  });

  if (!existingTransaction) {
    return null;
  }

  // Delete only if the transaction belongs to the authenticated user
  const deleteResult = await prisma.transaction.deleteMany({
    where: {
      id: transactionId,
      userId,
    },
  });

  if (deleteResult.count === 0) {
    return null;
  }

  // Recheck the budget after deleting an expense
  await checkExpenseBudgetSafely(
    userId,
    existingTransaction.categoryId,
    existingTransaction.date,
    existingTransaction.type
  );

  return existingTransaction;
};