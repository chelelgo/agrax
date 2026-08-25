import { Job } from "bullmq";
import { createWorker, addJob, JobData, closeQueues } from "../middleware/queue.js";
import { AppDataSource } from "../config/data-source.js";
import { Profile } from "../entities/Profile.js";
import { emitToUser, emitToOrganization } from "../middleware/socket.js";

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
  console.log(`Sending email to ${to}: ${subject}`);
  // TODO: Integrate with actual email service (SendGrid, Resend, etc.)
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
  const result = await profileRepo
    .createQueryBuilder()
    .update(Profile)
    .set({ refreshToken: null })
    .where("passwordResetExpires < :now", { now: new Date() })
    .execute();
  console.log(`Cleaned up ${result.affected} expired reset tokens`);
}

async function cleanupUnverifiedUsersJob() {
  const profileRepo = AppDataSource.getRepository(Profile);
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const result = await profileRepo
    .createQueryBuilder()
    .delete()
    .where("emailVerified = false AND createdAt < :date", { date: sevenDaysAgo })
    .execute();
  console.log(`Cleaned up ${result.affected} unverified users older than 7 days`);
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
        default:
          console.warn(`Unknown job type: ${job.data.type}`);
      }
    },
    { concurrency: 5 },
  );
}

export async function scheduleCleanupJobs() {
  await addJob(
    "jobs",
    {
      type: "cleanup-expired-tokens",
      payload: {},
    },
    { delay: 0 } as any,
  );

  await addJob(
    "jobs",
    {
      type: "cleanup-unverified-users",
      payload: {},
    },
    { delay: 0 } as any,
  );
}

export { addJob, closeQueues };
