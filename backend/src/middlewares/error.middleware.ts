import type {
  Request,
  Response,
  NextFunction,
  ErrorRequestHandler,
} from "express";

// Handle routes that do not exist
export const notFoundHandler = (
  req: Request,
  res: Response
) => {
  return res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.originalUrl} not found.`,
  });
};

// Centralized error handler
export const errorHandler: ErrorRequestHandler = (
  error,
  req,
  res,
  next
) => {
  console.error("Server error:", error);

  if (res.headersSent) {
    return next(error);
  }

  // Handle invalid JSON
  if (
    error instanceof SyntaxError &&
    "status" in error &&
    error.status === 400
  ) {
    res.status(400).json({
      success: false,
      message: "Invalid JSON request body.",
    });

    return;
  }

  res.status(500).json({
    success: false,
    message: "An unexpected server error occurred.",
  });
};