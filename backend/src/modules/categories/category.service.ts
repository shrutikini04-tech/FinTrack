import { prisma } from "../../config/prisma.js";
import type {
  CreateCategoryInput,
  UpdateCategoryInput,
} from "./category.validation.js";

// Create a new category
export const createCategory = async (
  userId: string,
  data: CreateCategoryInput
) => {
  const category = await prisma.category.create({
    data: {
      name: data.name,
      type: data.type,
      color: data.color,
      icon: data.icon,
      userId,
    },
  });

  return category;
};

// Get all categories belonging to a user
export const getCategories = async (userId: string) => {
  const categories = await prisma.category.findMany({
    where: {
      userId,
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  return categories;
};

// Get a single category belonging to a user
export const getCategoryById = async (
  userId: string,
  categoryId: string
) => {
  return prisma.category.findFirst({
    where: {
      id: categoryId,
      userId,
    },
  });
};

// Update a category
export const updateCategory = async (
  userId: string,
  categoryId: string,
  data: UpdateCategoryInput
) => {
  const result = await prisma.category.updateMany({
    where: {
      id: categoryId,
      userId,
    },
    data,
  });

  if (result.count === 0) {
    return null;
  }

  const updatedCategory = await prisma.category.findFirst({
    where: {
      id: categoryId,
      userId,
    },
  });

  return updatedCategory;
};

// Delete a category
export const deleteCategory = async (
  userId: string,
  categoryId: string
) => {
  const existingCategory = await prisma.category.findFirst({
    where: {
      id: categoryId,
      userId,
    },
  });

  if (!existingCategory) {
    return null;
  }

  const result = await prisma.category.deleteMany({
    where: {
      id: categoryId,
      userId,
    },
  });

  if (result.count === 0) {
    return null;
  }

  return existingCategory;
};