import { prisma } from "../../config/prisma.js";
import { createNotification } from "../notifications/notification.service.js";

// Check budget spending and generate notifications
export const checkBudgetNotifications = async (
  userId: string,
  categoryId: string,
  month: number,
  year: number
) => {
  // Get the user's preferred currency
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { currency: true },
  });

  if (!user) {
    return;
  }

  // Get the budget for this category and month
  const budget = await prisma.budget.findFirst({
    where: {
      userId,
      categoryId,
      month,
      year,
    },
    include: {
      category: true,
    },
  });

  if (!budget) {
    return;
  }

  // Calculate the beginning and end of the budget month
  const startDate = new Date(Date.UTC(year, month - 1, 1));
  const endDate = new Date(Date.UTC(year, month, 1));

  // Calculate total expenses in the user's preferred currency
  const expenses = await prisma.transaction.aggregate({
    where: {
      userId,
      categoryId,
      type: "EXPENSE",
      currency: user.currency,
      date: {
        gte: startDate,
        lt: endDate,
      },
    },
    _sum: {
      amount: true,
    },
  });

  const totalSpent = Number(expenses._sum.amount ?? 0);
  const budgetAmount = Number(budget.amount);

  if (budgetAmount <= 0) {
    return;
  }

  const percentageUsed = (totalSpent / budgetAmount) * 100;

  const periodKey = `${year}-${String(month).padStart(2, "0")}`;

  // Budget exceeded notification (100% or more)
  if (percentageUsed >= 100) {
    await createNotification(
      userId,
      "Budget Exceeded!",
      `You have exceeded your ${budget.category.name} budget for ${periodKey}. You have spent ₹${totalSpent.toFixed(2)} against a budget of ₹${budgetAmount.toFixed(2)}.`,
      "BUDGET_EXCEEDED",
      `budget:${budget.id}:${periodKey}:exceeded`
    );

    return;
  }

  // Budget warning notification (80% or more)
  if (percentageUsed >= 80) {
    await createNotification(
      userId,
      "Budget Warning!",
      `You have used ${percentageUsed.toFixed(1)}% of your ${budget.category.name} budget for ${periodKey}.`,
      "BUDGET_WARNING",
      `budget:${budget.id}:${periodKey}:warning80`
    );
  }
};