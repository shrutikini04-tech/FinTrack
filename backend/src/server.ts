import "dotenv/config";

import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";

import { prisma } from "./config/prisma.js";

import authRoutes from "./modules/auth/auth.routes.js";
import categoryRoutes from "./modules/categories/category.routes.js";
import transactionRoutes from "./modules/transactions/transaction.routes.js";
import budgetRoutes from "./modules/budgets/budget.routes.js";
import savingsGoalRoutes from "./modules/savings-goals/savings-goal.routes.js";
import dashboardRoutes from "./modules/dashboard/dashboard.routes.js";
import currencyRoutes from "./modules/currency/currency.routes.js";
import notificationRoutes from "./modules/notifications/notification.routes.js";
import { csrfProtection } from "./middlewares/csrf.middleware.js";

import {
  notFoundHandler,
  errorHandler,
} from "./middlewares/error.middleware.js";

const app = express();

app.set("trust proxy", 1);

const PORT = Number(process.env.PORT) || 5000;

// Security middleware
app.use(helmet());

// CORS configuration
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    credentials: true,
  })
);

// Request body parsing
app.use(express.json({ limit: "10kb" }));

// Cookie parsing
app.use(cookieParser());

// CSRF protection
app.use(csrfProtection);

// Authentication routes
app.use("/api/auth", authRoutes);

// Category routes
app.use("/api/categories", categoryRoutes);

// Transaction routes
app.use("/api/transactions", transactionRoutes);

// Budgets routes
app.use("/api/budgets", budgetRoutes);

// Savings Goal routes
app.use("/api/savings-goals", savingsGoalRoutes);

// Dashboard routes
app.use("/api/dashboard", dashboardRoutes);

// Currency routes
app.use("/api/currency", currencyRoutes);

// Notification routes
app.use("/api/notifications", notificationRoutes);

// Health check route
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "FinTrack API is running successfully!",
    timestamp: new Date().toISOString(),
  });
});

// Root route
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Welcome to FinTrack API",
  });
});

// Handle unknown routes
app.use(notFoundHandler);

// Centralized error handler (must be last)
app.use(errorHandler);

// Start server after database connection
async function startServer() {
  try {
    await prisma.$connect();

    console.log("Successfully connected to Supabase PostgreSQL!");

    app.listen(PORT, () => {
      console.log(`FinTrack server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Database connection failed:", error);

    await prisma.$disconnect();

    process.exit(1);
  }
}

// Graceful shutdown
process.on("SIGINT", async () => {
  console.log("Shutting down FinTrack server...");

  await prisma.$disconnect();

  process.exit(0);
});

process.on("SIGTERM", async () => {
  console.log("Shutting down FinTrack server...");

  await prisma.$disconnect();

  process.exit(0);
});

startServer();