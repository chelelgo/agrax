import express, { Express } from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";

import {
  errorHandler,
  authMiddleware,
  authRateLimit,
  loginRateLimit,
  userRateLimit,
  requestLogger,
  logError,
} from "./middleware/index.js";
import { organizationRoutes } from "./routes/organizations.js";
import { profileRoutes } from "./routes/profiles.js";
import { authRoutes } from "./routes/auth.js";
import { memberRoutes } from "./routes/members.js";
import { uploadRoutes } from "./routes/upload.js";
import { farmRoutes } from "./routes/farms.js";
import { cropRoutes } from "./routes/crops.js";
import { livestockRoutes } from "./routes/livestock.js";
import { harvestRoutes } from "./routes/harvests.js";
import { inventoryRoutes } from "./routes/inventory.js";
import { financeRoutes } from "./routes/finances.js";
import { taskRoutes } from "./routes/tasks.js";
import { reportRoutes } from "./routes/reports.js";
import { apiaryRoutes } from "./routes/apiary.js";
import { orchardRoutes } from "./routes/orchards.js";
import { poultryRoutes } from "./routes/poultry.js";
import { marketplaceRoutes } from "./routes/marketplace.js";
import { exportRoutes } from "./routes/exports.js";
import { bulkRoutes } from "./routes/bulk.js";
import { invitationRoutes } from "./routes/invitations.js";
import { setupSwagger } from "./config/swagger.js";

export interface CreateAppOptions {
  /**
   * Rate limiting depends on Redis and would otherwise reject the rapid
   * requests a test suite makes. Disabled for tests, on everywhere else.
   */
  enableRateLimiting?: boolean;
  enableRequestLogging?: boolean;
  /** Mounts /api/docs.json. Must happen before the 404 handler. */
  enableSwagger?: boolean;
}

/**
 * Builds the Express application. Kept separate from `index.ts` so tests can
 * mount the real routes without starting an HTTP listener, Socket.IO or the
 * BullMQ workers.
 */
export function createApp(options: CreateAppOptions = {}): Express {
  const {
    enableRateLimiting = true,
    enableRequestLogging = true,
    enableSwagger = true,
  } = options;

  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: process.env.FRONTEND_URL || "http://localhost:5173",
      credentials: true,
    }),
  );

  if (enableRequestLogging) {
    app.use(requestLogger);
  }

  if (enableRateLimiting) {
    app.use(
      "/api/",
      rateLimit({
        windowMs: 15 * 60 * 1000,
        max: 100,
        message: "Too many requests from this IP, please try again later",
      }),
    );
  }

  app.use(express.json({ limit: "10mb" }));
  app.use(express.urlencoded({ extended: true }));
  // Bulk import also accepts a raw CSV upload.
  app.use(express.text({ type: "text/csv", limit: "10mb" }));

  app.get("/health", (req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  const limited = enableRateLimiting ? [userRateLimit()] : [];

  if (enableRateLimiting) {
    // Only credential and account-email endpoints count as auth attempts.
    // /me, /refresh, /logout and /profile run on ordinary page loads and must
    // never push a signed-in user toward a lockout.
    app.post("/api/auth/login", loginRateLimit());
    app.post(
      [
        "/api/auth/register",
        "/api/auth/forgot-password",
        "/api/auth/reset-password",
        "/api/auth/verify-email",
        "/api/auth/resend-verification",
      ],
      authRateLimit(),
    );
  }

  app.use("/api/auth", authRoutes);
  app.use("/api/organizations", authMiddleware, ...limited, organizationRoutes);
  app.use("/api/profiles", authMiddleware, ...limited, profileRoutes);
  app.use("/api/members", authMiddleware, ...limited, memberRoutes);
  app.use("/api/invitations", ...limited, invitationRoutes);
  app.use("/api/upload", authMiddleware, ...limited, uploadRoutes);

  // Domain routes
  app.use("/api/farms", authMiddleware, ...limited, farmRoutes);
  app.use("/api/crops", authMiddleware, ...limited, cropRoutes);
  app.use("/api/livestock", authMiddleware, ...limited, livestockRoutes);
  app.use("/api/harvests", authMiddleware, ...limited, harvestRoutes);
  app.use("/api/inventory", authMiddleware, ...limited, inventoryRoutes);
  app.use("/api/finances", authMiddleware, ...limited, financeRoutes);
  app.use("/api/tasks", authMiddleware, ...limited, taskRoutes);
  app.use("/api/reports", authMiddleware, ...limited, reportRoutes);
  app.use("/api/apiary", authMiddleware, ...limited, apiaryRoutes);
  app.use("/api/orchards", authMiddleware, ...limited, orchardRoutes);
  app.use("/api/poultry", authMiddleware, ...limited, poultryRoutes);
  app.use("/api/marketplace", authMiddleware, ...limited, marketplaceRoutes);
  app.use("/api/exports", authMiddleware, ...limited, exportRoutes);
  app.use("/api/bulk", authMiddleware, ...limited, bulkRoutes);

  if (enableSwagger) {
    setupSwagger(app);
  }

  app.use(logError);
  app.use(errorHandler);

  app.use((req, res) => {
    res.status(404).json({ error: "Not found" });
  });

  return app;
}
