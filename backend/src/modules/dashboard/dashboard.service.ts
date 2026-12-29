import { prisma } from "../../config/prisma.js";

// Get Dashboard Data
export const getDashboardData = async (userId: string) => {
  // Get user's preferred currency
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { currency: true },
  });

  if (!user) {
    throw new Error("User not found.");
  }

  const currency = user.currency;

  // Current month date range
  const now = new Date();

  const currentMonthStart = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)
  );

  const nextMonthStart = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1)
  );

  // Last six months date range
  const sixMonthsStart = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5, 1)
  );

  // Fetch dashboard information
  const [
    totalIncome,
    totalExpenses,
    monthlyIncome,
    monthlyExpenses,
    recentTransactions,
    expenseGroups,
    budgets,
    savingsGoals,
    monthlyTransactions,
  ] = await Promise.all([
    // Total Income
    prisma.transaction.aggregate({
      where: {
        userId,
        type: "INCOME",
        currency,
      },
      _sum: { amount: true },
    }),

    // Total Expenses
    prisma.transaction.aggregate({
      where: {
        userId,
        type: "EXPENSE",
        currency,
      },
      _sum: { amount: true },
    }),

    // Current Month Income
    prisma.transaction.aggregate({
      where: {
        userId,
        type: "INCOME",
        currency,
        date: {
          gte: currentMonthStart,
          lt: nextMonthStart,
        },
      },
      _sum: { amount: true },
    }),

    // Current Month Expenses
    prisma.transaction.aggregate({
      where: {
        userId,
        type: "EXPENSE",
        currency,
        date: {
          gte: currentMonthStart,
          lt: nextMonthStart,
        },
      },
      _sum: { amount: true },
    }),

    // Recent Transactions
    prisma.transaction.findMany({
      where: {
        userId,
        currency,
      },
      include: {
        category: {
          select: {
            id: true,
            name: true,
            color: true,
            icon: true,
          },
        },
      },
      orderBy: {
        date: "desc",
      },
      take: 5,
    }),

    // Expense Breakdown By Category (Current Month)
    prisma.transaction.groupBy({
      by: ["categoryId"],
      where: {
        userId,
        type: "EXPENSE",
        currency,
        date: {
          gte: currentMonthStart,
          lt: nextMonthStart,
        },
      },
      _sum: {
        amount: true,
      },
    }),

    // Current Month Budgets
    prisma.budget.findMany({
      where: {
        userId,
        month: now.getUTCMonth() + 1,
        year: now.getUTCFullYear(),
      },
      include: {
        category: {
          select: {
            id: true,
            name: true,
            color: true,
            icon: true,
          },
        },
      },
    }),

    // Savings Goals
    prisma.savingsGoal.findMany({
      where: { userId },
      orderBy: {
        createdAt: "desc",
      },
    }),

    // Transactions From Last Six Months
    prisma.transaction.findMany({
      where: {
        userId,
        currency,
        date: {
          gte: sixMonthsStart,
          lt: nextMonthStart,
        },
      },
      select: {
        amount: true,
        type: true,
        date: true,
      },
    }),
  ]);

  // Calculate totals
  const income = Number(totalIncome._sum.amount ?? 0);
  const expenses = Number(totalExpenses._sum.amount ?? 0);

  const currentBalance = income - expenses;

  const currentMonthIncome = Number(
    monthlyIncome._sum.amount ?? 0
  );

  const currentMonthExpenses = Number(
    monthlyExpenses._sum.amount ?? 0
  );

  // Get expense category details
  const categoryIds = expenseGroups.map(
    (group) => group.categoryId
  );

  const categories = await prisma.category.findMany({
    where: {
      id: { in: categoryIds },
      userId,
    },
    select: {
      id: true,
      name: true,
      color: true,
      icon: true,
    },
  });

  const categoryBreakdown = expenseGroups.map((group) => {
    const category = categories.find(
      (item) => item.id === group.categoryId
    );

    return {
      categoryId: group.categoryId,
      categoryName: category?.name ?? "Unknown",
      color: category?.color,
      icon: category?.icon,
      total: Number(group._sum.amount ?? 0),
    };
  });

  // Calculate budget usage
  const budgetUsage = budgets.map((budget) => {
    const spent = categoryBreakdown.find(
      (item) => item.categoryId === budget.categoryId
    )?.total ?? 0;

    const budgetAmount = Number(budget.amount);

    return {
      budgetId: budget.id,
      category: budget.category,
      budgetAmount,
      spent,
      remaining: budgetAmount - spent,
      percentageUsed:
        budgetAmount > 0
          ? Number(((spent / budgetAmount) * 100).toFixed(2))
          : 0,
    };
  });

  // Calculate savings progress
  const savingsProgress = savingsGoals.map((goal) => {
    const targetAmount = Number(goal.targetAmount);
    const savedAmount = Number(goal.savedAmount);

    return {
      id: goal.id,
      title: goal.title,
      targetAmount,
      savedAmount,
      remaining: Math.max(targetAmount - savedAmount, 0),
      percentageCompleted:
        targetAmount > 0
          ? Number(
              Math.min(
                (savedAmount / targetAmount) * 100,
                100
              ).toFixed(2)
            )
          : 0,
      completed: goal.completed,
      deadline: goal.deadline,
    };
  });

  // Prepare monthly income and expense trends
  const monthlyTrends = Array.from(
    { length: 6 },
    (_, index) => {
      const monthDate = new Date(
        Date.UTC(
          now.getUTCFullYear(),
          now.getUTCMonth() - 5 + index,
          1
        )
      );

      const year = monthDate.getUTCFullYear();
      const month = monthDate.getUTCMonth();

      const monthTransactions = monthlyTransactions.filter(
        (transaction) => {
          const transactionDate = new Date(transaction.date);

          return (
            transactionDate.getUTCFullYear() === year &&
            transactionDate.getUTCMonth() === month
          );
        }
      );

      const income = monthTransactions
        .filter((transaction) => transaction.type === "INCOME")
        .reduce(
          (sum, transaction) => sum + Number(transaction.amount),
          0
        );

      const expenses = monthTransactions
        .filter((transaction) => transaction.type === "EXPENSE")
        .reduce(
          (sum, transaction) => sum + Number(transaction.amount),
          0
        );

      return {
        month: monthDate.toLocaleString("en-US", {
          month: "short",
          timeZone: "UTC",
        }),
        year,
        income,
        expenses,
      };
    }
  );

  // Final Dashboard Response
  return {
    currency,

    overview: {
      totalIncome: income,
      totalExpenses: expenses,
      currentBalance,
      monthlyIncome: currentMonthIncome,
      monthlyExpenses: currentMonthExpenses,
    },

    recentTransactions,

    expenseBreakdown: categoryBreakdown,

    budgetUsage,

    savingsProgress,

    monthlyTrends,
  };
};