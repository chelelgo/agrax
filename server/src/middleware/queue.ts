import { Queue, Worker, Job, QueueEvents } from "bullmq";
import Redis from "ioredis";

const REDIS_URL = process.env.REDIS_URL || "redis://localhost:6379";

// BullMQ's blocking consumers (Worker, QueueEvents) require maxRetriesPerRequest
// to be null, and reject the connection outright otherwise.
export const redis = new (Redis as any)(REDIS_URL, {
  maxRetriesPerRequest: null,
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

export interface AddJobOptions {
  delay?: number;
  priority?: number;
  jobId?: string;
}

export async function addJob(queueName: "jobs" | "emails", data: JobData, options?: AddJobOptions) {
  const queue = queueName === "jobs" ? jobQueue : emailQueue;
  return queue.add(data.type, data, options);
}

/**
 * Registers (or updates) a recurring job.
 *
 * BullMQ 6 dropped the `repeat` option on `add()` in favour of job schedulers:
 * passing `repeat` there is silently ignored, which leaves the job running once
 * at startup and never again. `schedulerId` is stable, so a restart replaces the
 * existing schedule rather than stacking duplicates.
 */
export async function scheduleRecurringJob(
  queueName: "jobs" | "emails",
  schedulerId: string,
  pattern: string,
  data: JobData,
) {
  const queue = queueName === "jobs" ? jobQueue : emailQueue;
  return queue.upsertJobScheduler(schedulerId, { pattern }, { name: data.type, data });
}

export async function addEmailJob(data: JobData, options?: AddJobOptions) {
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
