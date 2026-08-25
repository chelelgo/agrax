import { Queue, Worker, Job, QueueEvents } from "bullmq";
import Redis from "ioredis";

const REDIS_URL = process.env.REDIS_URL || "redis://localhost:6379";

export const redis = new (Redis as any)(REDIS_URL, {
  maxRetriesPerRequest: 3,
  retryStrategy: (times: number) => Math.min(times * 100, 3000),
});

redis.on("error", (err: Error) => {
  console.error("Redis connection error:", err);
});

export interface JobData {
  type: string;
  payload: Record<string, unknown>;
  organizationId?: string;
  userId?: string;
}

export const jobQueue = new Queue<JobData>("jobs", {
  connection: redis,
  defaultJobOptions: {
    removeOnComplete: 100,
    removeOnFail: 50,
    attempts: 3,
    backoff: {
      type: "exponential",
      delay: 1000,
    },
  },
});

export const emailQueue = new Queue<JobData>("emails", {
  connection: redis,
  defaultJobOptions: {
    removeOnComplete: 100,
    removeOnFail: 50,
    attempts: 3,
    backoff: {
      type: "exponential",
      delay: 2000,
    },
  },
});

export async function addJob(
  queueName: "jobs" | "emails",
  data: JobData,
  options?: { delay?: number; priority?: number },
) {
  const queue = queueName === "jobs" ? jobQueue : emailQueue;
  return queue.add(data.type, data, options);
}

export async function addEmailJob(data: JobData, options?: { delay?: number }) {
  return addJob("emails", data, options);
}

export function createWorker<T extends JobData>(
  queueName: "jobs" | "emails",
  processor: (job: Job<T>) => Promise<void>,
  options?: { concurrency?: number },
) {
  const queue = queueName === "jobs" ? jobQueue : emailQueue;
  return new Worker<T>(queueName, processor, {
    connection: redis,
    concurrency: options?.concurrency || 5,
  });
}

export const queueEvents = {
  jobs: new QueueEvents("jobs", { connection: redis }),
  emails: new QueueEvents("emails", { connection: redis }),
};

queueEvents.jobs.on("completed", ({ jobId }) => {
  console.log(`Job ${jobId} completed`);
});

queueEvents.jobs.on("failed", ({ jobId, failedReason }) => {
  console.error(`Job ${jobId} failed:`, failedReason);
});

queueEvents.emails.on("completed", ({ jobId }) => {
  console.log(`Email job ${jobId} completed`);
});

queueEvents.emails.on("failed", ({ jobId, failedReason }) => {
  console.error(`Email job ${jobId} failed:`, failedReason);
});

export async function closeQueues() {
  await jobQueue.close();
  await emailQueue.close();
  await redis.quit();
}
