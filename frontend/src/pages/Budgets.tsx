import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import {
  Wallet,
  TrendingDown,
  PiggyBank,
  Plus,
  Utensils,
  Car,
  ShoppingBag,
  GraduationCap,
  Home,
  HeartPulse,
  Pencil,
  Trash2,
  X,
  RefreshCw,
} from "lucide-react";

import api from "../services/api";
import { useAuth } from "../contexts/AuthContext";

interface Category {
  id: string;
  name: string;
  type: "INCOME" | "EXPENSE";
  color?: string | null;
  icon?: string | null;
}

interface Budget {
  id: string;
  amount: number | string;
  month: number;
  year: number;
  categoryId: string;
  category?: Category | null;
}

interface Transaction {
  id: string;
  amount: number | string;
  type: "INCOME" | "EXPENSE";
  date: string;
  currency: string;
  categoryId: string;
}

interface BudgetsResponse {
  success: boolean;
  message: string;
  count: number;
  budgets: Budget[];
}

interface TransactionsResponse {
  success: boolean;
  message: string;
  count: number;
  transactions: Transaction[];
}

interface CategoriesResponse {
  success: boolean;
  message: string;
  count: number;
  categories: Category[];
}

interface BudgetForm {
  amount: string;
  categoryId: string;
}

const monthNames = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const categoryIcons: Record<string, typeof Wallet> = {
  food: Utensils,
  "food & dining": Utensils,
  transportation: Car,
  travel: Car,
  shopping: ShoppingBag,
  education: GraduationCap,
  housing: Home,
  healthcare: HeartPulse,
};

function Budgets() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const currency = user?.currency || "INR";

  const today = new Date();

  const [selectedMonth, setSelectedMonth] = useState(today.getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(today.getFullYear());

  const [showForm, setShowForm] = useState(false);
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null);
  const [form, setForm] = useState<BudgetForm>({
    amount: "",
    categoryId: "",
  });
  const [formError, setFormError] = useState("");

  // Fetch budgets
  const {
    data: budgets = [],
    isLoading: budgetsLoading,
    isError: budgetsError,
    error: budgetError,
    refetch: refetchBudgets,
    isFetching,
  } = useQuery({
    queryKey: ["budgets"],
    queryFn: async () => {
      const response = await api.get<BudgetsResponse>("/budgets");
      return response.data.budgets;
    },
  });

  // Fetch transactions
  const {
    data: transactions = [],
    isLoading: transactionsLoading,
    isError: transactionsError,
  } = useQuery({
    queryKey: ["transactions"],
    queryFn: async () => {
      const response =
        await api.get<TransactionsResponse>("/transactions");

      return response.data.transactions;
    },
  });

  // Fetch categories
  const {
    data: categories = [],
    isLoading: categoriesLoading,
  } = useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const response =
        await api.get<CategoriesResponse>("/categories");

      return response.data.categories;
    },
  });

  const getErrorMessage = (error: unknown) => {
    if (axios.isAxiosError(error)) {
      return (
        error.response?.data?.message ||
        "Something went wrong. Please try again."
      );
    }

    return "Something went wrong. Please try again.";
  };

  // Create budget
  const createMutation = useMutation({
    mutationFn: async (data: BudgetForm) => {
      const response = await api.post("/budgets", {
        amount: Number(data.amount),
        month: selectedMonth,
        year: selectedYear,
        categoryId: data.categoryId,
      });

      return response.data;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["budgets"] });
      await queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      closeForm();
    },
    onError: (error) => {
      setFormError(getErrorMessage(error));
    },
  });

  // Update budget
  const updateMutation = useMutation({
    mutationFn: async ({
      budgetId,
      amount,
    }: {
      budgetId: string;
      amount: string;
    }) => {
      const response = await api.patch(`/budgets/${budgetId}`, {
        amount: Number(amount),
      });

      return response.data;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["budgets"] });
      await queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      closeForm();
    },
    onError: (error) => {
      setFormError(getErrorMessage(error));
    },
  });

  // Delete budget
  const deleteMutation = useMutation({
    mutationFn: async (budgetId: string) => {
      await api.delete(`/budgets/${budgetId}`);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["budgets"] });
      await queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });

  const closeForm = () => {
    setShowForm(false);
    setEditingBudget(null);
    setForm({ amount: "", categoryId: "" });
    setFormError("");
  };

  const openAddForm = () => {
    setEditingBudget(null);
    setForm({ amount: "", categoryId: "" });
    setFormError("");
    setShowForm(true);
  };

  const openEditForm = (budget: Budget) => {
    setEditingBudget(budget);
    setForm({
      amount: String(budget.amount),
      categoryId: budget.categoryId,
    });
    setFormError("");
    setShowForm(true);
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError("");

    const amount = Number(form.amount);

    if (!Number.isFinite(amount) || amount <= 0) {
      setFormError("Please enter a valid budget amount.");
      return;
    }

    if (editingBudget) {
      updateMutation.mutate({
        budgetId: editingBudget.id,
        amount: form.amount,
      });
    } else {
      if (!form.categoryId) {
        setFormError("Please select an expense category.");
        return;
      }

      createMutation.mutate(form);
    }
  };

  const handleDelete = (budget: Budget) => {
    const confirmed = window.confirm(
      `Delete the budget for ${budget.category?.name || "this category"}?`
    );

    if (confirmed) {
      deleteMutation.mutate(budget.id);
    }
  };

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

  // Filter budgets for selected month
  const monthlyBudgets = budgets.filter(
    (budget) =>
      budget.month === selectedMonth &&
      budget.year === selectedYear
  );

  // Only expense transactions in the selected month and user's currency
  const monthlyTransactions = transactions.filter((transaction) => {
    const date = new Date(transaction.date);

    return (
      transaction.type === "EXPENSE" &&
      transaction.currency === currency &&
      date.getMonth() + 1 === selectedMonth &&
      date.getFullYear() === selectedYear
    );
  });

  // Calculate actual spending for each budget category
  const budgetDetails = monthlyBudgets.map((budget) => {
    const spent = monthlyTransactions
      .filter(
        (transaction) => transaction.categoryId === budget.categoryId
      )
      .reduce(
        (total, transaction) => total + Number(transaction.amount),
        0
      );

    const budgetAmount = Number(budget.amount);
    const remaining = budgetAmount - spent;

    const percentage =
      budgetAmount > 0
        ? Math.round((spent / budgetAmount) * 100)
        : 0;

    return {
      ...budget,
      spent,
      budgetAmount,
      remaining,
      percentage,
    };
  });

  const totalBudget = budgetDetails.reduce(
    (total, item) => total + item.budgetAmount,
    0
  );

  const totalSpent = budgetDetails.reduce(
    (total, item) => total + item.spent,
    0
  );

  const remainingBudget = totalBudget - totalSpent;

  const availableCategories = categories.filter(
    (category) =>
      category.type === "EXPENSE" &&
      !monthlyBudgets.some(
        (budget) => budget.categoryId === category.id
      )
  );

  const isSaving =
    createMutation.isPending || updateMutation.isPending;

  if (budgetsLoading || transactionsLoading) {
    return (
      <div className="budgets-page">
        <div className="page-header">
          <div>
            <h1>Budgets</h1>
            <p>Loading your budgets...</p>
          </div>
        </div>
      </div>
    );
  }

  if (budgetsError || transactionsError) {
    return (
      <div className="budgets-page">
        <div className="page-header">
          <div>
            <h1>Budgets</h1>
            <p>Unable to load budget information.</p>
          </div>
        </div>

        <div className="auth-error" role="alert">
          {getErrorMessage(budgetError)}
        </div>

        <button
          className="add-transaction-btn"
          onClick={() => refetchBudgets()}
          disabled={isFetching}
        >
          <RefreshCw size={17} />
          {isFetching ? "Retrying..." : "Try Again"}
        </button>
      </div>
    );
  }

  return (
    <div className="budgets-page">
      {/* Page Header */}
      <div className="page-header">
        <div>
          <h1>Budgets</h1>
          <p>Plan your spending and stay in control of your finances.</p>
        </div>

        <button
          className="add-transaction-btn"
          onClick={openAddForm}
        >
          <Plus size={18} />
          Add Budget
        </button>
      </div>

      {/* Month Selection */}
      <div className="budget-month">
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "12px",
            flexWrap: "wrap",
          }}
        >
          <select
            value={selectedMonth}
            onChange={(event) =>
              setSelectedMonth(Number(event.target.value))
            }
            style={selectorStyle}
          >
            {monthNames.map((month, index) => (
              <option key={month} value={index + 1}>
                {month}
              </option>
            ))}
          </select>

          <select
            value={selectedYear}
            onChange={(event) =>
              setSelectedYear(Number(event.target.value))
            }
            style={selectorStyle}
          >
            {Array.from(
              { length: 11 },
              (_, index) => today.getFullYear() - 5 + index
            ).map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </select>
        </div>

        <span>Monthly Overview</span>
      </div>

      {/* Budget Summary */}
      <div className="budget-summary">
        <div className="budget-summary-card">
          <div className="budget-card-icon blue">
            <Wallet size={22} />
          </div>

          <p>Total Budget</p>

          <h2>{formatCurrency(totalBudget)}</h2>

          <span>Planned for this month</span>
        </div>

        <div className="budget-summary-card">
          <div className="budget-card-icon red">
            <TrendingDown size={22} />
          </div>

          <p>Total Spent</p>

          <h2>{formatCurrency(totalSpent)}</h2>

          <span>Spent this month</span>
        </div>

        <div className="budget-summary-card">
          <div className="budget-card-icon green">
            <PiggyBank size={22} />
          </div>

          <p>Remaining Budget</p>

          <h2>{formatCurrency(remainingBudget)}</h2>

          <span>
            {remainingBudget < 0
              ? "Amount over budget"
              : "Available to spend"}
          </span>
        </div>
      </div>

      {/* Category Budgets */}
      <div className="category-budget-section">
        <div className="budget-section-header">
          <div>
            <h2>Category Budgets</h2>
            <p>Track your spending across different categories.</p>
          </div>

          <span>{monthlyBudgets.length} Categories</span>
        </div>

        <div className="budget-grid">
          {budgetDetails.length > 0 ? (
            budgetDetails.map((item) => {
              const Icon =
                categoryIcons[
                  (item.category?.name || "").toLowerCase()
                ] || Wallet;

              const color = item.category?.color || "#2563eb";

              return (
                <div
                  className="category-budget-card"
                  key={item.id}
                >
                  <div className="category-budget-top">
                    <div className="category-info">
                      <div
                        className="category-icon"
                        style={{
                          backgroundColor: `${color}15`,
                          color,
                        }}
                      >
                        <Icon size={21} />
                      </div>

                      <div>
                        <h3>
                          {item.category?.name || "Uncategorized"}
                        </h3>
                        <p>Monthly Budget</p>
                      </div>
                    </div>

                    <div
                      style={{
                        display: "flex",
                        gap: "8px",
                      }}
                    >
                      <button
                        className="budget-more-btn"
                        title="Edit budget"
                        onClick={() => openEditForm(item)}
                      >
                        <Pencil size={16} />
                      </button>

                      <button
                        className="budget-more-btn"
                        title="Delete budget"
                        onClick={() => handleDelete(item)}
                        disabled={deleteMutation.isPending}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>

                  <div className="budget-amounts">
                    <div>
                      <span>Spent</span>
                      <h3>{formatCurrency(item.spent)}</h3>
                    </div>

                    <div className="budget-limit">
                      <span>Limit</span>
                      <h3>{formatCurrency(item.budgetAmount)}</h3>
                    </div>
                  </div>

                  <div className="budget-progress-track">
                    <div
                      className="budget-progress-fill"
                      style={{
                        width: `${Math.min(item.percentage, 100)}%`,
                        backgroundColor:
                          item.percentage >= 90
                            ? "#dc2626"
                            : color,
                      }}
                    />
                  </div>

                  <div className="budget-progress-footer">
                    <span>{item.percentage}% used</span>

                    <span
                      className={
                        item.remaining < 0 || item.percentage >= 90
                          ? "budget-warning"
                          : "budget-remaining"
                      }
                    >
                      {item.remaining < 0
                        ? `${formatCurrency(Math.abs(item.remaining))} over`
                        : `${formatCurrency(item.remaining)} left`}
                    </span>
                  </div>
                </div>
              );
            })
          ) : (
            <div
              style={{
                gridColumn: "1 / -1",
                padding: "45px 20px",
                textAlign: "center",
                background: "white",
                borderRadius: "10px",
                color: "#64748b",
              }}
            >
              <Wallet size={35} style={{ marginBottom: "12px" }} />
              <h3>No budgets for this month</h3>
              <p style={{ marginTop: "8px" }}>
                Create your first budget to start tracking your expenses.
              </p>
            </div>
          )}
        </div>
      </div>

      {deleteMutation.isError && (
        <div className="auth-error" role="alert">
          {getErrorMessage(deleteMutation.error)}
        </div>
      )}

      {/* Add / Edit Budget Form */}
      {showForm && (
        <div style={overlayStyle}>
          <div style={modalStyle}>
            <div style={modalHeaderStyle}>
              <h2>
                {editingBudget ? "Edit Budget" : "Add Budget"}
              </h2>

              <button
                type="button"
                onClick={closeForm}
                disabled={isSaving}
                style={closeButtonStyle}
              >
                <X size={22} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div style={{ display: "grid", gap: "18px" }}>
                {!editingBudget && (
                  <div>
                    <label htmlFor="budget-category">
                      Expense Category
                    </label>

                    <select
                      id="budget-category"
                      value={form.categoryId}
                      onChange={(event) =>
                        setForm({
                          ...form,
                          categoryId: event.target.value,
                        })
                      }
                      required
                      disabled={categoriesLoading}
                      style={inputStyle}
                    >
                      <option value="">
                        {categoriesLoading
                          ? "Loading categories..."
                          : "Select a category"}
                      </option>

                      {availableCategories.map((category) => (
                        <option
                          key={category.id}
                          value={category.id}
                        >
                          {category.name}
                        </option>
                      ))}
                    </select>

                    {!categoriesLoading &&
                      availableCategories.length === 0 && (
                        <p style={helperTextStyle}>
                          All expense categories already have a budget
                          for this month.
                        </p>
                      )}
                  </div>
                )}

                {editingBudget && (
                  <div>
                    <label>Category</label>
                    <input
                      value={
                        editingBudget.category?.name || ""
                      }
                      disabled
                      style={inputStyle}
                    />
                  </div>
                )}

                <div>
                  <label htmlFor="budget-amount">
                    Budget Amount ({currency})
                  </label>

                  <input
                    id="budget-amount"
                    type="number"
                    value={form.amount}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        amount: event.target.value,
                      })
                    }
                    placeholder="Enter budget amount"
                    min="0.01"
                    max="9999999999.99"
                    step="0.01"
                    required
                    style={inputStyle}
                  />
                </div>

                <div>
                  <label>Budget Month</label>
                  <input
                    value={`${monthNames[selectedMonth - 1]} ${selectedYear}`}
                    disabled
                    style={inputStyle}
                  />
                </div>
              </div>

              {formError && (
                <div
                  className="auth-error"
                  role="alert"
                  style={{ marginTop: "16px" }}
                >
                  {formError}
                </div>
              )}

              <div style={formActionsStyle}>
                <button
                  type="button"
                  onClick={closeForm}
                  disabled={isSaving}
                  style={cancelButtonStyle}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="add-transaction-btn"
                  disabled={isSaving || categoriesLoading}
                >
                  {isSaving
                    ? "Saving..."
                    : editingBudget
                      ? "Update Budget"
                      : "Save Budget"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

const selectorStyle: React.CSSProperties = {
  padding: "8px 12px",
  border: "1px solid #cbd5e1",
  borderRadius: "7px",
  background: "white",
  color: "#1e293b",
  fontSize: "14px",
};

const overlayStyle: React.CSSProperties = {
  position: "fixed",
  inset: 0,
  background: "rgba(15, 23, 42, 0.55)",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  padding: "20px",
  zIndex: 1000,
  overflowY: "auto",
};

const modalStyle: React.CSSProperties = {
  background: "white",
  borderRadius: "12px",
  padding: "28px",
  width: "100%",
  maxWidth: "480px",
  maxHeight: "90vh",
  overflowY: "auto",
  boxShadow: "0 20px 50px rgba(0,0,0,0.2)",
};

const modalHeaderStyle: React.CSSProperties = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  marginBottom: "24px",
};

const closeButtonStyle: React.CSSProperties = {
  border: "none",
  background: "transparent",
  cursor: "pointer",
};

const inputStyle: React.CSSProperties = {
  display: "block",
  width: "100%",
  marginTop: "7px",
  padding: "11px 12px",
  border: "1px solid #cbd5e1",
  borderRadius: "7px",
  fontSize: "14px",
  fontFamily: "inherit",
  background: "white",
  color: "#1e293b",
};

const helperTextStyle: React.CSSProperties = {
  marginTop: "7px",
  fontSize: "13px",
  color: "#64748b",
};

const formActionsStyle: React.CSSProperties = {
  display: "flex",
  justifyContent: "flex-end",
  gap: "12px",
  marginTop: "24px",
};

const cancelButtonStyle: React.CSSProperties = {
  padding: "11px 18px",
  border: "1px solid #cbd5e1",
  borderRadius: "7px",
  background: "white",
  color: "#334155",
  fontSize: "14px",
  cursor: "pointer",
};

export default Budgets;