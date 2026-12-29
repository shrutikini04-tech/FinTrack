import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Download,
  TrendingUp,
  TrendingDown,
  Wallet,
} from "lucide-react";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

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
  };
}

interface TransactionsResponse {
  success: boolean;
  transactions: Transaction[];
}

function Reports() {
  const { user } = useAuth();

  const [reportType, setReportType] = useState<"monthly" | "yearly">(
    "monthly"
  );

  const [selectedMonth, setSelectedMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  });

  const [selectedYear, setSelectedYear] = useState(
    String(new Date().getFullYear())
  );

  const currency = user?.currency || "INR";

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["transactions"],
    queryFn: async () => {
      const response = await api.get<TransactionsResponse>("/transactions");
      return response.data.transactions;
    },
  });

  const transactions = data || [];

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(amount);
  };

  // Generate the last 12 months for the monthly selector.
  const monthOptions = useMemo(() => {
    const options: { value: string; label: string }[] = [];
    const now = new Date();

    for (let i = 0; i < 12; i++) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);

      const value = `${date.getFullYear()}-${String(
        date.getMonth() + 1
      ).padStart(2, "0")}`;

      options.push({
        value,
        label: date.toLocaleDateString("en-IN", {
          month: "long",
          year: "numeric",
        }),
      });
    }

    return options;
  }, []);

  // Generate year options from the available transaction history.
  const yearOptions = useMemo(() => {
    const years = new Set<string>([
      String(new Date().getFullYear()),
    ]);

    transactions.forEach((transaction) => {
      const date = new Date(transaction.date);

      if (!Number.isNaN(date.getTime())) {
        years.add(String(date.getFullYear()));
      }
    });

    return Array.from(years).sort((a, b) => Number(b) - Number(a));
  }, [transactions]);

  // Filter transactions by currency and selected period.
  const filteredTransactions = useMemo(() => {
    return transactions.filter((transaction) => {
      if (transaction.currency !== currency) {
        return false;
      }

      const date = new Date(transaction.date);

      if (Number.isNaN(date.getTime())) {
        return false;
      }

      if (reportType === "monthly") {
        const [year, month] = selectedMonth.split("-").map(Number);

        return (
          date.getFullYear() === year &&
          date.getMonth() + 1 === month
        );
      }

      return date.getFullYear() === Number(selectedYear);
    });
  }, [transactions, currency, reportType, selectedMonth, selectedYear]);

  // Calculate summary totals.
  const totalIncome = useMemo(() => {
    return filteredTransactions
      .filter((transaction) => transaction.type === "INCOME")
      .reduce((total, transaction) => total + Number(transaction.amount), 0);
  }, [filteredTransactions]);

  const totalExpenses = useMemo(() => {
    return filteredTransactions
      .filter((transaction) => transaction.type === "EXPENSE")
      .reduce((total, transaction) => total + Number(transaction.amount), 0);
  }, [filteredTransactions]);

  const savings = totalIncome - totalExpenses;

  // Prepare chart data.
  // Monthly report: daily comparison.
  // Yearly report: monthly comparison.
  const reportData = useMemo(() => {
    if (reportType === "monthly") {
      const [year, month] = selectedMonth.split("-").map(Number);

      const daysInMonth = new Date(year, month, 0).getDate();

      return Array.from({ length: daysInMonth }, (_, index) => {
        const day = index + 1;

        const dayTransactions = filteredTransactions.filter((transaction) => {
          const date = new Date(transaction.date);
          return date.getDate() === day;
        });

        return {
          month: String(day),
          income: dayTransactions
            .filter((transaction) => transaction.type === "INCOME")
            .reduce((sum, transaction) => sum + Number(transaction.amount), 0),
          expenses: dayTransactions
            .filter((transaction) => transaction.type === "EXPENSE")
            .reduce((sum, transaction) => sum + Number(transaction.amount), 0),
        };
      });
    }

    return Array.from({ length: 12 }, (_, index) => {
      const month = index;

      const monthTransactions = filteredTransactions.filter((transaction) => {
        return new Date(transaction.date).getMonth() === month;
      });

      return {
        month: new Date(Number(selectedYear), month, 1).toLocaleDateString(
          "en-IN",
          { month: "short" }
        ),
        income: monthTransactions
          .filter((transaction) => transaction.type === "INCOME")
          .reduce((sum, transaction) => sum + Number(transaction.amount), 0),
        expenses: monthTransactions
          .filter((transaction) => transaction.type === "EXPENSE")
          .reduce((sum, transaction) => sum + Number(transaction.amount), 0),
      };
    });
  }, [filteredTransactions, reportType, selectedMonth, selectedYear]);

  // Calculate category-wise expenses.
  const categoryExpenses = useMemo(() => {
    const categoryMap = new Map<
      string,
      { category: string; amount: number; color: string }
    >();

    filteredTransactions
      .filter((transaction) => transaction.type === "EXPENSE")
      .forEach((transaction) => {
        const categoryId = transaction.categoryId;
        const categoryName = transaction.category?.name || "Uncategorized";
        const color = transaction.category?.color || "#64748b";

        const existing = categoryMap.get(categoryId);

        if (existing) {
          existing.amount += Number(transaction.amount);
        } else {
          categoryMap.set(categoryId, {
            category: categoryName,
            amount: Number(transaction.amount),
            color,
          });
        }
      });

    return Array.from(categoryMap.values()).sort(
      (a, b) => b.amount - a.amount
    );
  }, [filteredTransactions]);

  // Export selected report as CSV.
  const exportReport = () => {
    const periodLabel =
      reportType === "monthly"
        ? monthOptions.find((option) => option.value === selectedMonth)?.label ||
          selectedMonth
        : selectedYear;

    const rows = [
      ["FinTrack Financial Report"],
      ["Report Period", periodLabel],
      ["Currency", currency],
      [],
      ["Financial Summary"],
      ["Total Income", totalIncome.toFixed(2)],
      ["Total Expenses", totalExpenses.toFixed(2)],
      ["Total Savings", savings.toFixed(2)],
      [],
      ["Expense Category", "Amount Spent", "Percentage"],
      ...categoryExpenses.map((item) => [
        item.category,
        item.amount.toFixed(2),
        totalExpenses > 0
          ? `${((item.amount / totalExpenses) * 100).toFixed(2)}%`
          : "0%",
      ]),
      [],
      ["Transaction", "Type", "Category", "Date", "Amount", "Currency"],
      ...filteredTransactions.map((transaction) => [
        transaction.title,
        transaction.type,
        transaction.category?.name || "Uncategorized",
        new Date(transaction.date).toLocaleDateString("en-IN"),
        Number(transaction.amount).toFixed(2),
        transaction.currency,
      ]),
    ];

    const csvContent = rows
      .map((row) =>
        row
          .map((value) => {
            const text = String(value ?? "");
            return `"${text.replace(/"/g, '""')}"`;
          })
          .join(",")
      )
      .join("\n");

    const blob = new Blob(["\uFEFF" + csvContent], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `FinTrack-Report-${reportType}-${periodLabel.replace(
      /\s+/g,
      "-"
    )}.csv`;

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);
  };

  if (isLoading) {
    return (
      <div className="reports-page">
        <h2>Loading financial reports...</h2>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="reports-page">
        <h2>Unable to load financial reports.</h2>
        <button className="add-transaction-btn" onClick={() => refetch()}>
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="reports-page">
      <div className="page-header">
        <div>
          <h1>Financial Reports</h1>
          <p>Review your financial performance and activity.</p>
        </div>

        <button
          className="add-transaction-btn"
          onClick={exportReport}
          disabled={filteredTransactions.length === 0}
        >
          <Download size={18} />
          Export Report
        </button>
      </div>

      <div className="report-filters">
        <div>
          <label>Report Type</label>
          <select
            value={reportType}
            onChange={(event) =>
              setReportType(event.target.value as "monthly" | "yearly")
            }
          >
            <option value="monthly">Monthly Report</option>
            <option value="yearly">Yearly Report</option>
          </select>
        </div>

        <div>
          <label>Select Period</label>

          {reportType === "monthly" ? (
            <select
              value={selectedMonth}
              onChange={(event) => setSelectedMonth(event.target.value)}
            >
              {monthOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          ) : (
            <select
              value={selectedYear}
              onChange={(event) => setSelectedYear(event.target.value)}
            >
              {yearOptions.map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      <div className="report-summary">
        <div className="report-summary-card">
          <div className="report-icon income-icon">
            <TrendingUp size={22} />
          </div>

          <p>Total Income</p>
          <h2 className="income-text">{formatCurrency(totalIncome)}</h2>
        </div>

        <div className="report-summary-card">
          <div className="report-icon expense-icon">
            <TrendingDown size={22} />
          </div>

          <p>Total Expenses</p>
          <h2 className="expense-text">{formatCurrency(totalExpenses)}</h2>
        </div>

        <div className="report-summary-card">
          <div className="report-icon balance-icon">
            <Wallet size={22} />
          </div>

          <p>Total Savings</p>
          <h2>{formatCurrency(savings)}</h2>
        </div>
      </div>

      <div className="report-chart-card">
        <div className="report-section-header">
          <h2>Income & Expense Report</h2>
          <p>
            {reportType === "monthly"
              ? "Daily financial comparison for the selected month."
              : "Monthly financial comparison for the selected year."}
          </p>
        </div>

        <div className="report-chart-container">
          {filteredTransactions.length === 0 ? (
            <div style={emptyStyle}>
              No transactions found for this period.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={reportData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />

                <XAxis dataKey="month" />

                <YAxis
                  tickFormatter={(value) =>
                    `₹${Number(value) / 1000}k`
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
          )}
        </div>
      </div>

      <div className="report-category-card">
        <div className="report-section-header">
          <h2>Expense Category Report</h2>
          <p>Detailed breakdown of your spending.</p>
        </div>

        <div className="report-category-table">
          {categoryExpenses.length === 0 ? (
            <div style={emptyStyle}>
              No expense transactions found for this period.
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Category</th>
                  <th>Amount Spent</th>
                  <th>Percentage</th>
                </tr>
              </thead>

              <tbody>
                {categoryExpenses.map((item) => {
                  const percentage =
                    totalExpenses > 0
                      ? Math.round((item.amount / totalExpenses) * 100)
                      : 0;

                  return (
                    <tr key={item.category}>
                      <td>
                        <span
                          style={{
                            display: "inline-block",
                            width: 10,
                            height: 10,
                            borderRadius: "50%",
                            backgroundColor: item.color,
                            marginRight: 8,
                          }}
                        />
                        {item.category}
                      </td>

                      <td>{formatCurrency(item.amount)}</td>

                      <td>{percentage}%</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

const emptyStyle: React.CSSProperties = {
  minHeight: 150,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  color: "#64748b",
  fontSize: 14,
};

export default Reports;