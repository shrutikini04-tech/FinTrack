export type TransactionType = "INCOME" | "EXPENSE";

export interface User {
  id: string;
  name: string;
  email: string;
  currency: string;
  createdAt?: string;
}

export interface Category {
  id: string;
  name: string;
  type: TransactionType;
  color?: string | null;
  icon?: string | null;
}

export interface Transaction {
  id: string;
  title: string;
  description?: string | null;
  amount: number | string;
  type: TransactionType;
  date: string;
  currency: string;
  categoryId: string;
  category?: Category;
  createdAt?: string;
}

export interface Budget {
  id: string;
  amount: number | string;
  month: number;
  year: number;
  categoryId: string;
  category?: Category;
}

export interface SavingsGoal {
  id: string;
  title: string;
  description?: string | null;
  targetAmount: number | string;
  savedAmount: number | string;
  deadline?: string | null;
  completed: boolean;
}

export interface DashboardData {
  currency: string;

  overview: {
    totalIncome: number;
    totalExpenses: number;
    currentBalance: number;
    monthlyIncome: number;
    monthlyExpenses: number;
  };

  recentTransactions: Transaction[];

  expenseBreakdown: {
    categoryId: string;
    categoryName: string;
    amount: number;
    color?: string;
  }[];

  budgetUsage: unknown[];

  savingsProgress: unknown[];

  monthlyTrends: {
    month: string;
    income: number;
    expenses: number;
  }[];
}