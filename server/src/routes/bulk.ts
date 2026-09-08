import { Router, Response } from "express";
import { z } from "zod";
import { AppDataSource } from "../config/data-source.js";
import { Farm } from "../entities/Farm.js";
import { Animal, LivestockBreed } from "../entities/Livestock.js";
import { InventoryItem } from "../entities/Inventory.js";
import { FinancialTransaction, TransactionType } from "../entities/Finance.js";
import { EggCollection, Flock } from "../entities/Poultry.js";
import {
  OrgRole,
  LivestockSpecies,
  AnimalSex,
  AnimalStatus,
} from "../entities/enums.js";
import { fromCsv } from "../utils/csv.js";
import {
  AuthenticatedRequest,
  requireOrgRoleFromParam,
  asyncHandler,
  AppError,
} from "../middleware/index.js";

export const bulkRoutes: Router = Router();

const MAX_ROWS = 1000;

const numeric = z.coerce.number();

/** CSV cells arrive as strings; an empty cell means "not provided". */
const optionalText = z
  .string()
  .optional()
  .transform((v) => (v === undefined || v === "" ? undefined : v));

const optionalNumeric = z
  .union([z.string(), z.number()])
  .optional()
  .transform((v, ctx) => {
    if (v === undefined || v === "") return undefined;
    const n = typeof v === "number" ? v : Number(v);
    if (!Number.isFinite(n)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Expected a number" });
      return z.NEVER;
    }
    return n;
  });

const inventoryItemRow = z.object({
  sku: z.string().min(1),
  name: z.string().min(1),
  category: z.string().min(1),
  unit: z.string().min(1),
  unitCost: optionalNumeric,
  unitPrice: optionalNumeric,
  reorderLevel: optionalNumeric,
  reorderQuantity: optionalNumeric,
  description: optionalText,
});

const animalRow = z.object({
  tagNumber: z.string().min(1),
  name: z.string().min(1),
  species: z.nativeEnum(LivestockSpecies),
  sex: z.nativeEnum(AnimalSex),
  farm: optionalText,
  farmId: z.string().uuid().optional(),
  breed: optionalText,
  rfidTag: optionalText,
  dateOfBirth: optionalText,
  currentWeightKg: optionalNumeric,
  status: z.nativeEnum(AnimalStatus).optional(),
});

const financialTransactionRow = z.object({
  transactionType: z.nativeEnum(TransactionType),
  category: z.string().min(1),
  description: z.string().min(1),
  amount: numeric,
  transactionDate: z.string().min(1),
  currency: optionalText,
  subCategory: optionalText,
  vendorCustomer: optionalText,
  paymentMethod: optionalText,
  invoiceNumber: optionalText,
  farm: optionalText,
  farmId: z.string().uuid().optional(),
});

const eggCollectionRow = z.object({
  flock: optionalText,
  flockId: z.string().uuid().optional(),
  collectedAt: z.string().min(1),
  large: optionalNumeric,
  medium: optionalNumeric,
  small: optionalNumeric,
  broken: optionalNumeric,
  feedKg: optionalNumeric,
});

export interface RowError {
  /** 1-based index into the submitted rows, matching a spreadsheet's feel. */
  row: number;
  message: string;
}

export interface BulkResult {
  resource: string;
  received: number;
  created: number;
  errors: RowError[];
}

/**
 * Accepts either a JSON array of objects or a CSV document.
 *
 * `Content-Type: text/csv` (or a `csv` string field in a JSON body) is parsed
 * with the shared CSV reader so imports and exports round-trip.
 */
function readRows(req: AuthenticatedRequest): Record<string, unknown>[] {
  const contentType = req.headers["content-type"] ?? "";

  if (contentType.includes("text/csv")) {
    if (typeof req.body !== "string") {
      throw new AppError(400, "Expected a raw CSV body");
    }
    return fromCsv(req.body);
  }

  if (Array.isArray(req.body)) return req.body;
  if (Array.isArray(req.body?.rows)) return req.body.rows;
  if (typeof req.body?.csv === "string") return fromCsv(req.body.csv);

  throw new AppError(
    400,
    "Provide rows as a JSON array, a { rows: [...] } object, a { csv: \"...\" } string, or a text/csv body",
  );
}

function organizationOf(req: AuthenticatedRequest): string {
  const orgId =
    (req.query.organizationId as string) ||
    req.body?.organizationId ||
    req.user?.activeOrganizationId;
  if (!orgId) throw new AppError(400, "Organization ID required");
  return orgId;
}

/** Maps farm names to ids so CSVs can reference farms the way people write them. */
async function farmLookup(orgId: string) {
  const farms = await AppDataSource.getRepository(Farm).find({
    where: { organizationId: orgId },
  });
  const byName = new Map(farms.map((f) => [f.name.toLowerCase(), f.id]));
  const ids = new Set(farms.map((f) => f.id));
  return { byName, ids };
}

/**
 * Runs one import.
 *
 * Rows are validated first and the whole batch is written in a transaction, so
 * a partial import can never leave half a spreadsheet in the database. Any
 * invalid row fails the batch and is reported with its row number.
 */
async function runImport<S extends z.ZodTypeAny>(
  req: AuthenticatedRequest,
  res: Response,
  resource: string,
  schema: S,
  build: (
    rows: z.infer<S>[],
    orgId: string,
    req: AuthenticatedRequest,
  ) => Promise<{ entities: object[]; entityType: Function }>,
) {
  const orgId = organizationOf(req);
  const rows = readRows(req);

  if (rows.length === 0) {
    throw new AppError(400, "No rows to import");
  }
  if (rows.length > MAX_ROWS) {
    throw new AppError(400, `Too many rows: ${rows.length} (max ${MAX_ROWS} per request)`);
  }

  const parsed: z.infer<S>[] = [];
  const errors: RowError[] = [];

  rows.forEach((row, i) => {
    const result = schema.safeParse(row);
    if (result.success) {
      parsed.push(result.data);
    } else {
      errors.push({
        row: i + 1,
        message: result.error.errors
          .map((e) => `${e.path.join(".") || "row"}: ${e.message}`)
          .join("; "),
      });
    }
  });

  if (errors.length > 0) {
    const body: BulkResult = { resource, received: rows.length, created: 0, errors };
    res.status(400).json({ error: "Validation error", ...body });
    return;
  }

  const { entities, entityType } = await build(parsed, orgId, req);

  await AppDataSource.transaction(async (manager) => {
    await manager.save(entityType as never, entities as never);
  });

  const body: BulkResult = {
    resource,
    received: rows.length,
    created: entities.length,
    errors: [],
  };
  res.status(201).json(body);
}

// ============ INVENTORY ITEMS ============

bulkRoutes.post(
  "/inventory-items",
  requireOrgRoleFromParam("organizationId", OrgRole.OWNER, OrgRole.MANAGER),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    await runImport(req, res, "inventory-items", inventoryItemRow, async (rows, orgId) => {
      const repo = AppDataSource.getRepository(InventoryItem);

      const skus = rows.map((r) => r.sku);
      const duplicate = skus.find((s, i) => skus.indexOf(s) !== i);
      if (duplicate) {
        throw new AppError(400, `Duplicate SKU in submitted rows: ${duplicate}`);
      }

      const existing = await repo.find({ where: { organizationId: orgId } });
      const taken = new Set(existing.map((i) => i.sku));
      const clash = skus.find((s) => taken.has(s));
      if (clash) {
        throw new AppError(409, `SKU already exists: ${clash}`);
      }

      return {
        entityType: InventoryItem,
        entities: rows.map((r) =>
          repo.create({
            organizationId: orgId,
            sku: r.sku,
            name: r.name,
            description: r.description ?? null,
            category: r.category as never,
            unit: r.unit as never,
            unitCost: r.unitCost ?? 0,
            unitPrice: r.unitPrice ?? 0,
            reorderLevel: r.reorderLevel ?? 0,
            reorderQuantity: r.reorderQuantity ?? 0,
          }),
        ),
      };
    });
  }),
);

// ============ ANIMALS ============

bulkRoutes.post(
  "/animals",
  requireOrgRoleFromParam("organizationId", OrgRole.OWNER, OrgRole.MANAGER, OrgRole.WORKER),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    await runImport(req, res, "animals", animalRow, async (rows, orgId) => {
      const repo = AppDataSource.getRepository(Animal);
      const farms = await farmLookup(orgId);

      const breeds = await AppDataSource.getRepository(LivestockBreed).find({
        where: { organizationId: orgId },
      });
      const breedByName = new Map(breeds.map((b) => [b.name.toLowerCase(), b.id]));

      const tags = rows.map((r) => r.tagNumber);
      const duplicateTag = tags.find((t, i) => tags.indexOf(t) !== i);
      if (duplicateTag) {
        throw new AppError(400, `Duplicate tag number in submitted rows: ${duplicateTag}`);
      }

      return {
        entityType: Animal,
        entities: rows.map((r, i) => {
          const farmId = r.farmId ?? (r.farm ? farms.byName.get(r.farm.toLowerCase()) : undefined);
          if (!farmId || !farms.ids.has(farmId)) {
            throw new AppError(400, `Row ${i + 1}: unknown farm "${r.farm ?? r.farmId ?? ""}"`);
          }

          const breedId = r.breed ? breedByName.get(r.breed.toLowerCase()) : undefined;
          if (r.breed && !breedId) {
            throw new AppError(400, `Row ${i + 1}: unknown breed "${r.breed}"`);
          }

          return repo.create({
            organizationId: orgId,
            farmId,
            tagNumber: r.tagNumber,
            name: r.name,
            rfidTag: r.rfidTag ?? null,
            species: r.species,
            breedId: breedId ?? null,
            sex: r.sex,
            dateOfBirth: r.dateOfBirth ? new Date(r.dateOfBirth) : null,
            currentWeightKg: r.currentWeightKg ?? null,
            status: r.status ?? AnimalStatus.ACTIVE,
          });
        }),
      };
    });
  }),
);

// ============ FINANCIAL TRANSACTIONS ============

bulkRoutes.post(
  "/financial-transactions",
  requireOrgRoleFromParam("organizationId", OrgRole.OWNER, OrgRole.MANAGER, OrgRole.ACCOUNTANT),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    await runImport(
      req,
      res,
      "financial-transactions",
      financialTransactionRow,
      async (rows, orgId, request) => {
        const repo = AppDataSource.getRepository(FinancialTransaction);
        const farms = await farmLookup(orgId);

        return {
          entityType: FinancialTransaction,
          entities: rows.map((r, i) => {
            const farmId =
              r.farmId ?? (r.farm ? farms.byName.get(r.farm.toLowerCase()) : undefined);
            if ((r.farm || r.farmId) && (!farmId || !farms.ids.has(farmId))) {
              throw new AppError(400, `Row ${i + 1}: unknown farm "${r.farm ?? r.farmId}"`);
            }

            return repo.create({
              organizationId: orgId,
              farmId: farmId ?? null,
              transactionType: r.transactionType,
              category: r.category,
              subCategory: r.subCategory ?? null,
              description: r.description,
              amount: r.amount,
              currency: r.currency ?? "USD",
              exchangeRate: 1,
              amountBaseCurrency: r.amount,
              vendorCustomer: r.vendorCustomer ?? null,
              paymentMethod: r.paymentMethod ?? null,
              invoiceNumber: r.invoiceNumber ?? null,
              transactionDate: new Date(r.transactionDate),
              recordedBy: request.user!.id,
            });
          }),
        };
      },
    );
  }),
);

// ============ EGG COLLECTIONS ============

bulkRoutes.post(
  "/egg-collections",
  requireOrgRoleFromParam("organizationId", OrgRole.OWNER, OrgRole.MANAGER, OrgRole.WORKER),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    await runImport(
      req,
      res,
      "egg-collections",
      eggCollectionRow,
      async (rows, orgId, request) => {
        const repo = AppDataSource.getRepository(EggCollection);

        const flocks = await AppDataSource.getRepository(Flock).find({
          where: { organizationId: orgId },
        });
        const byCode = new Map(flocks.map((f) => [f.code.toLowerCase(), f.id]));
        const ids = new Set(flocks.map((f) => f.id));

        return {
          entityType: EggCollection,
          entities: rows.map((r, i) => {
            const flockId = r.flockId ?? (r.flock ? byCode.get(r.flock.toLowerCase()) : undefined);
            if (!flockId || !ids.has(flockId)) {
              throw new AppError(400, `Row ${i + 1}: unknown flock "${r.flock ?? r.flockId ?? ""}"`);
            }

            const large = r.large ?? 0;
            const medium = r.medium ?? 0;
            const small = r.small ?? 0;

            return repo.create({
              organizationId: orgId,
              flockId,
              large,
              medium,
              small,
              broken: r.broken ?? 0,
              // Breakages are tracked but not counted as saleable.
              totalEggs: large + medium + small,
              feedKg: r.feedKg ?? 0,
              recordedBy: request.user!.id,
              collectedAt: new Date(r.collectedAt),
            });
          }),
        };
      },
    );
  }),
);
