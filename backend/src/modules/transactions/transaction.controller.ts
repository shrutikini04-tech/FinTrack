import type { Request, Response } from "express";

import type { AuthenticatedRequest } from "../../middlewares/auth.middleware.js";

import {
  createTransaction,
  getTransactions,
  getTransactionById,
  updateTransaction,
  deleteTransaction,
} from "./transaction.service.js";

import {
  createTransactionSchema,
  updateTransactionSchema,
} from "./transaction.validation.js";

// Safely extract and validate transaction ID
const getTransactionId = (req: Request): string | null => {
  const transactionId = req.params.transactionId;

  if (typeof transactionId !== "string") {
    return null;
  }

  const uuidRegex =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

  return uuidRegex.test(transactionId) ? transactionId : null;
};

// Create transaction
export const createTransactionController = async (
  req: Request,
  res: Response
) => {
  try {
    const userId = (req as AuthenticatedRequest).userId;

    const validation = createTransactionSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Validation failed.",
        errors: validation.error.issues,
      });
    }

    const transaction = await createTransaction(userId, validation.data);

    return res.status(201).json({
      success: true,
      message: "Transaction created successfully.",
      transaction,
    });
  } catch (error) {
    console.error("Create transaction error:", error);

    if (
      error instanceof Error &&
      error.message.startsWith("Invalid category.")
    ) {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to create transaction.",
    });
  }
};

// Get all transactions
export const getTransactionsController = async (
  req: Request,
  res: Response
) => {
  try {
    const userId = (req as AuthenticatedRequest).userId;

    const transactions = await getTransactions(userId);

    return res.status(200).json({
      success: true,
      message: "Transactions retrieved successfully.",
      count: transactions.length,
      transactions,
    });
  } catch (error) {
    console.error("Get transactions error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve transactions.",
    });
  }
};

// Get transaction by ID
export const getTransactionByIdController = async (
  req: Request,
  res: Response
) => {
  try {
    const userId = (req as AuthenticatedRequest).userId;
    const transactionId = getTransactionId(req);

    if (!transactionId) {
      return res.status(400).json({
        success: false,
        message: "Invalid transaction ID.",
      });
    }

    const transaction = await getTransactionById(userId, transactionId);

    if (!transaction) {
      return res.status(404).json({
        success: false,
        message: "Transaction not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Transaction retrieved successfully.",
      transaction,
    });
  } catch (error) {
    console.error("Get transaction error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve transaction.",
    });
  }
};

// Update transaction
export const updateTransactionController = async (
  req: Request,
  res: Response
) => {
  try {
    const userId = (req as AuthenticatedRequest).userId;
    const transactionId = getTransactionId(req);

    if (!transactionId) {
      return res.status(400).json({
        success: false,
        message: "Invalid transaction ID.",
      });
    }

    const validation = updateTransactionSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Validation failed.",
        errors: validation.error.issues,
      });
    }

    const transaction = await updateTransaction(
      userId,
      transactionId,
      validation.data
    );

    if (!transaction) {
      return res.status(404).json({
        success: false,
        message: "Transaction not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Transaction updated successfully.",
      transaction,
    });
  } catch (error) {
    console.error("Update transaction error:", error);

    if (
      error instanceof Error &&
      error.message.startsWith("Invalid category.")
    ) {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to update transaction.",
    });
  }
};

// Delete transaction
export const deleteTransactionController = async (
  req: Request,
  res: Response
) => {
  try {
    const userId = (req as AuthenticatedRequest).userId;
    const transactionId = getTransactionId(req);

    if (!transactionId) {
      return res.status(400).json({
        success: false,
        message: "Invalid transaction ID.",
      });
    }

    const transaction = await deleteTransaction(userId, transactionId);

    if (!transaction) {
      return res.status(404).json({
        success: false,
        message: "Transaction not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Transaction deleted successfully.",
    });
  } catch (error) {
    console.error("Delete transaction error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to delete transaction.",
    });
  }
};