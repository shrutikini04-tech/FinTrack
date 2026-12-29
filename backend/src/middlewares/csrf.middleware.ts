import type { Request, Response, NextFunction } from "express";

// Allowed frontend origin
const allowedOrigin = process.env.CLIENT_URL || "http://localhost:5173";

// CSRF protection middleware
export const csrfProtection = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  // Safe HTTP methods do not modify server data
  const safeMethods = ["GET", "HEAD", "OPTIONS"];

  if (safeMethods.includes(req.method)) {
    return next();
  }

  // Get request origin
  const requestOrigin = req.get("Origin");

  // Reject requests without an Origin header
  if (!requestOrigin) {
    return res.status(403).json({
      success: false,
      message: "Request origin is missing.",
    });
  }

  // Reject unauthorized origins
  if (requestOrigin !== allowedOrigin) {
    return res.status(403).json({
      success: false,
      message: "Request blocked due to invalid origin.",
    });
  }

  return next();
};