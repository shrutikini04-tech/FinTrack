import { Router } from "express";

import {
  register,
  login,
  logout,
  getMe,
  updateProfile,
} from "./auth.controller.js";

import { authenticate } from "../../middlewares/auth.middleware.js";

import {
  loginLimiter,
  registerLimiter,
} from "../../middlewares/rate-limit.middleware.js";

const router = Router();

// User registration (maximum 5 attempts per hour)
router.post("/register", registerLimiter, register);

// User login (maximum 10 attempts per 15 minutes)
router.post("/login", loginLimiter, login);

// User logout
router.post("/logout", logout);

// Get currently logged-in user
router.get("/me", authenticate, getMe);

// Update currently logged-in user's profile
router.patch("/profile", authenticate, updateProfile);

export default router;