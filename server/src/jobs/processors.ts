import { Job } from "bullmq";
import {
  createWorker,
  addJob,
  scheduleRecurringJob,
  JobData,
  closeQueues,
} from "../middleware/queue.js";
import { AppDataSource } from "../config/data-source.js";
import { Profile } from "../entities/Profile.js";
import { emitToUser, emitToOrganization } from "../middleware/socket.js";
import { sendEmail } from "../services/email/index.js";
import { logger } from "../middleware/logger.js";

interface SendEmailPayload {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

interface OrganizationNotificationPayload {
  organizationId: string;
  type: string;
  title: string;
  message: string;
  data?: Record<string, unknown>;
}

async function sendEmailJob(job: Job<JobData>) {
  const { to, subject, html, text } = job.data.payload as unknown as SendEmailPayload;

  if (!to || !subject) {
    // Nothing to retry towards; drop it rather than burning attempts.
    logger.warn("Skipping malformed email job", { jobId: job.id, to, subject });
    return;
  }

  // Throwing lets BullMQ apply the queue's retry/backoff policy.
  await sendEmail({ to, subject, html: html ?? "", text: text ?? "" });
}

async function organizationNotificationJob(job: Job<JobData>) {
  const { organizationId, type, title, message, data } = job.data
    .payload as unknown as OrganizationNotificationPayload;
  emitToOrganization(organizationId, "notification", {
    type,
    title,
    message,
    data,
    timestamp: new Date().toISOString(),
  });
}

async function userNotificationJob(job: Job<JobData>) {
  const { userId, type, title, message, data } = job.data.payload as unknown as {
    userId: string;
    type: string;
    title: string;
    message: string;
    data?: Record<string, unknown>;
  };
  emitToUser(userId, "notification", {
    type,
    title,
    message,
    data,
    timestamp: new Date().toISOString(),
  });
}

async function cleanupExpiredTokensJob() {
  const profileRepo = AppDataSource.getRepository(Profile);
  // Clear the *reset* credentials once they expire. This must not touch
  // refreshToken: that is the session, and expiring a password-reset link is
  // no reason to sign the user out everywhere.
  const result = await profileRepo
    .createQueryBuilder()
    .update(Profile)
    .set({ passwordResetToken: null, passwordResetExpires: null })
    .where("password_reset_expires < :now", { now: new Date() })
    .execute();
  console.log(`Cleaned up ${result.affected ?? 0} expired password-reset tokens`);
}

async function cleanupUnverifiedUsersJob() {
  const profileRepo = AppDataSource.getRepository(Profile);
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const result = await profileRepo
    .createQueryBuilder()
    .delete()
    .where("email_verified = false AND created_at < :date", { date: sevenDaysAgo })
    .execute();
  console.log(`Cleaned up ${result.affected ?? 0} unverified users older than 7 days`);
}

export function initializeWorkers() {
  createWorker<JobData>("emails", sendEmailJob, { concurrency: 3 });
  createWorker<JobData>(
    "jobs",
    async (job) => {
      switch (job.data.type) {
        case "organization-notification":
          return organizationNotificationJob(job);
        case "user-notification":
          return userNotificationJob(job);
        case "cleanup-expired-tokens":
          return cleanupExpiredTokensJob();
        case "cleanup-unverified-users":
          return cleanupUnverifiedUsersJob();
        default:
          console.warn(`Unknown job type: ${job.data.type}`);
      }
    },
    { concurrency: 5 },
  );
}

/**
 * Registers the housekeeping jobs as recurring work. A fixed `jobId` means a
 * restart replaces the existing schedule rather than stacking another copy.
 */
export async function scheduleCleanupJobs() {
  await scheduleRecurringJob("jobs", "cleanup-expired-tokens", "0 3 * * *", {
    type: "cleanup-expired-tokens",
    payload: {},
  });

  await scheduleRecurringJob("jobs", "cleanup-unverified-users", "30 3 * * *", {
    type: "cleanup-unverified-users",
    payload: {},
  });
}

export { addJob, closeQueues };
