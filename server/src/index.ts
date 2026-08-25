import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import * as dotenv from "dotenv";
import { createServer } from "http";

import { AppDataSource, initializeDatabase } from "./config/data-source.js";
import {
  errorHandler,
  authMiddleware,
  authRateLimit,
  userRateLimit,
  requestLogger,
  logError,
  logger,
} from "./middleware/index.js";
import { organizationRoutes } from "./routes/organizations.js";
import { profileRoutes } from "./routes/profiles.js";
import { authRoutes } from "./routes/auth.js";
import { memberRoutes } from "./routes/members.js";
import { uploadRoutes } from "./routes/upload.js";
import { initializeSocketIO } from "./middleware/socket.js";
import { initializeWorkers, scheduleCleanupJobs, closeQueues } from "./jobs/processors.js";
import { setupSwagger } from "./config/swagger.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

const httpServer = createServer(app);

initializeSocketIO(httpServer);

setupSwagger(app);

// Security middleware
app.use(helmet());
app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
    credentials: true,
  }),
);

// Request logging
app.use(requestLogger);

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: "Too many requests from this IP, please try again later",
});
app.use("/api/", limiter);

// Body parsing
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

// Health check
app.get("/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// API routes
app.use("/api/auth", authRateLimit(), authRoutes);
app.use("/api/organizations", authMiddleware, userRateLimit(), organizationRoutes);
app.use("/api/profiles", authMiddleware, userRateLimit(), profileRoutes);
app.use("/api/members", authMiddleware, userRateLimit(), memberRoutes);
app.use("/api/upload", authMiddleware, userRateLimit(), uploadRoutes);

// Error logging
app.use(logError);

// Error handling
app.use(errorHandler);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: "Not found" });
});

async function startServer() {
  try {
    await initializeDatabase();

    initializeWorkers();
    await scheduleCleanupJobs();

    httpServer.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
      console.log(`Environment: ${process.env.NODE_ENV || "development"}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
}

// Graceful shutdown
process.on("SIGTERM", async () => {
  console.log("SIGTERM received, shutting down gracefully");
  await closeQueues();
  await AppDataSource.destroy();
  process.exit(0);
});

process.on("SIGINT", async () => {
  console.log("SIGINT received, shutting down gracefully");
  await closeQueues();
  await AppDataSource.destroy();
  process.exit(0);
});

startServer();
