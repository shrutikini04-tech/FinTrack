import { Router } from "express";

import { authenticate } from "../../middlewares/auth.middleware.js";

import { getDashboardController } from "./dashboard.controller.js";

const router = Router();

// Protect Dashboard Route
router.use(authenticate);

// Get Dashboard Data
router.get("/", getDashboardController);

export default router;