import { Router } from "express";

import { authenticate } from "../../middlewares/auth.middleware.js";

import {
  createTransactionController,
  getTransactionsController,
  getTransactionByIdController,
  updateTransactionController,
  deleteTransactionController,
} from "./transaction.controller.js";

const router = Router();

// Protect all transaction routes
router.use(authenticate);

// Create a transaction
router.post("/", createTransactionController);

// Get all transactions
router.get("/", getTransactionsController);

// Get a single transaction
router.get("/:transactionId", getTransactionByIdController);

// Update a transaction
router.patch("/:transactionId", updateTransactionController);

// Delete a transaction
router.delete("/:transactionId", deleteTransactionController);

export default router;