import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  ArrowUpRight,
  ArrowDownRight,
  Plus,
  RefreshCw,
} from "lucide-react";
import axios from "axios";

import api from "../services/api";

interface DashboardTransaction {
  id: string;
  title: string;
  amount: number | string;
  type: "INCOME" | "EXPENSE";
  date: string;
  currency: string;
  category?: {
    name: string;
  } | null;
}

interface DashboardResponse {
  success: boolean;
  message: string;
  dashboard: {
    currency: string;
    overview: {
      totalIncome: number;
      totalExpenses: number;
      currentBalance: number;
      monthlyIncome: number;
      monthlyExpenses: number;
    };
    recentTransactions: DashboardTransaction[];
    expenseBreakdown: {
      categoryId: string;
      categoryName: string;
      total: number;
      color?: string | null;
    }[];
    budgetUsage: {
      budgetId: string;
      category: {
        name: string;
      };
      budgetAmount: number;
      spent: number;
      remaining: number;
      percentageUsed: number;
    }[];
    savingsProgress: {
      id: string;
      title: string;
      targetAmount: number;
      savedAmount: number;
      remaining: number;
      percentageCompleted: number;
      completed: boolean;
    }[];
    monthlyTrends: {
      month: string;
      year: number;
      income: number;
      expenses: number;
    }[];
  };
}

function Dashboard() {
  const navigate = useNavigate();

  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ["dashboard"],
    queryFn: async () => {
      const response = await api.get<DashboardResponse>("/dashboard");
      return response.data.dashboard;
    },
  });

  const formatCurrency = (amount: number, currency: string) => {
    try {
      return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency,
        maximumFractionDigits: 2,
      }).format(amount);
    } catch {
      return `${currency} ${amount.toLocaleString("en-IN")}`;
    }
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  if (isLoading) {
    return (
      <div className="dashboard-page">
        <div className="dashboard-header">
          <div>
            <h1>Dashboard</h1>
            <p>Loading your financial information...</p>
          </div>
        </div>
      </div>
    );
  }

  if (isError || !data) {
    const errorMessage = axios.isAxiosError(error)
      ? error.response?.data?.message || "Unable to load dashboard data."
      : "Unable to load dashboard data.";

    return (
      <div className="dashboard-page">
        <div className="dashboard-header">
          <div>
            <h1>Dashboard</h1>
            <p>We couldn't retrieve your financial information.</p>
          </div>
        </div>

        <div className="auth-error" role="alert">
          {errorMessage}
        </div>

        <button
          className="add-transaction-btn"
          onClick={() => refetch()}
          disabled={isFetching}
        >
          <RefreshCw size={17} />
          {isFetching ? "Retrying..." : "Try Again"}
        </button>
      </div>
    );
  }

  const { overview, recentTransactions, currency } = data;

  return (
    <div className="dashboard-page">
      <div className="dashboard-header">
        <div>
          <h1>Dashboard</h1>
          <p>Welcome back! Here's your financial overview.</p>
        </div>

        <button
          className="add-transaction-btn"
          onClick={() => navigate("/transactions")}
        >
          <Plus size={18} />
          Add Transaction
        </button>
      </div>

      <div className="summary-cards">
        <div className="summary-card">
          <div className="card-icon balance-icon">
            <Wallet size={22} />
          </div>

          <p>Total Balance</p>

          <h2>
            {formatCurrency(overview.currentBalance, currency)}
          </h2>

          <span>Available balance</span>
        </div>

        <div className="summary-card">
          <div className="card-icon income-icon">
            <TrendingUp size={22} />
          </div>

          <p>Total Income</p>

          <h2>
            {formatCurrency(overview.monthlyIncome, currency)}
          </h2>

          <span>This month</span>
        </div>

        <div className="summary-card">
          <div className="card-icon expense-icon">
            <TrendingDown size={22} />
          </div>

          <p>Total Expenses</p>

          <h2>
            {formatCurrency(overview.monthlyExpenses, currency)}
          </h2>

          <span>This month</span>
        </div>
      </div>

      <div className="transactions-section">
        <div className="section-header">
          <h2>Recent Transactions</h2>

          <Link to="/transactions">View All</Link>
        </div>

        <div className="transactions-table">
          <table>
            <thead>
              <tr>
                <th>Transaction</th>
                <th>Category</th>
                <th>Date</th>
                <th>Amount</th>
              </tr>
            </thead>

            <tbody>
              {recentTransactions.length > 0 ? (
                recentTransactions.map((transaction) => {
                  const isIncome = transaction.type === "INCOME";

                  return (
                    <tr key={transaction.id}>
                      <td>
                        <div className="transaction-name">
                          <div
                            className={
                              isIncome
                                ? "transaction-icon income-icon"
                                : "transaction-icon expense-icon"
                            }
                          >
                            {isIncome ? (
                              <ArrowDownRight size={18} />
                            ) : (
                              <ArrowUpRight size={18} />
                            )}
                          </div>

                          {transaction.title}
                        </div>
                      </td>

                      <td>
                        {transaction.category?.name || "Uncategorized"}
                      </td>

                      <td>{formatDate(transaction.date)}</td>

                      <td
                        className={
                          isIncome ? "income-amount" : "expense-amount"
                        }
                      >
                        {isIncome ? "+" : "-"}
                        {formatCurrency(
                          Number(transaction.amount),
                          transaction.currency
                        )}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={4} style={{ textAlign: "center", padding: "30px" }}>
                    No transactions yet. Add your first transaction!
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;