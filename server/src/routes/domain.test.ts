import type { Express } from "express";
import {
  setupTestDatabase,
  teardownTestDatabase,
  resetTestData,
  testApp,
  registerTestUser,
  asUser,
  type TestUser,
} from "../test-utils.js";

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

/** Creates a farm and a field on it, which most domain records hang off. */
async function makeFarmAndField() {
  const farm = await client.post("/api/farms").send({
    organizationId: org,
    name: "Test Farm",
    totalAreaHectares: 40,
  });
  const field = await client.post("/api/farms/fields").send({
    organizationId: org,
    farmId: farm.body.id,
    name: "North Field",
    areaHectares: 18,
  });
  return { farmId: farm.body.id as string, fieldId: field.body.id as string };
}

describe("organization scoping", () => {
  it("refuses a foreign organization id", async () => {
    const res = await client.get(
      "/api/farms?organizationId=00000000-0000-0000-0000-000000000000",
    );
    expect(res.status).toBe(403);
  });

  it("does not leak another organization's records", async () => {
    const { farmId } = await makeFarmAndField();

    const other = await registerTestUser(app);
    const otherClient = asUser(app, other);

    const mine = await client.get(`/api/farms?organizationId=${org}`);
    expect(mine.body.map((f: { id: string }) => f.id)).toContain(farmId);

    const theirs = await otherClient.get(`/api/farms?organizationId=${other.organizationId}`);
    expect(theirs.body).toHaveLength(0);
  });
});

describe("farms and fields", () => {
  it("creates a farm and nests its fields", async () => {
    const { farmId, fieldId } = await makeFarmAndField();

    const res = await client.get(`/api/farms?organizationId=${org}`);
    expect(res.status).toBe(200);

    const farm = res.body.find((f: { id: string }) => f.id === farmId);
    expect(farm.fields.map((f: { id: string }) => f.id)).toContain(fieldId);
  });
});

describe("crops", () => {
  it("loads activities with the cycle list", async () => {
    const { fieldId } = await makeFarmAndField();

    const variety = await client.post("/api/crops/varieties").send({
      organizationId: org,
      name: "Maize H614",
      cropType: "maize",
      daysToMaturity: 120,
    });

    const cycle = await client.post("/api/crops/cycles").send({
      organizationId: org,
      fieldId,
      varietyId: variety.body.id,
      stage: "vegetative",
      plantedAreaHectares: 18,
    });
    expect(cycle.status).toBe(201);

    await client.post("/api/crops/activities").send({
      organizationId: org,
      cropCycleId: cycle.body.id,
      activityType: "tilling",
      cost: 240,
      performedAt: "2026-05-20T08:00:00Z",
    });

    // `activities` is a relation the cycle list loads; it did not exist on the
    // entity at first and made this endpoint 500.
    const list = await client.get(`/api/crops/cycles?organizationId=${org}`);
    expect(list.status).toBe(200);
    expect(list.body[0].activities).toHaveLength(1);
    expect(list.body[0].variety.name).toBe("Maize H614");
  });
});

describe("harvests", () => {
  it("records a harvest and moves the cycle to harvested", async () => {
    const { fieldId } = await makeFarmAndField();

    const variety = await client.post("/api/crops/varieties").send({
      organizationId: org,
      name: "Beans",
      cropType: "legume",
    });
    const cycle = await client.post("/api/crops/cycles").send({
      organizationId: org,
      fieldId,
      varietyId: variety.body.id,
      stage: "mature",
    });

    const harvest = await client.post("/api/harvests").send({
      organizationId: org,
      cropCycleId: cycle.body.id,
      fieldId,
      quantity: 2480,
      unit: "kg",
      revenue: 2976,
      harvestedAt: "2026-09-04T10:00:00Z",
    });

    // The stage was previously set to the uppercase "HARVESTED", which the
    // lowercase Postgres enum rejected.
    expect(harvest.status).toBe(201);

    const cycles = await client.get(`/api/crops/cycles?organizationId=${org}`);
    expect(cycles.body[0].stage).toBe("harvested");
  });

  it("serves /harvests/sales rather than treating it as a harvest id", async () => {
    const res = await client.get(`/api/harvests/sales?organizationId=${org}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });
});

describe("inventory stock arithmetic", () => {
  it("adds and subtracts quantities instead of concatenating them", async () => {
    const { farmId } = await makeFarmAndField();

    const item = await client.post("/api/inventory/items").send({
      organizationId: org,
      name: "Dairy Meal",
      sku: "FD-DM-01",
      category: "feed",
      unit: "kg",
      unitCost: 0.42,
      reorderLevel: 1500,
    });

    await client.post("/api/inventory/transactions").send({
      organizationId: org,
      itemId: item.body.id,
      farmId,
      transactionType: "purchase",
      quantity: 3000,
      unitCost: 0.42,
      transactedAt: "2026-08-10T08:00:00Z",
    });

    const issue = await client.post("/api/inventory/transactions").send({
      organizationId: org,
      itemId: item.body.id,
      farmId,
      transactionType: "issue",
      quantity: 600,
      unitCost: 0.42,
      transactedAt: "2026-09-01T08:00:00Z",
    });
    expect(issue.status).toBe(201);

    const stocks = await client.get(`/api/inventory/stocks?organizationId=${org}`);
    // Decimals arrive as strings; "3000.00" + -600 used to yield "3000.00-600".
    expect(Number(stocks.body[0].quantityOnHand)).toBe(2400);
    expect(Number(stocks.body[0].quantityAvailable)).toBe(2400);
  });
});

describe("livestock", () => {
  it("keeps the weight and status given at creation", async () => {
    const { farmId } = await makeFarmAndField();

    const breed = await client.post("/api/livestock/breeds").send({
      organizationId: org,
      name: "Friesian",
      species: "cattle",
    });

    const animal = await client.post("/api/livestock/animals").send({
      organizationId: org,
      farmId,
      tagNumber: "CW-104",
      name: "Daisy",
      species: "cattle",
      breedId: breed.body.id,
      sex: "female",
      currentWeightKg: 540,
      status: "quarantine",
    });

    expect(animal.status).toBe(201);
    // Both fields were missing from the create schema, so Zod silently dropped them.
    expect(Number(animal.body.currentWeightKg)).toBe(540);
    expect(animal.body.status).toBe("quarantine");
  });

  it("exposes org-wide health logs and production", async () => {
    const { farmId } = await makeFarmAndField();
    const animal = await client.post("/api/livestock/animals").send({
      organizationId: org,
      farmId,
      tagNumber: "CW-200",
      name: "Rosie",
      species: "cattle",
      sex: "female",
    });

    await client.post("/api/livestock/health-logs").send({
      organizationId: org,
      animalId: animal.body.id,
      logType: "vaccination",
      loggedAt: "2026-09-01T09:00:00Z",
    });
    await client.post("/api/livestock/production").send({
      organizationId: org,
      animalId: animal.body.id,
      productionType: "milk",
      quantity: 24.5,
      unit: "L",
      recordedAt: "2026-09-02T06:00:00Z",
    });

    const logs = await client.get(`/api/livestock/health-logs?organizationId=${org}`);
    expect(logs.status).toBe(200);
    expect(logs.body[0].animal.tagNumber).toBe("CW-200");

    const production = await client.get(`/api/livestock/production?organizationId=${org}`);
    expect(production.status).toBe(200);
    expect(Number(production.body[0].quantity)).toBe(24.5);
  });
});

describe("reports", () => {
  it("computes the financial summary from recorded transactions", async () => {
    const { farmId } = await makeFarmAndField();

    await client.post("/api/finances/transactions").send({
      organizationId: org,
      farmId,
      transactionType: "income",
      category: "crop_sales",
      description: "Maize sale",
      amount: 5000,
      transactionDate: "2026-09-01",
    });
    await client.post("/api/finances/transactions").send({
      organizationId: org,
      farmId,
      transactionType: "expense",
      category: "fertilizer",
      description: "NPK",
      amount: 1200,
      transactionDate: "2026-09-02",
    });

    const summary = await client.get(`/api/reports/financial-summary?organizationId=${org}`);
    expect(summary.status).toBe(200);
    expect(summary.body.totals.income).toBe(5000);
    expect(summary.body.totals.expense).toBe(1200);
    expect(summary.body.totals.netProfit).toBe(3800);
    expect(summary.body.totals.profitMargin).toBe(76);

    const dashboard = await client.get(`/api/reports/dashboard?organizationId=${org}`);
    expect(dashboard.body.finance.netProfit).toBe(3800);
  });
});

describe("apiary", () => {
  it("rolls an inspection forward onto the hive and apiary", async () => {
    const { farmId } = await makeFarmAndField();

    const apiary = await client.post("/api/apiary").send({
      organizationId: org,
      farmId,
      name: "Apiary Ridge",
    });
    const hive = await client.post("/api/apiary/hives").send({
      organizationId: org,
      apiaryId: apiary.body.id,
      code: "H-014",
      supers: 2,
    });

    await client.post("/api/apiary/inspections").send({
      organizationId: org,
      hiveId: hive.body.id,
      queenStatus: "Sighted",
      supers: 4,
      varroaCount: 1,
      inspectedAt: "2026-09-06T09:00:00Z",
    });

    const hives = await client.get(`/api/apiary/hives?organizationId=${org}`);
    expect(hives.body[0].supers).toBe(4);
    expect(Number(hives.body[0].varroaCount)).toBe(1);

    const apiaries = await client.get(`/api/apiary?organizationId=${org}`);
    expect(apiaries.body[0].lastInspectedAt).toContain("2026-09-06");
  });
});

describe("orchards and poultry", () => {
  it("derives fruit harvest totals", async () => {
    const { farmId } = await makeFarmAndField();

    const block = await client.post("/api/orchards").send({
      organizationId: org,
      farmId,
      name: "Hass South",
      variety: "Hass",
      treeCount: 420,
      status: "bearing",
    });

    const pick = await client.post("/api/orchards/fruit-harvests").send({
      organizationId: org,
      orchardBlockId: block.body.id,
      batchCode: "FB-1",
      exportKg: 1840,
      localKg: 620,
      blemishedKg: 96,
      pickedAt: "2026-09-03",
    });

    expect(pick.status).toBe(201);
    expect(Number(pick.body.totalKg)).toBe(2556);
  });

  it("counts saleable eggs and excludes breakages", async () => {
    const { farmId } = await makeFarmAndField();

    const flock = await client.post("/api/poultry").send({
      organizationId: org,
      farmId,
      code: "B-09",
      flockType: "layer",
      stage: "laying",
      initialCount: 720,
    });
    // currentCount defaults to the placed birds.
    expect(flock.body.currentCount).toBe(720);

    const collection = await client.post("/api/poultry/egg-collections").send({
      organizationId: org,
      flockId: flock.body.id,
      large: 320,
      medium: 180,
      small: 60,
      broken: 5,
      collectedAt: "2026-09-06",
    });

    expect(collection.body.totalEggs).toBe(560);
    expect(collection.body.broken).toBe(5);
  });
});

describe("marketplace listings", () => {
  it("stamps listedAt when a listing goes live and supports withdrawal", async () => {
    const created = await client.post("/api/marketplace/listings").send({
      organizationId: org,
      title: "Maize — 2480kg",
      quantity: 2480,
      unit: "kg",
      askPricePerUnit: 1.2,
      status: "live",
    });

    expect(created.status).toBe(201);
    expect(created.body.listedAt).toBeTruthy();

    const withdrawn = await client
      .patch(`/api/marketplace/listings/${created.body.id}`)
      .send({ organizationId: org, status: "withdrawn" });

    expect(withdrawn.body.status).toBe("withdrawn");
  });

  it("defaults a new listing to draft with no listedAt", async () => {
    const res = await client.post("/api/marketplace/listings").send({
      organizationId: org,
      title: "Draft batch",
      quantity: 100,
      unit: "kg",
      askPricePerUnit: 2,
    });

    expect(res.body.status).toBe("draft");
    expect(res.body.listedAt).toBeNull();
  });
});
