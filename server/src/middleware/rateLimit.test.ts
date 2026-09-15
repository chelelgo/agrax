import express, { type Express } from "express";
import request from "supertest";
import { RateLimiterMemory } from "rate-limiter-flexible";
import { LOGIN_LIMIT, loginRateLimit } from "./rateLimit.js";
import { closeQueues, redis } from "./queue.js";

// Importing the limiter module opens the shared Redis connection and BullMQ
// queues; without closing them Jest hangs after the last assertion.
afterAll(async () => {
  await closeQueues().catch(() => undefined);
  await redis.quit().catch(() => undefined);
});

/** The real login limiter in front of a stub login route, on an in-memory store. */
function loginApp(): Express {
  const app = express();
  app.use(express.json());
  app.post("/login", loginRateLimit(new RateLimiterMemory(LOGIN_LIMIT)), (req, res) => {
    if (!req.body.email) {
      res.status(400).json({ error: "Validation failed" });
    } else if (req.body.password === "right-password") {
      res.json({ ok: true });
    } else {
      res.status(401).json({ error: "Invalid credentials" });
    }
  });
  return app;
}

function login(app: Express, email: string, password = "wrong-password") {
  return request(app).post("/login").send({ email, password });
}

describe("loginRateLimit", () => {
  it("allows 5 failed attempts, then refuses logins for up to 15 minutes", async () => {
    const app = loginApp();
    for (let i = 0; i < 5; i++) {
      await login(app, "farmer@example.com").expect(401);
    }

    const res = await login(app, "farmer@example.com").expect(429);
    expect(res.body.retryAfter).toBeGreaterThan(0);
    expect(res.body.retryAfter).toBeLessThanOrEqual(15 * 60);
    expect(res.headers["retry-after"]).toBe(String(res.body.retryAfter));

    // Locked out means locked out, even with the right password.
    await login(app, "farmer@example.com", "right-password").expect(429);
  });

  it("clears the count after a successful login", async () => {
    const app = loginApp();
    for (let i = 0; i < 4; i++) {
      await login(app, "farmer@example.com").expect(401);
    }
    await login(app, "farmer@example.com", "right-password").expect(200);

    for (let i = 0; i < 5; i++) {
      await login(app, "farmer@example.com").expect(401);
    }
  });

  it("counts failures per email, ignoring case", async () => {
    const app = loginApp();
    for (let i = 0; i < 5; i++) {
      await login(app, i % 2 ? "Farmer@Example.com" : "farmer@example.com").expect(401);
    }
    await login(app, "FARMER@example.com").expect(429);

    await login(app, "other@example.com", "right-password").expect(200);
  });

  it("does not count requests that are not failed logins", async () => {
    const app = loginApp();
    for (let i = 0; i < 10; i++) {
      await login(app, "").expect(400);
    }
    for (let i = 0; i < 10; i++) {
      await login(app, "farmer@example.com", "right-password").expect(200);
    }
  });
});
