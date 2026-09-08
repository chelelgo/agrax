import { DataSource } from "typeorm";
import { SnakeNamingStrategy } from "./naming-strategy.js";
import * as dotenv from "dotenv";

import { Organization } from "../entities/Organization.js";
import { Profile } from "../entities/Profile.js";
import { OrganizationMember } from "../entities/OrganizationMember.js";
import { UserRole } from "../entities/UserRole.js";
import { Farm, Field } from "../entities/Farm.js";
import { CropCycle, CropVariety, CropActivity } from "../entities/Crop.js";
import {
  Animal,
  LivestockGroup,
  LivestockBreed,
  AnimalHealthLog,
  AnimalProduction,
} from "../entities/Livestock.js";
import { Harvest, HarvestSale } from "../entities/Harvest.js";
import {
  InventoryItem,
  InventoryStock,
  InventoryTransaction,
  Supplier,
  PurchaseOrder,
  PurchaseOrderItem,
} from "../entities/Inventory.js";
import {
  FinancialTransaction,
  Account,
  Budget,
  BudgetLine,
  Asset,
  Loan,
} from "../entities/Finance.js";
import { Task, TaskTimeLog, Worker, Attendance, Payroll } from "../entities/Task.js";
import {
  Apiary,
  Hive,
  HiveInspection,
  ForageLog,
  HoneyExtraction,
} from "../entities/Apiary.js";
import { OrchardBlock, NurseryStock, FruitHarvest } from "../entities/Orchard.js";
import { Flock, EggCollection } from "../entities/Poultry.js";
import { MarketplaceListing } from "../entities/Marketplace.js";
import { Invitation } from "../entities/Invitation.js";

import { InitialSchema1724800000000 } from "../migrations/1724800000000-InitialSchema.js";
import { AddPasswordHashToProfiles1724900000000 } from "../migrations/1724900000000-AddPasswordHashToProfiles.js";
import { DomainFeatures1725000000000 } from "../migrations/1725000000000-DomainFeatures.js";
import { AddEmailToProfiles1725100000000 } from "../migrations/1725100000000-AddEmailToProfiles.js";
import { ApiaryOrchardPoultryMarketplace1725200000000 } from "../migrations/1725200000000-ApiaryOrchardPoultryMarketplace.js";
import { ScopeUniqueKeysToOrganization1725300000000 } from "../migrations/1725300000000-ScopeUniqueKeysToOrganization.js";
import { OrganizationInvitations1725400000000 } from "../migrations/1725400000000-OrganizationInvitations.js";

dotenv.config();

// Entities and migrations are imported explicitly rather than globbed: the project
// is ESM and builds to dist/, so a glob that resolves in dev (tsx, .ts sources)
// would miss everything at runtime (node, dist/*.js) and vice versa.
export const entities = [
  Organization,
  Profile,
  OrganizationMember,
  UserRole,
  Farm,
  Field,
  CropVariety,
  CropCycle,
  CropActivity,
  LivestockBreed,
  LivestockGroup,
  Animal,
  AnimalHealthLog,
  AnimalProduction,
  Harvest,
  HarvestSale,
  InventoryItem,
  InventoryStock,
  InventoryTransaction,
  Supplier,
  PurchaseOrder,
  PurchaseOrderItem,
  FinancialTransaction,
  Account,
  Budget,
  BudgetLine,
  Asset,
  Loan,
  Task,
  TaskTimeLog,
  Worker,
  Attendance,
  Payroll,
  Apiary,
  Hive,
  HiveInspection,
  ForageLog,
  HoneyExtraction,
  OrchardBlock,
  NurseryStock,
  FruitHarvest,
  Flock,
  EggCollection,
  MarketplaceListing,
  Invitation,
];

export const migrations = [
  InitialSchema1724800000000,
  AddPasswordHashToProfiles1724900000000,
  DomainFeatures1725000000000,
  AddEmailToProfiles1725100000000,
  ApiaryOrchardPoultryMarketplace1725200000000,
  ScopeUniqueKeysToOrganization1725300000000,
  OrganizationInvitations1725400000000,
];

export const AppDataSource = new DataSource({
  type: "postgres",
  url: process.env.DATABASE_URL,
  synchronize: false,
  logging: process.env.NODE_ENV === "development",
  namingStrategy: new SnakeNamingStrategy(),
  entities,
  migrations,
  subscribers: [],
  ssl: process.env.NODE_ENV === "production" ? { rejectUnauthorized: false } : false,
  extra: {
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
  },
});

export async function initializeDatabase(): Promise<void> {
  try {
    await AppDataSource.initialize();
    console.log("Database connection established");
  } catch (error) {
    console.error("Database connection failed:", error);
    throw error;
  }
}
