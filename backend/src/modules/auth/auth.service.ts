import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

import { prisma } from "../../config/prisma.js";
import { TransactionType } from "../../generated/prisma/client.js";

import type {
  RegisterInput,
  LoginInput,
  UpdateProfileInput,
} from "./auth.validation.js";

// JWT configuration
const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
  throw new Error("JWT_SECRET is not defined in environment variables.");
}

// Default categories for new users
const defaultCategories = [
  // Expense categories
  {
    name: "Food",
    type: TransactionType.EXPENSE,
    color: "#F97316",
    icon: "Utensils",
  },
  {
    name: "Shopping",
    type: TransactionType.EXPENSE,
    color: "#EC4899",
    icon: "ShoppingBag",
  },
  {
    name: "Travel",
    type: TransactionType.EXPENSE,
    color: "#3B82F6",
    icon: "Plane",
  },
  {
    name: "Education",
    type: TransactionType.EXPENSE,
    color: "#8B5CF6",
    icon: "GraduationCap",
  },
  {
    name: "Bills",
    type: TransactionType.EXPENSE,
    color: "#EF4444",
    icon: "Receipt",
  },
  {
    name: "Healthcare",
    type: TransactionType.EXPENSE,
    color: "#10B981",
    icon: "HeartPulse",
  },
  {
    name: "Entertainment",
    type: TransactionType.EXPENSE,
    color: "#A855F7",
    icon: "Gamepad2",
  },
  {
    name: "Other Expense",
    type: TransactionType.EXPENSE,
    color: "#64748B",
    icon: "CircleEllipsis",
  },

  // Income categories
  {
    name: "Salary",
    type: TransactionType.INCOME,
    color: "#22C55E",
    icon: "Briefcase",
  },
  {
    name: "Freelance",
    type: TransactionType.INCOME,
    color: "#06B6D4",
    icon: "Laptop",
  },
  {
    name: "Business",
    type: TransactionType.INCOME,
    color: "#EAB308",
    icon: "Building2",
  },
  {
    name: "Other Income",
    type: TransactionType.INCOME,
    color: "#14B8A6",
    icon: "Wallet",
  },
];

// Register a new user
export const registerUser = async (data: RegisterInput) => {
  const existingUser = await prisma.user.findUnique({
    where: {
      email: data.email,
    },
  });

  if (existingUser) {
    throw new Error("An account with this email already exists.");
  }

  const passwordHash = await bcrypt.hash(data.password, 12);

  // Create user and default categories in one transaction
  const user = await prisma.$transaction(async (tx) => {
    const newUser = await tx.user.create({
      data: {
        name: data.name,
        email: data.email,
        passwordHash,
      },
      select: {
        id: true,
        name: true,
        email: true,
        currency: true,
        createdAt: true,
      },
    });

    await tx.category.createMany({
      data: defaultCategories.map((category) => ({
        ...category,
        userId: newUser.id,
      })),
    });

    return newUser;
  });

  return user;
};

// Login an existing user
export const loginUser = async (data: LoginInput) => {
  const user = await prisma.user.findUnique({
    where: {
      email: data.email,
    },
  });

  if (!user) {
    throw new Error("Invalid email or password.");
  }

  const isPasswordValid = await bcrypt.compare(
    data.password,
    user.passwordHash
  );

  if (!isPasswordValid) {
    throw new Error("Invalid email or password.");
  }

  const token = jwt.sign(
    {
      sub: user.id,
    },
    JWT_SECRET,
    {
      algorithm: "HS256",
      expiresIn: "15m",
    }
  );

  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      currency: user.currency,
      createdAt: user.createdAt,
    },
  };
};

// Update logged-in user's profile
export const updateUserProfile = async (
  userId: string,
  data: UpdateProfileInput
) => {
  // Check whether the requested email belongs to another user.
  if (data.email) {
    const existingUser = await prisma.user.findUnique({
      where: {
        email: data.email,
      },
    });

    if (existingUser && existingUser.id !== userId) {
      throw new Error("An account with this email already exists.");
    }
  }

  // Update user information in the database.
  const updatedUser = await prisma.user.update({
    where: {
      id: userId,
    },
    data: {
      ...(data.name !== undefined && { name: data.name }),
      ...(data.email !== undefined && { email: data.email }),
      ...(data.currency !== undefined && { currency: data.currency }),
    },
    select: {
      id: true,
      name: true,
      email: true,
      currency: true,
      createdAt: true,
    },
  });

  return updatedUser;
};