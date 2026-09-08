import type { Express } from "express";
import request from "supertest";
import {
  setupTestDatabase,
  teardownTestDatabase,
  resetTestData,
  testApp,
  registerTestUser,
  asUser,
  type TestUser,
} from "../test-utils.js";
import { AppDataSource } from "../config/data-source.js";
import { Invitation, InvitationStatus } from "../entities/Invitation.js";

let app: Express;
let owner: TestUser;
let org: string;
let client: ReturnType<typeof asUser>;

beforeAll(async () => {
  await setupTestDatabase();
  app = testApp();
});

afterAll(teardownTestDatabase);

beforeEach(async () => {
  await resetTestData();
  owner = await registerTestUser(app, { fullName: "Jane Farmer" });
  org = owner.organizationId;
  client = asUser(app, owner);
});

/** Reads the token straight from the row; the API never returns it. */
async function tokenFor(email: string): Promise<string> {
  const invitation = await AppDataSource.getRepository(Invitation).findOne({
    where: { email: email.toLowerCase(), status: InvitationStatus.PENDING },
  });
  if (!invitation) throw new Error(`no pending invitation for ${email}`);
  return invitation.token;
}

describe("POST /api/members/:organizationId/invite", () => {
  it("invites an address with no Agrax account", async () => {
    const res = await client
      .post(`/api/members/${org}/invite`)
      .send({ email: "newcomer@example.com", role: "worker" });

    expect(res.status).toBe(201);
    expect(res.body.email).toBe("newcomer@example.com");
    expect(res.body.status).toBe("pending");
    expect(res.body.invitedExistingUser).toBe(false);
    // The token grants access; it must never appear in a response.
    expect(res.body).not.toHaveProperty("token");
  });

  it("invites someone who already has an account", async () => {
    const other = await registerTestUser(app);

    const res = await client
      .post(`/api/members/${org}/invite`)
      .send({ email: other.email, role: "manager" });

    expect(res.status).toBe(201);
    expect(res.body.invitedExistingUser).toBe(true);
    expect(res.body.role).toBe("manager");
  });

  it("normalises the address to lower case", async () => {
    const res = await client
      .post(`/api/members/${org}/invite`)
      .send({ email: "MiXeD@Example.COM" });

    expect(res.body.email).toBe("mixed@example.com");
  });

  it("rejects inviting an existing member", async () => {
    const res = await client.post(`/api/members/${org}/invite`).send({ email: owner.email });
    expect(res.status).toBe(409);
  });

  it("supersedes a previous pending invitation to the same address", async () => {
    await client.post(`/api/members/${org}/invite`).send({ email: "again@example.com" });
    const firstToken = await tokenFor("again@example.com");

    await client.post(`/api/members/${org}/invite`).send({ email: "again@example.com" });
    const secondToken = await tokenFor("again@example.com");

    expect(secondToken).not.toBe(firstToken);

    // Exactly one invitation may be live for a seat.
    const pending = await AppDataSource.getRepository(Invitation).count({
      where: { email: "again@example.com", status: InvitationStatus.PENDING },
    });
    expect(pending).toBe(1);

    // The old link stops working.
    const stale = await request(app).get(`/api/invitations/${firstToken}`);
    expect(stale.status).toBe(404);
  });

  it("requires owner or manager", async () => {
    const outsider = await registerTestUser(app);
    const res = await asUser(app, outsider)
      .post(`/api/members/${org}/invite`)
      .send({ email: "x@example.com" });

    expect(res.status).toBe(403);
  });
});

describe("GET /api/invitations/:token", () => {
  it("previews an invitation without authentication", async () => {
    await client.post(`/api/members/${org}/invite`).send({ email: "peek@example.com" });
    const token = await tokenFor("peek@example.com");

    // No Authorization header: the recipient has not signed in yet.
    const res = await request(app).get(`/api/invitations/${token}`);

    expect(res.status).toBe(200);
    expect(res.body.email).toBe("peek@example.com");
    expect(res.body.invitedBy).toBe("Jane Farmer");
    expect(res.body.requiresRegistration).toBe(true);
    expect(res.body.organizationName).toContain("Jane Farmer");
  });

  it("reports requiresRegistration false for an existing account", async () => {
    const other = await registerTestUser(app);
    await client.post(`/api/members/${org}/invite`).send({ email: other.email });

    const res = await request(app).get(`/api/invitations/${await tokenFor(other.email)}`);
    expect(res.body.requiresRegistration).toBe(false);
  });

  it("404s on an unknown token", async () => {
    const res = await request(app).get("/api/invitations/not-a-real-token");
    expect(res.status).toBe(404);
  });

  it("404s and marks the invitation expired once it lapses", async () => {
    await client.post(`/api/members/${org}/invite`).send({ email: "late@example.com" });
    const token = await tokenFor("late@example.com");

    const repo = AppDataSource.getRepository(Invitation);
    await repo.update({ token }, { expiresAt: new Date(Date.now() - 1000) });

    const res = await request(app).get(`/api/invitations/${token}`);
    expect(res.status).toBe(404);

    const after = await repo.findOne({ where: { token } });
    expect(after?.status).toBe(InvitationStatus.EXPIRED);
  });
});

describe("POST /api/invitations/:token/accept", () => {
  it("adds the invitee to the organization with the invited role", async () => {
    const invitee = await registerTestUser(app);
    await client.post(`/api/members/${org}/invite`).send({ email: invitee.email, role: "vet" });
    const token = await tokenFor(invitee.email);

    const res = await asUser(app, invitee).post(`/api/invitations/${token}/accept`).send({});

    expect(res.status).toBe(200);
    expect(res.body.organizationId).toBe(org);
    expect(res.body.role).toBe("vet");

    const members = await client.get(`/api/members/${org}`);
    const roles = members.body.map((m: { userId: string; role: string }) => [m.userId, m.role]);
    expect(roles).toContainEqual([invitee.userId, "vet"]);
  });

  it("lets the invitee use the organization's data once accepted", async () => {
    const invitee = await registerTestUser(app);
    await client.post(`/api/members/${org}/invite`).send({ email: invitee.email, role: "manager" });

    const before = await asUser(app, invitee).get(`/api/farms?organizationId=${org}`);
    expect(before.status).toBe(403);

    await asUser(app, invitee)
      .post(`/api/invitations/${await tokenFor(invitee.email)}/accept`)
      .send({});

    const after = await asUser(app, invitee).get(`/api/farms?organizationId=${org}`);
    expect(after.status).toBe(200);
  });

  it("refuses a link redeemed by a different account", async () => {
    await client.post(`/api/members/${org}/invite`).send({ email: "intended@example.com" });
    const token = await tokenFor("intended@example.com");

    const someoneElse = await registerTestUser(app);
    const res = await asUser(app, someoneElse).post(`/api/invitations/${token}/accept`).send({});

    expect(res.status).toBe(403);
    expect(res.body.error).toMatch(/different email/i);
  });

  it("requires authentication", async () => {
    await client.post(`/api/members/${org}/invite`).send({ email: "anon@example.com" });
    const token = await tokenFor("anon@example.com");

    const res = await request(app).post(`/api/invitations/${token}/accept`).send({});
    expect(res.status).toBe(401);
  });

  it("cannot be accepted twice", async () => {
    const invitee = await registerTestUser(app);
    await client.post(`/api/members/${org}/invite`).send({ email: invitee.email });
    const token = await tokenFor(invitee.email);

    const first = await asUser(app, invitee).post(`/api/invitations/${token}/accept`).send({});
    expect(first.status).toBe(200);

    const second = await asUser(app, invitee).post(`/api/invitations/${token}/accept`).send({});
    expect(second.status).toBe(404);
  });
});

describe("managing invitations", () => {
  it("lists invitations without exposing tokens", async () => {
    await client.post(`/api/members/${org}/invite`).send({ email: "listed@example.com" });

    const res = await client.get(`/api/members/${org}/invitations`);

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].email).toBe("listed@example.com");
    expect(res.body[0]).not.toHaveProperty("token");
  });

  it("shows a lapsed invitation as expired", async () => {
    await client.post(`/api/members/${org}/invite`).send({ email: "old@example.com" });
    await AppDataSource.getRepository(Invitation).update(
      { email: "old@example.com" },
      { expiresAt: new Date(Date.now() - 1000) },
    );

    const res = await client.get(`/api/members/${org}/invitations`);
    expect(res.body[0].status).toBe("expired");
  });

  it("revokes a pending invitation and kills its link", async () => {
    const invite = await client
      .post(`/api/members/${org}/invite`)
      .send({ email: "revoked@example.com" });
    const token = await tokenFor("revoked@example.com");

    const res = await client.delete(`/api/members/${org}/invitations/${invite.body.id}`);
    expect(res.status).toBe(204);

    const preview = await request(app).get(`/api/invitations/${token}`);
    expect(preview.status).toBe(404);
  });

  it("will not revoke an invitation twice", async () => {
    const invite = await client
      .post(`/api/members/${org}/invite`)
      .send({ email: "twice@example.com" });

    await client.delete(`/api/members/${org}/invitations/${invite.body.id}`);
    const second = await client.delete(`/api/members/${org}/invitations/${invite.body.id}`);

    expect(second.status).toBe(409);
  });
});
