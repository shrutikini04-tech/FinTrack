import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
} from "recharts";

import {
  TrendingUp,
  TrendingDown,
  Wallet,
  RefreshCw,
} from "lucide-react";

import api from "../services/api";
import { useAuth } from "../contexts/AuthContext";

interface Transaction {
  id: string;
  title: string;
  amount: number | string;
  type: "INCOME" | "EXPENSE";
  date: string;
  currency: string;
  categoryId: string;
  category?: {
    id: string;
    name: string;
    color?: string | null;
    icon?: string | null;
  };
}

interface TransactionsResponse {
  success: boolean;
  message: string;
  count: number;
  transactions: Transaction[];
}

type Period = "6months" | "3months" | "year";

interface MonthlyData {
  month: string;
  income: number;
  expenses: number;
}

interface CategoryData {
  name: string;
  value: number;
  color: string;
}

interface WeeklyData {
  week: string;
  spending: number;
}

const defaultColors = [
  "#2563eb",
  "#8b5cf6",
  "#f59e0b",
  "#0d9488",
  "#ec4899",
  "#16a34a",
  "#ef4444",
  "#0891b2",
  "#a855f7",
  "#64748b",
];

function Analytics() {
  const { user } = useAuth();

  const currency = user?.currency || "INR";

  const [period, setPeriod] = useState<Period>("6months");

  // Fetch transactions
  const {
    data: transactions = [],
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ["transactions"],
    queryFn: async () => {
      const response =
        await api.get<TransactionsResponse>("/transactions");

      return response.data.transactions;
    },
  });

  const formatCurrency = (amount: number) => {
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

  const getErrorMessage = () => {
    if (
      typeof error === "object" &&
      error !== null &&
      "response" in error
    ) {
      const apiError = error as {
        response?: {
          data?: {
            message?: string;
          };
        };
      };

      return (
        apiError.response?.data?.message ||
        "Unable to retrieve analytics data."
      );
    }

    return "Unable to retrieve analytics data. Please try again.";
  };

  // Get date range based on selected period
  const periodStart = useMemo(() => {
    const now = new Date();

    if (period === "year") {
      return new Date(now.getFullYear(), 0, 1);
    }

    const months = period === "3months" ? 3 : 6;

    return new Date(
      now.getFullYear(),
      now.getMonth() - months + 1,
      1
    );
  }, [period]);

  const now = new Date();

  // Filter transactions by selected currency and period
  const filteredTransactions = useMemo(() => {
    return transactions.filter((transaction) => {
      const date = new Date(transaction.date);

      return (
        transaction.currency === currency &&
        !Number.isNaN(date.getTime()) &&
        date >= periodStart &&
        date <= now
      );
    });
  }, [transactions, currency, periodStart]);

  // Calculate summary values
  const totalIncome = filteredTransactions
    .filter((transaction) => transaction.type === "INCOME")
    .reduce(
      (total, transaction) => total + Number(transaction.amount),
      0
    );

  const totalExpenses = filteredTransactions
    .filter((transaction) => transaction.type === "EXPENSE")
    .reduce(
      (total, transaction) => total + Number(transaction.amount),
      0
    );

  const savings = totalIncome - totalExpenses;

  // Generate monthly income and expense chart data
  const monthlyData: MonthlyData[] = useMemo(() => {
    const months =
      period === "year"
        ? now.getMonth() + 1
        : period === "3months"
          ? 3
          : 6;

    return Array.from({ length: months }, (_, index) => {
      const monthDate =
        period === "year"
          ? new Date(now.getFullYear(), index, 1)
          : new Date(
              now.getFullYear(),
              now.getMonth() - months + 1 + index,
              1
            );

      const monthTransactions = filteredTransactions.filter(
        (transaction) => {
          const date = new Date(transaction.date);

          return (
            date.getMonth() === monthDate.getMonth() &&
            date.getFullYear() === monthDate.getFullYear()
          );
        }
      );

      const income = monthTransactions
        .filter((transaction) => transaction.type === "INCOME")
        .reduce(
          (total, transaction) => total + Number(transaction.amount),
          0
        );

      const expenses = monthTransactions
        .filter((transaction) => transaction.type === "EXPENSE")
        .reduce(
          (total, transaction) => total + Number(transaction.amount),
          0
        );

      return {
        month: monthDate.toLocaleString("en-US", {
          month: "short",
        }),
        income,
        expenses,
      };
    });
  }, [filteredTransactions, period]);

  // Generate expense breakdown by category
  const categoryData: CategoryData[] = useMemo(() => {
    const categoryMap = new Map<
      string,
      { name: string; value: number; color: string }
    >();

    filteredTransactions
      .filter((transaction) => transaction.type === "EXPENSE")
      .forEach((transaction) => {
        const categoryId = transaction.categoryId;
        const categoryName =
          transaction.category?.name || "Uncategorized";

        const existing = categoryMap.get(categoryId);

        if (existing) {
          existing.value += Number(transaction.amount);
        } else {
          categoryMap.set(categoryId, {
            name: categoryName,
            value: Number(transaction.amount),
            color:
              transaction.category?.color ||
              defaultColors[categoryMap.size % defaultColors.length],
          });
        }
      });

    return Array.from(categoryMap.values()).sort(
      (a, b) => b.value - a.value
    );
  }, [filteredTransactions]);

  // Generate weekly spending for the current month
  const spendingTrend: WeeklyData[] = useMemo(() => {
    const currentMonthTransactions = transactions.filter(
      (transaction) => {
        const date = new Date(transaction.date);

        return (
          transaction.currency === currency &&
          transaction.type === "EXPENSE" &&
          date.getMonth() === now.getMonth() &&
          date.getFullYear() === now.getFullYear()
        );
      }
    );

    const weeks = [0, 0, 0, 0, 0];

    currentMonthTransactions.forEach((transaction) => {
      const date = new Date(transaction.date);
      const weekIndex = Math.min(
        Math.floor((date.getDate() - 1) / 7),
        4
      );

      weeks[weekIndex] += Number(transaction.amount);
    });

    return weeks.map((spending, index) => ({
      week: `Week ${index + 1}`,
      spending,
    }));
  }, [transactions, currency]);

  const periodLabel =
    period === "year"
      ? `January – ${now.toLocaleString("en-US", {
          month: "long",
        })} ${now.getFullYear()}`
      : period === "3months"
        ? "Last 3 Months"
        : "Last 6 Months";

  const expensePercentage = (value: number) => {
    return totalExpenses > 0
      ? Math.round((value / totalExpenses) * 100)
      : 0;
  };

  if (isLoading) {
    return (
      <div className="analytics-page">
        <div className="page-header">
          <div>
            <h1>Analytics</h1>
            <p>Loading your financial analytics...</p>
          </div>
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="analytics-page">
        <div className="page-header">
          <div>
            <h1>Analytics</h1>
            <p>Unable to load your financial data.</p>
          </div>
        </div>

        <p style={{ color: "#dc2626", marginBottom: "18px" }}>
          {getErrorMessage()}
        </p>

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

  return (
    <div className="analytics-page">

      {/* Header */}

      <div className="page-header">
        <div>
          <h1>Analytics</h1>
          <p>
            Understand your financial habits and spending patterns.
          </p>
        </div>

        <select
          className="analytics-period"
          value={period}
          onChange={(event) =>
            setPeriod(event.target.value as Period)
          }
        >
          <option value="6months">Last 6 Months</option>
          <option value="3months">Last 3 Months</option>
          <option value="year">This Year</option>
        </select>
      </div>

      {/* Summary Cards */}

      <div className="analytics-summary">

        <div className="analytics-card">
          <div className="analytics-card-icon income-icon">
            <TrendingUp size={22} />
          </div>

          <p>Total Income</p>

          <h2>{formatCurrency(totalIncome)}</h2>

          <span>{periodLabel}</span>
        </div>

        <div className="analytics-card">
          <div className="analytics-card-icon expense-icon">
            <TrendingDown size={22} />
          </div>

          <p>Total Expenses</p>

          <h2>{formatCurrency(totalExpenses)}</h2>

          <span>{periodLabel}</span>
        </div>

        <div className="analytics-card">
          <div className="analytics-card-icon balance-icon">
            <Wallet size={22} />
          </div>

          <p>Total Savings</p>

          <h2
            style={{
              color: savings < 0 ? "#dc2626" : "#0f172a",
            }}
          >
            {formatCurrency(savings)}
          </h2>

          <span>{periodLabel}</span>
        </div>

      </div>

      {/* Income vs Expenses */}

      <div className="analytics-chart-card">

        <div className="analytics-section-header">
          <div>
            <h2>Income vs Expenses</h2>
            <p>
              Compare your monthly income and expenses.
            </p>
          </div>
        </div>

        <div className="chart-container">

          <ResponsiveContainer width="100%" height="100%">

            <BarChart data={monthlyData}>

              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
              />

              <XAxis dataKey="month" />

              <YAxis
                tickFormatter={(value) =>
                  `${currency} ${Number(value) / 1000}k`
                }
              />

              <Tooltip
                formatter={(value) =>
                  formatCurrency(Number(value))
                }
              />

              <Legend />

              <Bar
                dataKey="income"
                name="Income"
                fill="#16a34a"
                radius={[5, 5, 0, 0]}
              />

              <Bar
                dataKey="expenses"
                name="Expenses"
                fill="#ef4444"
                radius={[5, 5, 0, 0]}
              />

            </BarChart>

          </ResponsiveContainer>

        </div>

      </div>

      {/* Category Breakdown and Spending Trend */}

      <div className="analytics-charts-grid">

        {/* Category Breakdown */}

        <div className="analytics-chart-card">

          <div className="analytics-section-header">
            <div>
              <h2>Expense Breakdown</h2>
              <p>Expenses by category for the selected period.</p>
            </div>
          </div>

          <div className="pie-chart-container">

            {categoryData.length > 0 ? (

              <ResponsiveContainer width="100%" height="100%">

                <PieChart>

                  <Pie
                    data={categoryData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={105}
                    innerRadius={65}
                    paddingAngle={3}
                  >

                    {categoryData.map((item) => (
                      <Cell
                        key={item.name}
                        fill={item.color}
                      />
                    ))}

                  </Pie>

                  <Tooltip
                    formatter={(value) =>
                      formatCurrency(Number(value))
                    }
                  />

                  <Legend />

                </PieChart>

              </ResponsiveContainer>

            ) : (
              <div style={emptyStyle}>
                No expense data available for this period.
              </div>
            )}

          </div>

        </div>

        {/* Spending Trend */}

        <div className="analytics-chart-card">

          <div className="analytics-section-header">
            <div>
              <h2>Weekly Spending Trend</h2>
              <p>Track your spending throughout the current month.</p>
            </div>
          </div>

          <div className="chart-container">

            <ResponsiveContainer width="100%" height="100%">

              <LineChart data={spendingTrend}>

                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                />

                <XAxis dataKey="week" />

                <YAxis
                  tickFormatter={(value) =>
                    `${Number(value) / 1000}k`
                  }
                />

                <Tooltip
                  formatter={(value) =>
                    formatCurrency(Number(value))
                  }
                />

                <Line
                  type="monotone"
                  dataKey="spending"
                  name="Spending"
                  stroke="#2563eb"
                  strokeWidth={3}
                  dot={{ r: 5 }}
                />

              </LineChart>

            </ResponsiveContainer>

          </div>

        </div>

      </div>

      {/* Category Details */}

      <div className="analytics-chart-card category-breakdown">

        <div className="analytics-section-header">
          <div>
            <h2>Category-wise Spending</h2>
            <p>
              Detailed overview of your expenses for the selected period.
            </p>
          </div>
        </div>

        {categoryData.length > 0 ? (

          categoryData.map((item) => {
            const percentage = expensePercentage(item.value);

            return (

              <div
                className="analytics-category-row"
                key={item.name}
              >

                <div className="analytics-category-info">

                  <span
                    className="category-color-dot"
                    style={{
                      backgroundColor: item.color,
                    }}
                  />

                  <span>{item.name}</span>

                </div>

                <div className="analytics-category-progress">

                  <div className="analytics-progress-track">

                    <div
                      className="analytics-progress-fill"
                      style={{
                        width: `${percentage}%`,
                        backgroundColor: item.color,
                      }}
                    />

                  </div>

                </div>

                <strong>
                  {formatCurrency(item.value)}
                </strong>

                <span className="analytics-percentage">
                  {percentage}%
                </span>

              </div>

            );
          })

        ) : (
          <div style={emptyStyle}>
            No category-wise expenses available for this period.
          </div>
        )}

      </div>

    </div>
  );
}

const emptyStyle: React.CSSProperties = {
  height: "100%",
  minHeight: "180px",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  textAlign: "center",
  color: "#64748b",
  fontSize: "14px",
  padding: "20px",
};

export default Analytics;