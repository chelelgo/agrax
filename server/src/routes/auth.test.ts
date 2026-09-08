import type { Express } from "express";
import request from "supertest";
import {
  setupTestDatabase,
  teardownTestDatabase,
  resetTestData,
  testApp,
  registerTestUser,
  asUser,
} from "../test-utils.js";

let app: Express;

beforeAll(async () => {
  await setupTestDatabase();
  app = testApp();
});

afterAll(teardownTestDatabase);
beforeEach(resetTestData);

describe("POST /api/auth/register", () => {
  it("creates a user, an organization and an owner membership", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ email: "farmer@example.com", password: "Passw0rd!23", fullName: "Jane Farmer" });

    expect(res.status).toBe(201);
    expect(res.body.user.email).toBe("farmer@example.com");
    // The id must be a real uuid, not the email — this was the bug that made
    // registration fail outright.
    expect(res.body.user.id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
    );
    expect(res.body.user.organization.name).toBe("Jane Farmer's Farm");
    expect(res.body.accessToken).toBeTruthy();
  });

  it("never returns secret columns", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ email: "secrets@example.com", password: "Passw0rd!23" });

    const profile = res.body.user.profile;
    expect(profile).not.toHaveProperty("passwordHash");
    expect(profile).not.toHaveProperty("refreshToken");
    expect(profile).not.toHaveProperty("emailVerificationToken");
    expect(profile).not.toHaveProperty("passwordResetToken");
  });

  it("rejects a duplicate email", async () => {
    await registerTestUser(app, { email: "dupe@example.com" });

    const res = await request(app)
      .post("/api/auth/register")
      .send({ email: "dupe@example.com", password: "Passw0rd!23" });

    expect(res.status).toBe(409);
  });

  it("returns a 400 with field detail for invalid input", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ email: "not-an-email", password: "short" });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe("Validation error");
    expect(res.body.details.map((d: { field: string }) => d.field)).toEqual(
      expect.arrayContaining(["email", "password"]),
    );
  });
});

describe("POST /api/auth/login", () => {
  it("authenticates with the right password", async () => {
    const user = await registerTestUser(app);

    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: user.email, password: user.password });

    expect(res.status).toBe(200);
    expect(res.body.user.id).toBe(user.userId);
    expect(res.body.user.profile).not.toHaveProperty("passwordHash");
  });

  it("rejects the wrong password", async () => {
    const user = await registerTestUser(app);

    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: user.email, password: "WrongPassword123" });

    expect(res.status).toBe(401);
  });

  it("rejects an unknown email", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "nobody@example.com", password: "Passw0rd!23" });

    expect(res.status).toBe(401);
  });
});

describe("GET /api/auth/me", () => {
  it("returns the caller's profile", async () => {
    const user = await registerTestUser(app);

    const res = await asUser(app, user).get("/api/auth/me");

    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe(user.email);
    expect(res.body.user.profile.activeOrganizationId).toBe(user.organizationId);
  });

  it("rejects a request with no token", async () => {
    const res = await request(app).get("/api/auth/me");
    expect(res.status).toBe(401);
  });

  it("rejects a malformed token", async () => {
    const res = await request(app).get("/api/auth/me").set("Authorization", "Bearer nonsense");
    expect(res.status).toBe(401);
  });
});

describe("POST /api/auth/refresh", () => {
  it("issues a new token carrying the email claim", async () => {
    const user = await registerTestUser(app);

    const res = await request(app)
      .post("/api/auth/refresh")
      .send({ refreshToken: user.refreshToken });

    expect(res.status).toBe(200);

    const claims = JSON.parse(
      Buffer.from(res.body.accessToken.split(".")[1], "base64url").toString(),
    );
    expect(claims.userId).toBe(user.userId);
    // Refresh used to put the uuid in the email claim.
    expect(claims.email).toBe(user.email);
  });
});

describe("password reset", () => {
  it("resets the password and invalidates the old one", async () => {
    const user = await registerTestUser(app);

    const forgot = await request(app)
      .post("/api/auth/forgot-password")
      .send({ email: user.email });
    expect(forgot.status).toBe(200);

    const reset = await request(app)
      .post("/api/auth/reset-password")
      .send({ token: forgot.body.resetToken, password: "BrandNewPass9!" });
    expect(reset.status).toBe(200);

    const withNew = await request(app)
      .post("/api/auth/login")
      .send({ email: user.email, password: "BrandNewPass9!" });
    expect(withNew.status).toBe(200);

    const withOld = await request(app)
      .post("/api/auth/login")
      .send({ email: user.email, password: user.password });
    expect(withOld.status).toBe(401);
  });
});
