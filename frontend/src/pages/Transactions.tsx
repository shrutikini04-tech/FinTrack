import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import {
  Search,
  Plus,
  ArrowDownRight,
  ArrowUpRight,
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
}

interface Transaction {
  id: string;
  title: string;
  description?: string | null;
  amount: number | string;
  type: "INCOME" | "EXPENSE";
  date: string;
  currency: string;
  categoryId: string;
  category?: Category | null;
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

interface TransactionResponse {
  success: boolean;
  message: string;
  transaction: Transaction;
}

interface TransactionForm {
  title: string;
  description: string;
  amount: string;
  type: "INCOME" | "EXPENSE";
  date: string;
  currency: string;
  categoryId: string;
}

const getInitialForm = (currency: string): TransactionForm => ({
  title: "",
  description: "",
  amount: "",
  type: "EXPENSE",
  date: new Date().toISOString().slice(0, 16),
  currency,
  categoryId: "",
});

function Transactions() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const currency = user?.currency || "INR";

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [editingTransaction, setEditingTransaction] =
    useState<Transaction | null>(null);
  const [form, setForm] = useState<TransactionForm>(
    getInitialForm(currency)
  );
  const [formError, setFormError] = useState("");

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

  // Create transaction
  const createMutation = useMutation({
    mutationFn: async (data: TransactionForm) => {
      const response = await api.post<TransactionResponse>(
        "/transactions",
        {
          title: data.title.trim(),
          description: data.description.trim() || null,
          amount: Number(data.amount),
          type: data.type,
          date: new Date(data.date).toISOString(),
          currency: data.currency,
          categoryId: data.categoryId,
        }
      );

      return response.data;
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["transactions"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["dashboard"],
        }),
      ]);

      closeForm();
    },
    onError: (error) => {
      setFormError(getErrorMessage(error));
    },
  });

  // Update transaction
  const updateMutation = useMutation({
    mutationFn: async ({
      transactionId,
      data,
    }: {
      transactionId: string;
      data: TransactionForm;
    }) => {
      const response = await api.patch<TransactionResponse>(
        `/transactions/${transactionId}`,
        {
          title: data.title.trim(),
          description: data.description.trim() || null,
          amount: Number(data.amount),
          type: data.type,
          date: new Date(data.date).toISOString(),
          currency: data.currency,
          categoryId: data.categoryId,
        }
      );

      return response.data;
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["transactions"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["dashboard"],
        }),
      ]);

      closeForm();
    },
    onError: (error) => {
      setFormError(getErrorMessage(error));
    },
  });

  // Delete transaction
  const deleteMutation = useMutation({
    mutationFn: async (transactionId: string) => {
      await api.delete(`/transactions/${transactionId}`);
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["transactions"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["dashboard"],
        }),
      ]);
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

  const formatCurrency = (
    amount: number,
    currencyCode: string
  ) => {
    try {
      return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: currencyCode,
        maximumFractionDigits: 2,
      }).format(amount);
    } catch {
      return `${currencyCode} ${amount.toLocaleString("en-IN")}`;
    }
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingTransaction(null);
    setForm(getInitialForm(currency));
    setFormError("");
  };

  const openAddForm = () => {
    setEditingTransaction(null);
    setForm(getInitialForm(currency));
    setFormError("");
    setShowForm(true);
  };

  const openEditForm = (transaction: Transaction) => {
    setEditingTransaction(transaction);

    setForm({
      title: transaction.title,
      description: transaction.description || "",
      amount: String(transaction.amount),
      type: transaction.type,
      date: new Date(transaction.date)
        .toISOString()
        .slice(0, 16),
      currency: transaction.currency,
      categoryId: transaction.categoryId,
    });

    setFormError("");
    setShowForm(true);
  };

  const handleFormSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError("");

    if (!form.categoryId) {
      setFormError("Please select a category.");
      return;
    }

    if (!Number.isFinite(Number(form.amount)) || Number(form.amount) <= 0) {
      setFormError("Please enter a valid amount greater than zero.");
      return;
    }

    if (!form.date || Number.isNaN(new Date(form.date).getTime())) {
      setFormError("Please select a valid transaction date.");
      return;
    }

    if (editingTransaction) {
      updateMutation.mutate({
        transactionId: editingTransaction.id,
        data: form,
      });
    } else {
      createMutation.mutate(form);
    }
  };

  const handleDelete = (transaction: Transaction) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${transaction.title}"?`
    );

    if (confirmed) {
      deleteMutation.mutate(transaction.id);
    }
  };

  // Show categories matching selected transaction type
  const availableCategories = categories.filter(
    (category) => category.type === form.type
  );

  // Filter transactions
  const filteredTransactions = transactions.filter(
    (transaction) => {
      const categoryName = transaction.category?.name || "";

      const matchesSearch =
        transaction.title
          .toLowerCase()
          .includes(search.toLowerCase()) ||
        categoryName
          .toLowerCase()
          .includes(search.toLowerCase());

      const matchesFilter =
        filter === "All" ||
        transaction.type === filter.toUpperCase();

      return matchesSearch && matchesFilter;
    }
  );

  // Calculate totals using transactions in the user's currency
  const currencyTransactions = transactions.filter(
    (transaction) => transaction.currency === currency
  );

  const totalIncome = currencyTransactions
    .filter((item) => item.type === "INCOME")
    .reduce((total, item) => total + Number(item.amount), 0);

  const totalExpenses = currencyTransactions
    .filter((item) => item.type === "EXPENSE")
    .reduce((total, item) => total + Number(item.amount), 0);

  const isSaving =
    createMutation.isPending || updateMutation.isPending;

  if (isLoading) {
    return (
      <div className="transactions-page">
        <div className="page-header">
          <div>
            <h1>Transactions</h1>
            <p>Loading your transactions...</p>
          </div>
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="transactions-page">
        <div className="page-header">
          <div>
            <h1>Transactions</h1>
            <p>Unable to load your transactions.</p>
          </div>
        </div>

        <div className="auth-error" role="alert">
          {getErrorMessage(error)}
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

  return (
    <div className="transactions-page">
      <div className="page-header">
        <div>
          <h1>Transactions</h1>
          <p>Track and manage all your income and expenses.</p>
        </div>

        <button
          className="add-transaction-btn"
          onClick={openAddForm}
        >
          <Plus size={18} />
          Add Transaction
        </button>
      </div>

      {/* Transaction Summary */}
      <div className="transaction-summary">
        <div className="transaction-summary-card">
          <p>Total Income</p>
          <h2 className="income-text">
            {formatCurrency(totalIncome, currency)}
          </h2>
        </div>

        <div className="transaction-summary-card">
          <p>Total Expenses</p>
          <h2 className="expense-text">
            {formatCurrency(totalExpenses, currency)}
          </h2>
        </div>

        <div className="transaction-summary-card">
          <p>Net Balance</p>
          <h2>
            {formatCurrency(totalIncome - totalExpenses, currency)}
          </h2>
        </div>
      </div>

      {/* Transaction List */}
      <div className="transaction-list-card">
        <div className="transaction-list-header">
          <h2>All Transactions</h2>
          <span>{filteredTransactions.length} transactions</span>
        </div>

        <div className="transaction-controls">
          <div className="transaction-search">
            <Search size={19} />

            <input
              type="text"
              placeholder="Search transactions..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <select
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
          >
            <option value="All">All Transactions</option>
            <option value="Income">Income</option>
            <option value="Expense">Expenses</option>
          </select>
        </div>

        <div className="transactions-table">
          <table>
            <thead>
              <tr>
                <th>Transaction</th>
                <th>Category</th>
                <th>Date</th>
                <th>Amount</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {filteredTransactions.length > 0 ? (
                filteredTransactions.map((transaction) => {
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
                          isIncome
                            ? "income-amount"
                            : "expense-amount"
                        }
                      >
                        {isIncome ? "+" : "-"}
                        {formatCurrency(
                          Number(transaction.amount),
                          transaction.currency
                        )}
                      </td>

                      <td>
                        <div className="transaction-actions">
                          <button
                            type="button"
                            title="Edit"
                            onClick={() => openEditForm(transaction)}
                          >
                            <Pencil size={17} />
                          </button>

                          <button
                            type="button"
                            title="Delete"
                            onClick={() => handleDelete(transaction)}
                            disabled={deleteMutation.isPending}
                          >
                            <Trash2 size={17} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={5} className="no-transactions">
                    {search || filter !== "All"
                      ? "No transactions found."
                      : "No transactions yet. Add your first transaction!"}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {deleteMutation.isError && (
          <div className="auth-error" role="alert">
            {getErrorMessage(deleteMutation.error)}
          </div>
        )}
      </div>

      {/* Add / Edit Transaction Form */}
      {showForm && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.55)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
            zIndex: 1000,
            overflowY: "auto",
          }}
        >
          <div
            style={{
              background: "white",
              borderRadius: "12px",
              padding: "28px",
              width: "100%",
              maxWidth: "520px",
              maxHeight: "90vh",
              overflowY: "auto",
              boxShadow: "0 20px 50px rgba(0,0,0,0.2)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "24px",
              }}
            >
              <h2>
                {editingTransaction
                  ? "Edit Transaction"
                  : "Add Transaction"}
              </h2>

              <button
                type="button"
                onClick={closeForm}
                disabled={isSaving}
                style={{
                  border: "none",
                  background: "transparent",
                  cursor: "pointer",
                }}
              >
                <X size={22} />
              </button>
            </div>

            <form onSubmit={handleFormSubmit}>
              <div style={{ display: "grid", gap: "16px" }}>
                <div>
                  <label htmlFor="transaction-type">
                    Transaction Type
                  </label>

                  <select
                    id="transaction-type"
                    value={form.type}
                    onChange={(event) => {
                      setForm({
                        ...form,
                        type: event.target.value as
                          | "INCOME"
                          | "EXPENSE",
                        categoryId: "",
                      });
                    }}
                    required
                    style={formControlStyle}
                  >
                    <option value="EXPENSE">Expense</option>
                    <option value="INCOME">Income</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="transaction-title">
                    Transaction Title
                  </label>

                  <input
                    id="transaction-title"
                    type="text"
                    placeholder="e.g. Grocery Shopping"
                    value={form.title}
                    onChange={(event) =>
                      setForm({ ...form, title: event.target.value })
                    }
                    minLength={2}
                    maxLength={100}
                    required
                    style={formControlStyle}
                  />
                </div>

                <div>
                  <label htmlFor="transaction-amount">
                    Amount
                  </label>

                  <input
                    id="transaction-amount"
                    type="number"
                    placeholder="Enter amount"
                    value={form.amount}
                    onChange={(event) =>
                      setForm({ ...form, amount: event.target.value })
                    }
                    min="0.01"
                    max="9999999999.99"
                    step="0.01"
                    required
                    style={formControlStyle}
                  />
                </div>

                <div>
                  <label htmlFor="transaction-category">
                    Category
                  </label>

                  <select
                    id="transaction-category"
                    value={form.categoryId}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        categoryId: event.target.value,
                      })
                    }
                    required
                    disabled={categoriesLoading}
                    style={formControlStyle}
                  >
                    <option value="">
                      {categoriesLoading
                        ? "Loading categories..."
                        : "Select a category"}
                    </option>

                    {availableCategories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </select>

                  {!categoriesLoading &&
                    availableCategories.length === 0 && (
                      <p style={{ marginTop: "7px", fontSize: "13px" }}>
                        No {form.type.toLowerCase()} categories found.
                        Create a category before adding this transaction.
                      </p>
                    )}
                </div>

                <div>
                  <label htmlFor="transaction-date">
                    Date
                  </label>

                  <input
                    id="transaction-date"
                    type="datetime-local"
                    value={form.date}
                    onChange={(event) =>
                      setForm({ ...form, date: event.target.value })
                    }
                    required
                    style={formControlStyle}
                  />
                </div>

                <div>
                  <label htmlFor="transaction-currency">
                    Currency
                  </label>

                  <select
                    id="transaction-currency"
                    value={form.currency}
                    onChange={(event) =>
                      setForm({ ...form, currency: event.target.value })
                    }
                    required
                    style={formControlStyle}
                  >
                    <option value="INR">INR - Indian Rupee</option>
                    <option value="USD">USD - US Dollar</option>
                    <option value="EUR">EUR - Euro</option>
                    <option value="GBP">GBP - British Pound</option>
                    <option value="AUD">AUD - Australian Dollar</option>
                    <option value="CAD">CAD - Canadian Dollar</option>
                    <option value="JPY">JPY - Japanese Yen</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="transaction-description">
                    Description (Optional)
                  </label>

                  <textarea
                    id="transaction-description"
                    placeholder="Add some details..."
                    value={form.description}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        description: event.target.value,
                      })
                    }
                    maxLength={500}
                    rows={3}
                    style={{
                      ...formControlStyle,
                      resize: "vertical",
                    }}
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

              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: "12px",
                  marginTop: "24px",
                }}
              >
                <button
                  type="button"
                  onClick={closeForm}
                  disabled={isSaving}
                  style={secondaryButtonStyle}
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
                    : editingTransaction
                      ? "Update Transaction"
                      : "Save Transaction"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

const formControlStyle: React.CSSProperties = {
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

const secondaryButtonStyle: React.CSSProperties = {
  padding: "11px 18px",
  border: "1px solid #cbd5e1",
  borderRadius: "7px",
  background: "white",
  color: "#334155",
  fontSize: "14px",
  cursor: "pointer",
};

export default Transactions;