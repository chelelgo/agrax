import type { Express } from "express";
import request from "supertest";
import { AppDataSource } from "./config/data-source.js";
import { createApp } from "./app.js";
import { closeQueues, redis } from "./middleware/queue.js";

/**
 * Brings up the schema once per suite. Migrations are idempotent through
 * TypeORM's migrations table, so repeated runs are cheap.
 */
export async function setupTestDatabase(): Promise<void> {
  if (!AppDataSource.isInitialized) {
    await AppDataSource.initialize();
  }
  await AppDataSource.runMigrations();
}

export async function teardownTestDatabase(): Promise<void> {
  if (AppDataSource.isInitialized) {
    await AppDataSource.destroy();
  }
  // Importing the app opens BullMQ queues and their Redis connection at module
  // load; without closing them Jest hangs after the last assertion.
  await closeQueues().catch(() => undefined);
  await redis.quit().catch(() => undefined);
}

/**
 * Empties every domain table between tests. Truncating the four root tables
 * with CASCADE clears everything hanging off them, so tests never see rows
 * another test created.
 */
export async function resetTestData(): Promise<void> {
  await AppDataSource.query(
    `TRUNCATE TABLE organizations, profiles, organization_members, user_roles RESTART IDENTITY CASCADE`,
  );
}

/** The app under test: real routes, no rate limiting or request-log noise. */
export function testApp(): Express {
  return createApp({
    enableRateLimiting: false,
    enableRequestLogging: false,
    enableSwagger: false,
  });
}

export interface TestUser {
  email: string;
  password: string;
  userId: string;
  organizationId: string;
  accessToken: string;
  refreshToken: string;
}

let userCounter = 0;

/**
 * Registers a user through the real auth route, so the returned token and the
 * organization it owns are exactly what a client would receive.
 */
export async function registerTestUser(
  app: Express,
  overrides: Partial<{ email: string; password: string; fullName: string }> = {},
): Promise<TestUser> {
  userCounter += 1;
  const email = overrides.email ?? `test-user-${Date.now()}-${userCounter}@example.com`;
  const password = overrides.password ?? "Passw0rd!23";

  const response = await request(app)
    .post("/api/auth/register")
    .send({ email, password, fullName: overrides.fullName ?? "Test User" });

  if (response.status !== 201) {
    throw new Error(`registerTestUser failed (${response.status}): ${JSON.stringify(response.body)}`);
  }

  return {
    email,
    password,
    userId: response.body.user.id,
    organizationId: response.body.user.organization.id,
    accessToken: response.body.accessToken,
    refreshToken: response.body.refreshToken,
  };
}

/** Authenticated request helpers bound to one user. */
export function asUser(app: Express, user: TestUser) {
  const auth = { Authorization: `Bearer ${user.accessToken}` };
  return {
    get: (path: string) => request(app).get(path).set(auth),
    post: (path: string) => request(app).post(path).set(auth),
    patch: (path: string) => request(app).patch(path).set(auth),
    delete: (path: string) => request(app).delete(path).set(auth),
  };
}
