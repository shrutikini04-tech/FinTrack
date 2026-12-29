import type { Request, Response } from "express";

import type { AuthenticatedRequest } from "../../middlewares/auth.middleware.js";

import { getDashboardData } from "./dashboard.service.js";

// Get Dashboard Data
export const getDashboardController = async (
  req: Request,
  res: Response
) => {
  try {
    const userId = (req as AuthenticatedRequest).userId;

    const dashboardData = await getDashboardData(userId);

    return res.status(200).json({
      success: true,
      message: "Dashboard data retrieved successfully.",
      dashboard: dashboardData,
    });
  } catch (error) {
    console.error("Get dashboard error:", error);

    if (error instanceof Error && error.message === "User not found.") {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve dashboard data.",
    });
  }
};