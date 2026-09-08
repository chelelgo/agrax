import { Router, Response } from "express";
import { z } from "zod";
import { AppDataSource } from "../config/data-source.js";
import { Farm, Field } from "../entities/Farm.js";
import { CropCycle } from "../entities/Crop.js";
import { Animal } from "../entities/Livestock.js";
import { Harvest, HarvestSale } from "../entities/Harvest.js";
import { InventoryItem, InventoryStock } from "../entities/Inventory.js";
import { FinancialTransaction } from "../entities/Finance.js";
import { Task, Worker } from "../entities/Task.js";
import { EggCollection } from "../entities/Poultry.js";
import { FruitHarvest } from "../entities/Orchard.js";
import { HoneyExtraction } from "../entities/Apiary.js";
import { OrgRole } from "../entities/enums.js";
import { toCsv, type CsvRow } from "../utils/csv.js";
import {
  AuthenticatedRequest,
  requireOrgRoleFromParam,
  asyncHandler,
  AppError,
} from "../middleware/index.js";

export const exportRoutes: Router = Router();

const READ_ROLES = [
  OrgRole.OWNER,
  OrgRole.MANAGER,
  OrgRole.WORKER,
  OrgRole.ACCOUNTANT,
  OrgRole.VET,
  OrgRole.VIEWER,
] as const;

/** Finance exports are limited to the roles that can already read finance. */
const FINANCE_ROLES = [
  OrgRole.OWNER,
  OrgRole.MANAGER,
  OrgRole.ACCOUNTANT,
  OrgRole.VIEWER,
] as const;

interface ExportDefinition {
  columns: string[];
  /** Roles allowed to export this resource; defaults to READ_ROLES. */
  roles?: readonly OrgRole[];
  load: (orgId: string) => Promise<CsvRow[]>;
}

const iso = (d: Date | null | undefined) => (d ? new Date(d).toISOString().slice(0, 10) : "");

const EXPORTS: Record<string, ExportDefinition> = {
  farms: {
    columns: ["id", "name", "description", "address", "totalAreaHectares", "timezone", "createdAt"],
    load: async (orgId) => {
      const rows = await AppDataSource.getRepository(Farm).find({
        where: { organizationId: orgId },
        order: { name: "ASC" },
      });
      return rows.map((f) => ({
        id: f.id,
        name: f.name,
        description: f.description,
        address: f.address,
        totalAreaHectares: f.totalAreaHectares,
        timezone: f.timezone,
        createdAt: iso(f.createdAt),
      }));
    },
  },

  fields: {
    columns: ["id", "farm", "name", "areaHectares", "soilType", "irrigationType", "isActive"],
    load: async (orgId) => {
      const rows = await AppDataSource.getRepository(Field).find({
        where: { organizationId: orgId },
        relations: ["farm"],
        order: { name: "ASC" },
      });
      return rows.map((f) => ({
        id: f.id,
        farm: f.farm?.name ?? "",
        name: f.name,
        areaHectares: f.areaHectares,
        soilType: f.soilType,
        irrigationType: f.irrigationType,
        isActive: f.isActive,
      }));
    },
  },

  "crop-cycles": {
    columns: [
      "id", "field", "variety", "stage", "plantedAt", "harvestedAt",
      "plantedAreaHectares", "plantPopulation", "notes",
    ],
    load: async (orgId) => {
      const rows = await AppDataSource.getRepository(CropCycle).find({
        where: { organizationId: orgId },
        relations: ["field", "variety"],
        order: { createdAt: "DESC" },
      });
      return rows.map((c) => ({
        id: c.id,
        field: c.field?.name ?? "",
        variety: c.variety?.name ?? "",
        stage: c.stage,
        plantedAt: iso(c.plantedAt),
        harvestedAt: iso(c.harvestedAt),
        plantedAreaHectares: c.plantedAreaHectares,
        plantPopulation: c.plantPopulation,
        notes: c.notes,
      }));
    },
  },

  animals: {
    columns: [
      "id", "tagNumber", "rfidTag", "name", "species", "breed", "sex",
      "dateOfBirth", "currentWeightKg", "status", "farm",
    ],
    load: async (orgId) => {
      const rows = await AppDataSource.getRepository(Animal).find({
        where: { organizationId: orgId },
        relations: ["breed", "farm"],
        order: { tagNumber: "ASC" },
      });
      return rows.map((a) => ({
        id: a.id,
        tagNumber: a.tagNumber,
        rfidTag: a.rfidTag,
        name: a.name,
        species: a.species,
        breed: a.breed?.name ?? "",
        sex: a.sex,
        dateOfBirth: iso(a.dateOfBirth),
        currentWeightKg: a.currentWeightKg,
        status: a.status,
        farm: a.farm?.name ?? "",
      }));
    },
  },

  harvests: {
    columns: [
      "id", "field", "variety", "quantity", "unit", "qualityGrade",
      "areaHarvestedHectares", "laborHours", "totalCost", "revenue", "harvestedAt",
    ],
    load: async (orgId) => {
      const rows = await AppDataSource.getRepository(Harvest).find({
        where: { organizationId: orgId },
        relations: ["field", "cropCycle", "cropCycle.variety"],
        order: { harvestedAt: "DESC" },
      });
      return rows.map((h) => ({
        id: h.id,
        field: h.field?.name ?? "",
        variety: h.cropCycle?.variety?.name ?? "",
        quantity: h.quantity,
        unit: h.unit,
        qualityGrade: h.qualityGrade,
        areaHarvestedHectares: h.areaHarvestedHectares,
        laborHours: h.laborHours,
        totalCost: h.totalCost,
        revenue: h.revenue,
        harvestedAt: iso(h.harvestedAt),
      }));
    },
  },

  "harvest-sales": {
    columns: [
      "id", "buyer", "quantity", "unit", "pricePerUnit", "totalAmount",
      "paymentTerms", "contractReference", "soldAt",
    ],
    roles: FINANCE_ROLES,
    load: async (orgId) => {
      const rows = await AppDataSource.getRepository(HarvestSale).find({
        where: { organizationId: orgId },
        order: { soldAt: "DESC" },
      });
      return rows.map((s) => ({
        id: s.id,
        buyer: s.buyer,
        quantity: s.quantity,
        unit: s.unit,
        pricePerUnit: s.pricePerUnit,
        totalAmount: s.totalAmount,
        paymentTerms: s.paymentTerms,
        contractReference: s.contractReference,
        soldAt: iso(s.soldAt),
      }));
    },
  },

  "inventory-items": {
    columns: [
      "id", "sku", "name", "category", "unit", "unitCost", "unitPrice",
      "reorderLevel", "reorderQuantity", "isActive",
    ],
    load: async (orgId) => {
      const rows = await AppDataSource.getRepository(InventoryItem).find({
        where: { organizationId: orgId },
        order: { name: "ASC" },
      });
      return rows.map((i) => ({
        id: i.id,
        sku: i.sku,
        name: i.name,
        category: i.category,
        unit: i.unit,
        unitCost: i.unitCost,
        unitPrice: i.unitPrice,
        reorderLevel: i.reorderLevel,
        reorderQuantity: i.reorderQuantity,
        isActive: i.isActive,
      }));
    },
  },

  "inventory-stocks": {
    columns: [
      "id", "item", "sku", "farm", "location",
      "quantityOnHand", "quantityReserved", "quantityAvailable", "lastCountedAt",
    ],
    load: async (orgId) => {
      const rows = await AppDataSource.getRepository(InventoryStock).find({
        where: { organizationId: orgId },
        relations: ["item", "farm"],
      });
      return rows.map((s) => ({
        id: s.id,
        item: s.item?.name ?? "",
        sku: s.item?.sku ?? "",
        farm: s.farm?.name ?? "",
        location: s.location,
        quantityOnHand: s.quantityOnHand,
        quantityReserved: s.quantityReserved,
        quantityAvailable: s.quantityAvailable,
        lastCountedAt: iso(s.lastCountedAt),
      }));
    },
  },

  "financial-transactions": {
    columns: [
      "id", "transactionDate", "transactionType", "category", "subCategory",
      "description", "amount", "currency", "amountBaseCurrency",
      "vendorCustomer", "paymentMethod", "invoiceNumber", "isReconciled", "farm",
    ],
    roles: FINANCE_ROLES,
    load: async (orgId) => {
      const rows = await AppDataSource.getRepository(FinancialTransaction).find({
        where: { organizationId: orgId },
        relations: ["farm"],
        order: { transactionDate: "DESC" },
      });
      return rows.map((t) => ({
        id: t.id,
        transactionDate: iso(t.transactionDate),
        transactionType: t.transactionType,
        category: t.category,
        subCategory: t.subCategory,
        description: t.description,
        amount: t.amount,
        currency: t.currency,
        amountBaseCurrency: t.amountBaseCurrency,
        vendorCustomer: t.vendorCustomer,
        paymentMethod: t.paymentMethod,
        invoiceNumber: t.invoiceNumber,
        isReconciled: t.isReconciled,
        farm: t.farm?.name ?? "",
      }));
    },
  },

  tasks: {
    columns: [
      "id", "title", "taskType", "status", "priority", "farm", "field",
      "assignee", "scheduledAt", "dueAt", "completedAt", "estimatedHours", "actualHours",
    ],
    load: async (orgId) => {
      const rows = await AppDataSource.getRepository(Task).find({
        where: { organizationId: orgId },
        relations: ["farm", "field", "assignee"],
        order: { createdAt: "DESC" },
      });
      return rows.map((t) => ({
        id: t.id,
        title: t.title,
        taskType: t.taskType,
        status: t.status,
        priority: t.priority,
        farm: t.farm?.name ?? "",
        field: t.field?.name ?? "",
        assignee: t.assignee?.fullName ?? "",
        scheduledAt: iso(t.scheduledAt),
        dueAt: iso(t.dueAt),
        completedAt: iso(t.completedAt),
        estimatedHours: t.estimatedHours,
        actualHours: t.actualHours,
      }));
    },
  },

  workers: {
    columns: [
      "id", "employeeId", "fullName", "phone", "email", "role",
      "employmentType", "hireDate", "status", "hourlyRate", "monthlySalary",
    ],
    roles: FINANCE_ROLES,
    load: async (orgId) => {
      const rows = await AppDataSource.getRepository(Worker).find({
        where: { organizationId: orgId },
        order: { employeeId: "ASC" },
      });
      return rows.map((w) => ({
        id: w.id,
        employeeId: w.employeeId,
        fullName: w.fullName,
        phone: w.phone,
        email: w.email,
        role: w.role,
        employmentType: w.employmentType,
        hireDate: iso(w.hireDate),
        status: w.status,
        hourlyRate: w.hourlyRate,
        monthlySalary: w.monthlySalary,
      }));
    },
  },

  "egg-collections": {
    columns: ["id", "flock", "collectedAt", "large", "medium", "small", "broken", "totalEggs", "feedKg"],
    load: async (orgId) => {
      const rows = await AppDataSource.getRepository(EggCollection).find({
        where: { organizationId: orgId },
        relations: ["flock"],
        order: { collectedAt: "DESC" },
      });
      return rows.map((c) => ({
        id: c.id,
        flock: c.flock?.code ?? "",
        collectedAt: iso(c.collectedAt),
        large: c.large,
        medium: c.medium,
        small: c.small,
        broken: c.broken,
        totalEggs: c.totalEggs,
        feedKg: c.feedKg,
      }));
    },
  },

  "fruit-harvests": {
    columns: ["id", "batchCode", "block", "variety", "exportKg", "localKg", "blemishedKg", "totalKg", "pickedAt"],
    load: async (orgId) => {
      const rows = await AppDataSource.getRepository(FruitHarvest).find({
        where: { organizationId: orgId },
        relations: ["orchardBlock"],
        order: { pickedAt: "DESC" },
      });
      return rows.map((f) => ({
        id: f.id,
        batchCode: f.batchCode,
        block: f.orchardBlock?.name ?? "",
        variety: f.orchardBlock?.variety ?? "",
        exportKg: f.exportKg,
        localKg: f.localKg,
        blemishedKg: f.blemishedKg,
        totalKg: f.totalKg,
        pickedAt: iso(f.pickedAt),
      }));
    },
  },

  "honey-extractions": {
    columns: ["id", "batchCode", "apiary", "honeyKg", "beeswaxKg", "propolisGrams", "royalJellyGrams", "routedTo", "extractedAt"],
    load: async (orgId) => {
      const rows = await AppDataSource.getRepository(HoneyExtraction).find({
        where: { organizationId: orgId },
        relations: ["apiary"],
        order: { extractedAt: "DESC" },
      });
      return rows.map((e) => ({
        id: e.id,
        batchCode: e.batchCode,
        apiary: e.apiary?.name ?? "",
        honeyKg: e.honeyKg,
        beeswaxKg: e.beeswaxKg,
        propolisGrams: e.propolisGrams,
        royalJellyGrams: e.royalJellyGrams,
        routedTo: e.routedTo,
        extractedAt: iso(e.extractedAt),
      }));
    },
  },
};

const resourceParam = z.enum(Object.keys(EXPORTS) as [string, ...string[]]);

/** Lists what can be exported, so a client need not hard-code the set. */
exportRoutes.get(
  "/",
  requireOrgRoleFromParam("organizationId", ...READ_ROLES),
  asyncHandler(async (_req: AuthenticatedRequest, res: Response) => {
    res.json({
      resources: Object.entries(EXPORTS).map(([name, def]) => ({
        resource: name,
        columns: def.columns,
        csv: `/api/exports/${name}.csv`,
        json: `/api/exports/${name}`,
      })),
    });
  }),
);

/**
 * Exports one resource.
 *
 * `/api/exports/animals.csv` streams CSV with a download filename;
 * `/api/exports/animals` returns the same rows as JSON.
 */
exportRoutes.get(
  "/:resource",
  requireOrgRoleFromParam("organizationId", ...READ_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = (req.query.organizationId as string) || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const raw = req.params.resource;
    const wantsCsv = raw.endsWith(".csv");
    const name = wantsCsv ? raw.slice(0, -4) : raw;

    const parsed = resourceParam.safeParse(name);
    if (!parsed.success) {
      throw new AppError(404, `Unknown export resource "${name}"`);
    }

    const definition = EXPORTS[parsed.data];

    // Finance and payroll exports are narrower than the general read roles.
    const allowed = definition.roles ?? READ_ROLES;
    const role = req.user?.orgRoles.get(orgId);
    if (!role || !allowed.includes(role)) {
      throw new AppError(403, "Insufficient permissions for this export");
    }

    const rows = await definition.load(orgId);

    if (!wantsCsv) {
      res.json({ resource: parsed.data, count: rows.length, rows });
      return;
    }

    const csv = toCsv(rows, definition.columns);
    const stamp = new Date().toISOString().slice(0, 10);

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="${parsed.data}-${stamp}.csv"`);
    // Excel needs a BOM to read UTF-8 CSV correctly.
    res.send(`﻿${csv}`);
  }),
);
