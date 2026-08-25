import morgan from "morgan";
import winston from "winston";
import { Request, Response, NextFunction } from "express";
import { asyncHandler } from "./errorHandler.js";

const logFormat = winston.format.combine(
  winston.format.timestamp(),
  winston.format.errors({ stack: true }),
  winston.format.json()
);

export const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || "info",
  format: logFormat,
  defaultMeta: { service: "agrax-api" },
  transports: [
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      ),
    }),
  ],
});

if (process.env.NODE_ENV === "production") {
  logger.add(new winston.transports.File({ filename: "logs/error.log", level: "error" }));
  logger.add(new winston.transports.File({ filename: "logs/combined.log" }));
}

export const requestLogger = morgan(
  ":method :url :status :response-time ms - :res[content-length]",
  {
    stream: { write: (message) => logger.info(message.trim()) },
    skip: (req) => req.url === "/health",
  }
);

export function logRequest(req: Request, res: Response, next: NextFunction) {
  const start = Date.now();
  const userId = (req as any).user?.userId;
  const organizationId = (req as any).user?.activeOrganizationId;

  res.on("finish", () => {
    const duration = Date.now() - start;
    logger.info("HTTP Request", {
      method: req.method,
      url: req.url,
      status: res.statusCode,
      duration,
      userId,
      organizationId,
      ip: req.ip,
      userAgent: req.get("user-agent"),
    });
  });

  next();
}

export function logError(error: Error, req: Request, res: Response, next: NextFunction) {
  logger.error("Request error", {
    error: error.message,
    stack: error.stack,
    method: req.method,
    url: req.url,
    userId: (req as any).user?.userId,
    organizationId: (req as any).user?.activeOrganizationId,
    ip: req.ip,
  });
  next(error);
}

export async function auditLog(
  action: string,
  entityType: string,
  entityId: string,
  userId: string,
  organizationId: string | null,
  changes?: Record<string, unknown>
) {
  logger.info("Audit log", {
    action,
    entityType,
    entityId,
    userId,
    organizationId,
    changes,
    timestamp: new Date().toISOString(),
  });
}

export { winston };