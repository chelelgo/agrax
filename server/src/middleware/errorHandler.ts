import { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";
import { QueryFailedError } from "typeorm";

export class AppError extends Error {
  constructor(
    public statusCode: number,
    public message: string,
    public details?: unknown,
  ) {
    super(message);
    Object.setPrototypeOf(this, AppError.prototype);
  }
}

export function errorHandler(err: Error, req: Request, res: Response, next: NextFunction) {
  // Log strings only. Passing the error object itself to console.error lets
  // Node's inspector walk it, and on some error shapes (ZodError among them)
  // that throws inside util.inspect — which turned every validation failure
  // into a 500 HTML crash page instead of a 400. `logError` has already
  // recorded the structured version by this point.
  console.error(`Error: ${err?.name ?? "Error"}: ${err?.message ?? "unknown"}`);

  if (err instanceof ZodError) {
    return res.status(400).json({
      error: "Validation error",
      details: err.errors.map((e) => ({
        field: e.path.join("."),
        message: e.message,
      })),
    });
  }

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: err.message,
      details: err.details,
    });
  }

  if (err instanceof QueryFailedError) {
    // Handle unique constraint violations
    if (err.message.includes("duplicate key")) {
      return res.status(409).json({ error: "Resource already exists" });
    }
    // Handle foreign key violations
    if (err.message.includes("foreign key")) {
      return res.status(400).json({ error: "Invalid reference" });
    }
  }

  // Default error
  res.status(500).json({
    error: process.env.NODE_ENV === "production" ? "Internal server error" : err.message,
  });
}

export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>,
) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
