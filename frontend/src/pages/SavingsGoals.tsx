import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import {
  Target,
  Plus,
  Pencil,
  Trash2,
  X,
  PiggyBank,
  TrendingUp,
  CheckCircle2,
  CalendarDays,

  RefreshCw,

} from "lucide-react";

import api from "../services/api";
import { useAuth } from "../contexts/AuthContext";

interface SavingsGoal {
  id: string;
  title: string;
  description?: string | null;
  targetAmount: number | string;
  savedAmount: number | string;
  deadline?: string | null;
  completed: boolean;
  createdAt?: string;
}

interface SavingsGoalsResponse {
  success: boolean;
  message: string;
  count?: number;
  savingsGoals: SavingsGoal[];
}

interface SavingsGoalResponse {
  success: boolean;
  message: string;
  savingsGoal: SavingsGoal;
}

interface GoalForm {
  title: string;
  description: string;
  targetAmount: string;
  deadline: string;
}

interface AddSavingsForm {
  amount: string;
}

function SavingsGoals() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const currency = user?.currency || "INR";

  const [showForm, setShowForm] = useState(false);
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | null>(null);
  const [showAddSavings, setShowAddSavings] = useState(false);
  const [selectedGoal, setSelectedGoal] = useState<SavingsGoal | null>(null);

  const [form, setForm] = useState<GoalForm>({
    title: "",
    description: "",
    targetAmount: "",
    deadline: "",
  });

  const [savingsForm, setSavingsForm] = useState<AddSavingsForm>({
    amount: "",
  });

  const [formError, setFormError] = useState("");
  const [savingsError, setSavingsError] = useState("");

  // Fetch savings goals
  const {
    data: goals = [],
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ["savings-goals"],
    queryFn: async () => {
      const response = await api.get<SavingsGoalsResponse>(
        "/savings-goals"
      );

      return response.data.savingsGoals;
    },
  });

  // Error message helper
  const getErrorMessage = (error: unknown) => {
    if (axios.isAxiosError(error)) {
      const validationMessage =
        error.response?.data?.errors?.[0]?.message;

      return (
        validationMessage ||
        error.response?.data?.message ||
        "Something went wrong. Please try again."
      );
    }

    return "Something went wrong. Please try again.";
  };

  // Refresh related data after changes
  const refreshGoals = async () => {
    await queryClient.invalidateQueries({
      queryKey: ["savings-goals"],
    });

    await queryClient.invalidateQueries({
      queryKey: ["dashboard"],
    });
  };

  // Create savings goal
  const createMutation = useMutation({
    mutationFn: async (data: GoalForm) => {
      const response = await api.post<SavingsGoalResponse>(
        "/savings-goals",
        {
          title: data.title.trim(),
          description: data.description.trim() || null,
          targetAmount: Number(data.targetAmount),
          deadline: data.deadline
            ? new Date(`${data.deadline}T00:00:00.000Z`).toISOString()
            : null,
        }
      );

      return response.data;
    },
    onSuccess: async () => {
      await refreshGoals();
      closeForm();
    },
    onError: (error) => {
      setFormError(getErrorMessage(error));
    },
  });

  // Update savings goal
  const updateMutation = useMutation({
    mutationFn: async ({
      goalId,
      data,
    }: {
      goalId: string;
      data: GoalForm;
    }) => {
      const response = await api.patch<SavingsGoalResponse>(
        `/savings-goals/${goalId}`,
        {
          title: data.title.trim(),
          description: data.description.trim() || null,
          targetAmount: Number(data.targetAmount),
          deadline: data.deadline
            ? new Date(`${data.deadline}T00:00:00.000Z`).toISOString()
            : null,
        }
      );

      return response.data;
    },
    onSuccess: async () => {
      await refreshGoals();
      closeForm();
    },
    onError: (error) => {
      setFormError(getErrorMessage(error));
    },
  });

  // Add savings
  const addSavingsMutation = useMutation({
    mutationFn: async ({
      goalId,
      amount,
    }: {
      goalId: string;
      amount: number;
    }) => {
      const response = await api.post<SavingsGoalResponse>(
        `/savings-goals/${goalId}/add`,
        { amount }
      );

      return response.data;
    },
    onSuccess: async () => {
      await refreshGoals();
      closeAddSavings();
    },
    onError: (error) => {
      setSavingsError(getErrorMessage(error));
    },
  });

  // Delete savings goal
  const deleteMutation = useMutation({
    mutationFn: async (goalId: string) => {
      await api.delete(`/savings-goals/${goalId}`);
    },
    onSuccess: async () => {
      await refreshGoals();
    },
  });

  // Close create/edit modal
  const closeForm = () => {
    setShowForm(false);
    setEditingGoal(null);
    setForm({
      title: "",
      description: "",
      targetAmount: "",
      deadline: "",
    });
    setFormError("");
  };

  // Open create modal
  const openAddForm = () => {
    setEditingGoal(null);
    setForm({
      title: "",
      description: "",
      targetAmount: "",
      deadline: "",
    });
    setFormError("");
    setShowForm(true);
  };

  // Open edit modal
  const openEditForm = (goal: SavingsGoal) => {
    setEditingGoal(goal);

    setForm({
      title: goal.title,
      description: goal.description || "",
      targetAmount: String(goal.targetAmount),
      deadline: goal.deadline
        ? new Date(goal.deadline).toISOString().slice(0, 10)
        : "",
    });

    setFormError("");
    setShowForm(true);
  };

  // Close add savings modal
  const closeAddSavings = () => {
    setShowAddSavings(false);
    setSelectedGoal(null);
    setSavingsForm({ amount: "" });
    setSavingsError("");
  };

  // Open add savings modal
  const openAddSavings = (goal: SavingsGoal) => {
    setSelectedGoal(goal);
    setSavingsForm({ amount: "" });
    setSavingsError("");
    setShowAddSavings(true);
  };

  // Submit create/edit form
  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError("");

    const title = form.title.trim();
    const amount = Number(form.targetAmount);

    if (title.length < 2 || title.length > 100) {
      setFormError("Title must contain between 2 and 100 characters.");
      return;
    }

    if (!Number.isFinite(amount) || amount <= 0 || amount > 9999999999.99) {
      setFormError("Please enter a valid target amount.");
      return;
    }

    if (Number(amount.toFixed(2)) !== amount) {
      setFormError("Amount can have a maximum of 2 decimal places.");
      return;
    }

    if (form.description.trim().length > 500) {
      setFormError("Description cannot exceed 500 characters.");
      return;
    }

    if (editingGoal) {
      updateMutation.mutate({
        goalId: editingGoal.id,
        data: form,
      });
    } else {
      createMutation.mutate(form);
    }
  };

  // Submit savings contribution
  const handleAddSavings = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSavingsError("");

    const amount = Number(savingsForm.amount);

    if (!Number.isFinite(amount) || amount <= 0 || amount > 9999999999.99) {
      setSavingsError("Please enter a valid savings amount.");
      return;
    }

    if (Number(amount.toFixed(2)) !== amount) {
      setSavingsError("Amount can have a maximum of 2 decimal places.");
      return;
    }

    if (selectedGoal) {
      addSavingsMutation.mutate({
        goalId: selectedGoal.id,
        amount,
      });
    }
  };

  // Delete goal
  const handleDelete = (goal: SavingsGoal) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${goal.title}"?`
    );

    if (confirmed) {
      deleteMutation.mutate(goal.id);
    }
  };

  // Currency formatting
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

  // Date formatting
  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  // Goal progress calculations
  const goalDetails = goals.map((goal) => {
    const targetAmount = Number(goal.targetAmount);
    const savedAmount = Number(goal.savedAmount);

    const remaining = Math.max(targetAmount - savedAmount, 0);

    const percentage =
      targetAmount > 0
        ? Math.min(Math.round((savedAmount / targetAmount) * 100), 100)
        : 0;

    return {
      ...goal,
      targetAmount,
      savedAmount,
      remaining,
      percentage,
    };
  });

  const totalGoals = goals.length;

  const completedGoals = goalDetails.filter(
    (goal) => goal.completed
  ).length;

  const activeGoals = totalGoals - completedGoals;

  const totalTarget = goalDetails.reduce(
    (total, goal) => total + goal.targetAmount,
    0
  );

  const totalSaved = goalDetails.reduce(
    (total, goal) => total + goal.savedAmount,
    0
  );

  const overallProgress =
    totalTarget > 0
      ? Math.min(Math.round((totalSaved / totalTarget) * 100), 100)
      : 0;

  const isSaving =
    createMutation.isPending || updateMutation.isPending;

  if (isLoading) {
    return (
      <div className="budgets-page">
        <div className="page-header">
          <div>
            <h1>Savings Goals</h1>
            <p>Loading your savings goals...</p>
          </div>
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="budgets-page">
        <div className="page-header">
          <div>
            <h1>Savings Goals</h1>
            <p>Unable to load your savings goals.</p>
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
    <div className="budgets-page">
      {/* Page Header */}
      <div className="page-header">
        <div>
          <h1>Savings Goals</h1>
          <p>Set financial goals and track your savings journey.</p>
        </div>

        <button className="add-transaction-btn" onClick={openAddForm}>
          <Plus size={18} />
          Create Goal
        </button>
      </div>

      {/* Overall Summary */}
      <div className="budget-summary">
        <div className="budget-summary-card">
          <div className="budget-card-icon blue">
            <Target size={22} />
          </div>

          <p>Total Goals</p>
          <h2>{totalGoals}</h2>
          <span>{activeGoals} active goals</span>
        </div>

        <div className="budget-summary-card">
          <div className="budget-card-icon green">
            <PiggyBank size={22} />
          </div>

          <p>Total Saved</p>
          <h2>{formatCurrency(totalSaved)}</h2>
          <span>Across all savings goals</span>
        </div>

        <div className="budget-summary-card">
          <div className="budget-card-icon red">
            <TrendingUp size={22} />
          </div>

          <p>Total Target</p>
          <h2>{formatCurrency(totalTarget)}</h2>
          <span>{completedGoals} goals completed</span>
        </div>
      </div>

      {/* Overall Progress */}
      <div className="category-budget-section">
        <div className="budget-section-header">
          <div>
            <h2>Overall Savings Progress</h2>
            <p>Your progress towards all financial goals.</p>
          </div>

          <span>{overallProgress}% completed</span>
        </div>

        <div className="budget-progress-track">
          <div
            className="budget-progress-fill"
            style={{
              width: `${overallProgress}%`,
              backgroundColor: "#16a34a",
            }}
          />
        </div>

        <div className="budget-progress-footer">
          <span>{formatCurrency(totalSaved)} saved</span>
          <span className="budget-remaining">
            {formatCurrency(Math.max(totalTarget - totalSaved, 0))} remaining
          </span>
        </div>
      </div>

      {/* Savings Goals */}
      <div className="category-budget-section">
        <div className="budget-section-header">
          <div>
            <h2>Your Savings Goals</h2>
            <p>Manage your goals and track your contributions.</p>
          </div>

          <span>{totalGoals} Goals</span>
        </div>

        <div className="budget-grid">
          {goalDetails.length > 0 ? (
            goalDetails.map((goal) => (
              <div className="category-budget-card" key={goal.id}>
                <div className="category-budget-top">
                  <div className="category-info">
                    <div
                      className="category-icon"
                      style={{
                        backgroundColor: goal.completed
                          ? "#dcfce7"
                          : "#dbeafe",
                        color: goal.completed ? "#16a34a" : "#2563eb",
                      }}
                    >
                      {goal.completed ? (
                        <CheckCircle2 size={22} />
                      ) : (
                        <Target size={22} />
                      )}
                    </div>

                    <div>
                      <h3>{goal.title}</h3>
                      <p>
                        {goal.completed ? "Goal completed" : "Savings goal"}
                      </p>
                    </div>
                  </div>

                  <div style={{ display: "flex", gap: "8px" }}>
                    <button
                      className="budget-more-btn"
                      title="Edit goal"
                      onClick={() => openEditForm(goal)}
                    >
                      <Pencil size={16} />
                    </button>

                    <button
                      className="budget-more-btn"
                      title="Delete goal"
                      onClick={() => handleDelete(goal)}
                      disabled={deleteMutation.isPending}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>

                {goal.description && (
                  <p
                    style={{
                      color: "#64748b",
                      fontSize: "13px",
                      lineHeight: 1.5,
                      margin: "12px 0",
                    }}
                  >
                    {goal.description}
                  </p>
                )}

                <div className="budget-amounts">
                  <div>
                    <span>Saved</span>
                    <h3>{formatCurrency(goal.savedAmount)}</h3>
                  </div>

                  <div className="budget-limit">
                    <span>Target</span>
                    <h3>{formatCurrency(goal.targetAmount)}</h3>
                  </div>
                </div>

                <div className="budget-progress-track">
                  <div
                    className="budget-progress-fill"
                    style={{
                      width: `${goal.percentage}%`,
                      backgroundColor: goal.completed ? "#16a34a" : "#2563eb",
                    }}
                  />
                </div>

                <div className="budget-progress-footer">
                  <span>{goal.percentage}% completed</span>

                  <span className="budget-remaining">
                    {goal.completed
                      ? "Target reached"
                      : `${formatCurrency(goal.remaining)} left`}
                  </span>
                </div>

                {goal.deadline && (
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "7px",
                      color: "#64748b",
                      fontSize: "13px",
                      marginTop: "14px",
                    }}
                  >
                    <CalendarDays size={16} />
                    Deadline: {formatDate(goal.deadline)}
                  </div>
                )}

                {!goal.completed && (
                  <button
                    type="button"
                    className="add-transaction-btn"
                    style={{
                      width: "100%",
                      justifyContent: "center",
                      marginTop: "18px",
                    }}
                    onClick={() => openAddSavings(goal)}
                  >
                    <Plus size={17} />
                    Add Savings
                  </button>
                )}
              </div>
            ))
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
              <Target size={38} style={{ marginBottom: "12px" }} />
              <h3>No savings goals yet</h3>
              <p style={{ marginTop: "8px" }}>
                Create your first savings goal and start building towards
                your financial future.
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

      {/* Create / Edit Goal Modal */}
      {showForm && (
        <div style={overlayStyle}>
          <div style={modalStyle}>
            <div style={modalHeaderStyle}>
              <h2>{editingGoal ? "Edit Savings Goal" : "Create Savings Goal"}</h2>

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
                <div>
                  <label htmlFor="goal-title">Goal Title</label>

                  <input
                    id="goal-title"
                    type="text"
                    value={form.title}
                    onChange={(event) =>
                      setForm({ ...form, title: event.target.value })
                    }
                    placeholder="e.g. Buy a new laptop"
                    minLength={2}
                    maxLength={100}
                    required
                    style={inputStyle}
                  />
                </div>

                <div>
                  <label htmlFor="goal-description">
                    Description (Optional)
                  </label>

                  <textarea
                    id="goal-description"
                    value={form.description}
                    onChange={(event) =>
                      setForm({ ...form, description: event.target.value })
                    }
                    placeholder="Describe your savings goal"
                    maxLength={500}
                    rows={3}
                    style={{
                      ...inputStyle,
                      resize: "vertical",
                    }}
                  />
                </div>

                <div>
                  <label htmlFor="goal-target">
                    Target Amount ({currency})
                  </label>

                  <input
                    id="goal-target"
                    type="number"
                    value={form.targetAmount}
                    onChange={(event) =>
                      setForm({ ...form, targetAmount: event.target.value })
                    }
                    placeholder="Enter target amount"
                    min="0.01"
                    max="9999999999.99"
                    step="0.01"
                    required
                    style={inputStyle}
                  />
                </div>

                <div>
                  <label htmlFor="goal-deadline">
                    Target Deadline (Optional)
                  </label>

                  <input
                    id="goal-deadline"
                    type="date"
                    value={form.deadline}
                    onChange={(event) =>
                      setForm({ ...form, deadline: event.target.value })
                    }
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
                  disabled={isSaving}
                >
                  {isSaving
                    ? "Saving..."
                    : editingGoal
                      ? "Update Goal"
                      : "Create Goal"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Savings Modal */}
      {showAddSavings && selectedGoal && (
        <div style={overlayStyle}>
          <div style={modalStyle}>
            <div style={modalHeaderStyle}>
              <h2>Add Savings</h2>

              <button
                type="button"
                onClick={closeAddSavings}
                disabled={addSavingsMutation.isPending}
                style={closeButtonStyle}
              >
                <X size={22} />
              </button>
            </div>

            <div
              style={{
                padding: "14px",
                background: "#eff6ff",
                borderRadius: "8px",
                marginBottom: "20px",
              }}
            >
              <h3 style={{ fontSize: "15px", marginBottom: "8px" }}>
                {selectedGoal.title}
              </h3>

              <p style={{ fontSize: "13px", color: "#64748b" }}>
                Current savings:{" "}
                {formatCurrency(Number(selectedGoal.savedAmount))}
              </p>

              <p style={{ fontSize: "13px", color: "#64748b", marginTop: "5px" }}>
                Target: {formatCurrency(Number(selectedGoal.targetAmount))}
              </p>
            </div>

            <form onSubmit={handleAddSavings}>
              <div>
                <label htmlFor="savings-amount">
                  Contribution Amount ({currency})
                </label>

                <input
                  id="savings-amount"
                  type="number"
                  value={savingsForm.amount}
                  onChange={(event) =>
                    setSavingsForm({ amount: event.target.value })
                  }
                  placeholder="Enter amount to save"
                  min="0.01"
                  max="9999999999.99"
                  step="0.01"
                  required
                  style={inputStyle}
                />
              </div>

              {savingsError && (
                <div
                  className="auth-error"
                  role="alert"
                  style={{ marginTop: "16px" }}
                >
                  {savingsError}
                </div>
              )}

              <div style={formActionsStyle}>
                <button
                  type="button"
                  onClick={closeAddSavings}
                  disabled={addSavingsMutation.isPending}
                  style={cancelButtonStyle}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="add-transaction-btn"
                  disabled={addSavingsMutation.isPending}
                >
                  {addSavingsMutation.isPending
                    ? "Adding..."
                    : "Add Savings"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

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

export default SavingsGoals;