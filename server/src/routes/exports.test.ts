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
import { fromCsv } from "../utils/csv.js";

let app: Express;
let user: TestUser;
let org: string;
let client: ReturnType<typeof asUser>;

beforeAll(async () => {
  await setupTestDatabase();
  app = testApp();
});

afterAll(teardownTestDatabase);

beforeEach(async () => {
  await resetTestData();
  user = await registerTestUser(app);
  org = user.organizationId;
  client = asUser(app, user);
});

async function makeFarm(name = "Test Farm") {
  const res = await client.post("/api/farms").send({
    organizationId: org,
    name,
    totalAreaHectares: 40,
  });
  return res.body.id as string;
}

describe("GET /api/exports", () => {
  it("lists the exportable resources and their columns", async () => {
    const res = await client.get(`/api/exports?organizationId=${org}`);

    expect(res.status).toBe(200);
    const names = res.body.resources.map((r: { resource: string }) => r.resource);
    expect(names).toEqual(expect.arrayContaining(["farms", "animals", "financial-transactions"]));

    const farms = res.body.resources.find((r: { resource: string }) => r.resource === "farms");
    expect(farms.columns).toContain("totalAreaHectares");
  });
});

describe("GET /api/exports/:resource", () => {
  it("returns JSON rows by default", async () => {
    await makeFarm("Greenfields");

    const res = await client.get(`/api/exports/farms?organizationId=${org}`);

    expect(res.status).toBe(200);
    expect(res.body.count).toBe(1);
    expect(res.body.rows[0].name).toBe("Greenfields");
  });

  it("returns downloadable CSV for a .csv path", async () => {
    await makeFarm("Greenfields");

    const res = await client.get(`/api/exports/farms.csv?organizationId=${org}`);

    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toContain("text/csv");
    expect(res.headers["content-disposition"]).toMatch(/attachment; filename="farms-\d{4}-\d{2}-\d{2}\.csv"/);

    // Strip the Excel BOM before parsing.
    const rows = fromCsv(res.text.replace(/^﻿/, ""));
    expect(rows[0].name).toBe("Greenfields");
  });

  it("quotes values that contain a comma", async () => {
    await makeFarm("Farm, with comma");

    const res = await client.get(`/api/exports/farms.csv?organizationId=${org}`);
    expect(res.text).toContain('"Farm, with comma"');

    const rows = fromCsv(res.text.replace(/^﻿/, ""));
    expect(rows[0].name).toBe("Farm, with comma");
  });

  it("404s on an unknown resource", async () => {
    const res = await client.get(`/api/exports/nonsense?organizationId=${org}`);
    expect(res.status).toBe(404);
  });

  it("never exports another organization's rows", async () => {
    await makeFarm("Mine");
    const other = await registerTestUser(app);

    const res = await asUser(app, other).get(
      `/api/exports/farms?organizationId=${other.organizationId}`,
    );

    expect(res.status).toBe(200);
    expect(res.body.count).toBe(0);
  });
});

describe("POST /api/bulk/inventory-items", () => {
  it("imports a JSON array", async () => {
    const res = await client.post(`/api/bulk/inventory-items?organizationId=${org}`).send({
      organizationId: org,
      rows: [
        { sku: "FD-1", name: "Dairy Meal", category: "feed", unit: "kg", unitCost: 0.42 },
        { sku: "FD-2", name: "Layers Mash", category: "feed", unit: "kg", unitCost: 0.38 },
      ],
    });

    expect(res.status).toBe(201);
    expect(res.body.created).toBe(2);

    const items = await client.get(`/api/inventory/items?organizationId=${org}`);
    expect(items.body).toHaveLength(2);
  });

  it("imports a raw CSV body", async () => {
    const csv = [
      "sku,name,category,unit,unitCost,reorderLevel",
      "SD-1,Maize Seed,seed,kg,3.10,50",
      "SD-2,Bean Seed,seed,kg,4.25,40",
    ].join("\r\n");

    const res = await request(app)
      .post(`/api/bulk/inventory-items?organizationId=${org}`)
      .set("Authorization", `Bearer ${user.accessToken}`)
      .set("Content-Type", "text/csv")
      .send(csv);

    expect(res.status).toBe(201);
    expect(res.body.created).toBe(2);

    const items = await client.get(`/api/inventory/items?organizationId=${org}`);
    expect(items.body.map((i: { sku: string }) => i.sku).sort()).toEqual(["SD-1", "SD-2"]);
  });

  it("reports the offending row and writes nothing when a row is invalid", async () => {
    const res = await client.post(`/api/bulk/inventory-items?organizationId=${org}`).send({
      organizationId: org,
      rows: [
        { sku: "OK-1", name: "Valid", category: "feed", unit: "kg" },
        { sku: "", name: "Missing sku", category: "feed", unit: "kg" },
      ],
    });

    expect(res.status).toBe(400);
    expect(res.body.created).toBe(0);
    expect(res.body.errors[0].row).toBe(2);

    // The valid row must not have been written either.
    const items = await client.get(`/api/inventory/items?organizationId=${org}`);
    expect(items.body).toHaveLength(0);
  });

  it("rejects a duplicate SKU within the batch", async () => {
    const res = await client.post(`/api/bulk/inventory-items?organizationId=${org}`).send({
      organizationId: org,
      rows: [
        { sku: "DUP", name: "One", category: "feed", unit: "kg" },
        { sku: "DUP", name: "Two", category: "feed", unit: "kg" },
      ],
    });

    expect(res.status).toBe(400);
    expect(res.body.error).toContain("Duplicate SKU");
  });

  it("rejects a SKU that already exists", async () => {
    await client.post(`/api/bulk/inventory-items?organizationId=${org}`).send({
      organizationId: org,
      rows: [{ sku: "EXIST", name: "One", category: "feed", unit: "kg" }],
    });

    const res = await client.post(`/api/bulk/inventory-items?organizationId=${org}`).send({
      organizationId: org,
      rows: [{ sku: "EXIST", name: "Again", category: "feed", unit: "kg" }],
    });

    expect(res.status).toBe(409);
  });
});

describe("POST /api/bulk/animals", () => {
  it("resolves the farm by name", async () => {
    await makeFarm("Greenfields");

    const res = await client.post(`/api/bulk/animals?organizationId=${org}`).send({
      organizationId: org,
      rows: [
        {
          tagNumber: "CW-1",
          name: "Daisy",
          species: "cattle",
          sex: "female",
          farm: "Greenfields",
          currentWeightKg: 540,
        },
      ],
    });

    expect(res.status).toBe(201);
    expect(res.body.created).toBe(1);

    const animals = await client.get(`/api/livestock/animals?organizationId=${org}`);
    expect(animals.body[0].tagNumber).toBe("CW-1");
    expect(Number(animals.body[0].currentWeightKg)).toBe(540);
  });

  it("rejects an unknown farm name", async () => {
    await makeFarm("Greenfields");

    const res = await client.post(`/api/bulk/animals?organizationId=${org}`).send({
      organizationId: org,
      rows: [
        { tagNumber: "CW-2", name: "Bella", species: "cattle", sex: "female", farm: "Nowhere" },
      ],
    });

    expect(res.status).toBe(400);
    expect(res.body.error).toContain("unknown farm");
  });
});

describe("POST /api/bulk/financial-transactions", () => {
  it("imports transactions that then appear in the report", async () => {
    const res = await client.post(`/api/bulk/financial-transactions?organizationId=${org}`).send({
      organizationId: org,
      rows: [
        {
          transactionType: "income",
          category: "crop_sales",
          description: "Maize",
          amount: 5000,
          transactionDate: "2026-09-01",
        },
        {
          transactionType: "expense",
          category: "feed",
          description: "Dairy meal",
          amount: 1200,
          transactionDate: "2026-09-02",
        },
      ],
    });

    expect(res.status).toBe(201);

    const summary = await client.get(`/api/reports/financial-summary?organizationId=${org}`);
    expect(summary.body.totals.income).toBe(5000);
    expect(summary.body.totals.netProfit).toBe(3800);
  });
});

describe("export/import round trip", () => {
  it("re-imports exported inventory into another organization", async () => {
    await client.post(`/api/bulk/inventory-items?organizationId=${org}`).send({
      organizationId: org,
      rows: [
        { sku: "RT-1", name: 'Feed, "premium"', category: "feed", unit: "kg", unitCost: 1.5 },
      ],
    });

    const exported = await client.get(`/api/exports/inventory-items.csv?organizationId=${org}`);
    const csv = exported.text.replace(/^﻿/, "");

    const other = await registerTestUser(app);
    const otherClient = asUser(app, other);

    const imported = await request(app)
      .post(`/api/bulk/inventory-items?organizationId=${other.organizationId}`)
      .set("Authorization", `Bearer ${other.accessToken}`)
      .set("Content-Type", "text/csv")
      .send(csv);

    expect(imported.status).toBe(201);
    expect(imported.body.created).toBe(1);

    const items = await otherClient.get(
      `/api/inventory/items?organizationId=${other.organizationId}`,
    );
    expect(items.body[0].name).toBe('Feed, "premium"');
    expect(Number(items.body[0].unitCost)).toBe(1.5);
  });
});
