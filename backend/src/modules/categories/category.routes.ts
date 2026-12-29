import { Router } from "express";

import { authenticate } from "../../middlewares/auth.middleware.js";

import {
  createCategoryController,
  getCategoriesController,
  getCategoryByIdController,
  updateCategoryController,
  deleteCategoryController,
} from "./category.controller.js";

const router = Router();

// Protect all category routes
router.use(authenticate);

// Create a category
router.post("/", createCategoryController);

// Get all categories
router.get("/", getCategoriesController);

// Get a single category
router.get("/:categoryId", getCategoryByIdController);

// Update a category
router.patch("/:categoryId", updateCategoryController);

// Delete a category
router.delete("/:categoryId", deleteCategoryController);

export default router;
