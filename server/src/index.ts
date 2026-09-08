import * as dotenv from "dotenv";
import { createServer } from "http";

import { AppDataSource, initializeDatabase } from "./config/data-source.js";
import { createApp } from "./app.js";
import { initializeSocketIO } from "./middleware/socket.js";
import { initializeWorkers, scheduleCleanupJobs, closeQueues } from "./jobs/processors.js";

dotenv.config();

const PORT = process.env.PORT || 3001;

const app = createApp();
const httpServer = createServer(app);

initializeSocketIO(httpServer);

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
