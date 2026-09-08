import { Router, Response } from "express";
import { z } from "zod";
import { AppDataSource } from "../config/data-source.js";
import {
  Apiary,
  Hive,
  HiveInspection,
  ForageLog,
  HoneyExtraction,
} from "../entities/Apiary.js";
import { Farm } from "../entities/Farm.js";
import { OrgRole, HiveType, HiveStatus, ForageSeason } from "../entities/enums.js";
import {
  AuthenticatedRequest,
  requireOrgRoleFromParam,
  asyncHandler,
  AppError,
} from "../middleware/index.js";

export const apiaryRoutes: Router = Router();

const READ_ROLES = [
  OrgRole.OWNER,
  OrgRole.MANAGER,
  OrgRole.WORKER,
  OrgRole.ACCOUNTANT,
  OrgRole.VET,
  OrgRole.VIEWER,
] as const;

const WRITE_ROLES = [OrgRole.OWNER, OrgRole.MANAGER, OrgRole.WORKER] as const;
const MANAGE_ROLES = [OrgRole.OWNER, OrgRole.MANAGER] as const;

const createApiarySchema = z.object({
  farmId: z.string().uuid(),
  name: z.string().min(1).max(120),
  description: z.string().optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
});

const updateApiarySchema = createApiarySchema.partial().extend({
  lastInspectedAt: z.string().optional(),
  isActive: z.boolean().optional(),
});

const createHiveSchema = z.object({
  apiaryId: z.string().uuid(),
  code: z.string().min(1).max(50),
  hiveType: z.nativeEnum(HiveType).optional(),
  queenInstalledAt: z.string().optional(),
  temperament: z.string().optional(),
  supers: z.number().int().nonnegative().optional(),
  varroaCount: z.number().nonnegative().optional(),
  status: z.nativeEnum(HiveStatus).optional(),
  notes: z.string().optional(),
});

const updateHiveSchema = createHiveSchema.partial().omit({ apiaryId: true });

const createInspectionSchema = z.object({
  hiveId: z.string().uuid(),
  queenStatus: z.string().optional(),
  supers: z.number().int().nonnegative().optional(),
  pests: z.string().optional(),
  varroaCount: z.number().nonnegative().optional(),
  treatment: z.string().optional(),
  notes: z.string().optional(),
  inspectedAt: z.string().datetime(),
});

const createForageLogSchema = z.object({
  apiaryId: z.string().uuid(),
  flora: z.string().min(1),
  season: z.nativeEnum(ForageSeason).optional(),
  swarmAlert: z.boolean().optional(),
  treatment: z.string().optional(),
  notes: z.string().optional(),
  recordedAt: z.string(),
});

const createExtractionSchema = z.object({
  apiaryId: z.string().uuid(),
  batchCode: z.string().min(1).max(50),
  honeyKg: z.number().nonnegative().optional(),
  beeswaxKg: z.number().nonnegative().optional(),
  propolisGrams: z.number().nonnegative().optional(),
  royalJellyGrams: z.number().nonnegative().optional(),
  routedTo: z.string().optional(),
  extractedAt: z.string(),
});

function orgOf(req: AuthenticatedRequest): string {
  const orgId =
    (req.query.organizationId as string) || req.body?.organizationId || req.user?.activeOrganizationId;
  if (!orgId) throw new AppError(400, "Organization ID required");
  return orgId;
}

// ============ HIVES ============
// Registered before /:apiaryId so the literal segments are not shadowed.

apiaryRoutes.get(
  "/hives",
  requireOrgRoleFromParam("organizationId", ...READ_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = orgOf(req);
    const qb = AppDataSource.getRepository(Hive)
      .createQueryBuilder("hive")
      .leftJoinAndSelect("hive.apiary", "apiary")
      .where("hive.organizationId = :orgId", { orgId });

    if (req.query.apiaryId) {
      qb.andWhere("hive.apiaryId = :apiaryId", { apiaryId: req.query.apiaryId });
    }
    if (req.query.status) {
      qb.andWhere("hive.status = :status", { status: req.query.status });
    }

    res.json(await qb.orderBy("hive.code", "ASC").getMany());
  }),
);

apiaryRoutes.post(
  "/hives",
  requireOrgRoleFromParam("organizationId", ...WRITE_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = orgOf(req);
    const data = createHiveSchema.parse(req.body);

    const apiary = await AppDataSource.getRepository(Apiary).findOne({
      where: { id: data.apiaryId, organizationId: orgId },
    });
    if (!apiary) throw new AppError(404, "Apiary not found");

    const repo = AppDataSource.getRepository(Hive);
    const hive = repo.create({
      ...data,
      organizationId: orgId,
      queenInstalledAt: data.queenInstalledAt ? new Date(data.queenInstalledAt) : null,
    });
    await repo.save(hive);

    res.status(201).json(hive);
  }),
);

apiaryRoutes.patch(
  "/hives/:hiveId",
  requireOrgRoleFromParam("organizationId", ...WRITE_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = orgOf(req);
    const data = updateHiveSchema.parse(req.body);

    const repo = AppDataSource.getRepository(Hive);
    const hive = await repo.findOne({ where: { id: req.params.hiveId, organizationId: orgId } });
    if (!hive) throw new AppError(404, "Hive not found");

    const updateData: Record<string, unknown> = { ...data };
    if (data.queenInstalledAt) updateData.queenInstalledAt = new Date(data.queenInstalledAt);

    Object.assign(hive, updateData);
    await repo.save(hive);

    res.json(hive);
  }),
);

apiaryRoutes.delete(
  "/hives/:hiveId",
  requireOrgRoleFromParam("organizationId", ...MANAGE_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = orgOf(req);
    const result = await AppDataSource.getRepository(Hive).delete({
      id: req.params.hiveId,
      organizationId: orgId,
    });
    if (result.affected === 0) throw new AppError(404, "Hive not found");
    res.status(204).send();
  }),
);

// ============ INSPECTIONS ============

apiaryRoutes.get(
  "/inspections",
  requireOrgRoleFromParam("organizationId", ...READ_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = orgOf(req);
    const qb = AppDataSource.getRepository(HiveInspection)
      .createQueryBuilder("inspection")
      .leftJoinAndSelect("inspection.hive", "hive")
      .leftJoinAndSelect("inspection.inspector", "inspector")
      .where("inspection.organizationId = :orgId", { orgId });

    if (req.query.hiveId) {
      qb.andWhere("inspection.hiveId = :hiveId", { hiveId: req.query.hiveId });
    }

    res.json(await qb.orderBy("inspection.inspectedAt", "DESC").getMany());
  }),
);

apiaryRoutes.post(
  "/inspections",
  requireOrgRoleFromParam("organizationId", ...WRITE_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = orgOf(req);
    const data = createInspectionSchema.parse(req.body);

    const hiveRepo = AppDataSource.getRepository(Hive);
    const hive = await hiveRepo.findOne({ where: { id: data.hiveId, organizationId: orgId } });
    if (!hive) throw new AppError(404, "Hive not found");

    const repo = AppDataSource.getRepository(HiveInspection);
    const inspection = repo.create({
      ...data,
      organizationId: orgId,
      inspectedBy: req.user!.id,
      inspectedAt: new Date(data.inspectedAt),
    });
    await repo.save(inspection);

    // An inspection is the freshest reading of the hive, so roll it forward.
    if (data.supers !== undefined) hive.supers = data.supers;
    if (data.varroaCount !== undefined) hive.varroaCount = data.varroaCount;
    await hiveRepo.save(hive);

    await AppDataSource.getRepository(Apiary).update(
      { id: hive.apiaryId, organizationId: orgId },
      { lastInspectedAt: new Date(data.inspectedAt) },
    );

    res.status(201).json(inspection);
  }),
);

// ============ FORAGE LOGS ============

apiaryRoutes.get(
  "/forage-logs",
  requireOrgRoleFromParam("organizationId", ...READ_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = orgOf(req);
    const qb = AppDataSource.getRepository(ForageLog)
      .createQueryBuilder("log")
      .leftJoinAndSelect("log.apiary", "apiary")
      .where("log.organizationId = :orgId", { orgId });

    if (req.query.apiaryId) {
      qb.andWhere("log.apiaryId = :apiaryId", { apiaryId: req.query.apiaryId });
    }

    res.json(await qb.orderBy("log.recordedAt", "DESC").getMany());
  }),
);

apiaryRoutes.post(
  "/forage-logs",
  requireOrgRoleFromParam("organizationId", ...WRITE_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = orgOf(req);
    const data = createForageLogSchema.parse(req.body);

    const apiary = await AppDataSource.getRepository(Apiary).findOne({
      where: { id: data.apiaryId, organizationId: orgId },
    });
    if (!apiary) throw new AppError(404, "Apiary not found");

    const repo = AppDataSource.getRepository(ForageLog);
    const log = repo.create({
      ...data,
      organizationId: orgId,
      recordedAt: new Date(data.recordedAt),
    });
    await repo.save(log);

    res.status(201).json(log);
  }),
);

// ============ HONEY EXTRACTIONS ============

apiaryRoutes.get(
  "/extractions",
  requireOrgRoleFromParam("organizationId", ...READ_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = orgOf(req);
    const qb = AppDataSource.getRepository(HoneyExtraction)
      .createQueryBuilder("extraction")
      .leftJoinAndSelect("extraction.apiary", "apiary")
      .where("extraction.organizationId = :orgId", { orgId });

    if (req.query.apiaryId) {
      qb.andWhere("extraction.apiaryId = :apiaryId", { apiaryId: req.query.apiaryId });
    }
    if (req.query.startDate) {
      qb.andWhere("extraction.extractedAt >= :startDate", { startDate: req.query.startDate });
    }
    if (req.query.endDate) {
      qb.andWhere("extraction.extractedAt <= :endDate", { endDate: req.query.endDate });
    }

    res.json(await qb.orderBy("extraction.extractedAt", "DESC").getMany());
  }),
);

apiaryRoutes.post(
  "/extractions",
  requireOrgRoleFromParam("organizationId", ...WRITE_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = orgOf(req);
    const data = createExtractionSchema.parse(req.body);

    const apiary = await AppDataSource.getRepository(Apiary).findOne({
      where: { id: data.apiaryId, organizationId: orgId },
    });
    if (!apiary) throw new AppError(404, "Apiary not found");

    const repo = AppDataSource.getRepository(HoneyExtraction);
    const extraction = repo.create({
      ...data,
      organizationId: orgId,
      recordedBy: req.user!.id,
      extractedAt: new Date(data.extractedAt),
    });
    await repo.save(extraction);

    res.status(201).json(extraction);
  }),
);

// ============ APIARIES ============

apiaryRoutes.get(
  "/",
  requireOrgRoleFromParam("organizationId", ...READ_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = orgOf(req);
    const apiaries = await AppDataSource.getRepository(Apiary).find({
      where: { organizationId: orgId },
      relations: ["farm", "hives"],
      order: { name: "ASC" },
    });
    res.json(apiaries);
  }),
);

apiaryRoutes.get(
  "/:apiaryId",
  requireOrgRoleFromParam("organizationId", ...READ_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = orgOf(req);
    const apiary = await AppDataSource.getRepository(Apiary).findOne({
      where: { id: req.params.apiaryId, organizationId: orgId },
      relations: ["farm", "hives", "forageLogs", "extractions"],
    });
    if (!apiary) throw new AppError(404, "Apiary not found");
    res.json(apiary);
  }),
);

apiaryRoutes.post(
  "/",
  requireOrgRoleFromParam("organizationId", ...MANAGE_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = orgOf(req);
    const data = createApiarySchema.parse(req.body);

    const farm = await AppDataSource.getRepository(Farm).findOne({
      where: { id: data.farmId, organizationId: orgId },
    });
    if (!farm) throw new AppError(404, "Farm not found");

    const repo = AppDataSource.getRepository(Apiary);
    const apiary = repo.create({ ...data, organizationId: orgId });
    await repo.save(apiary);

    res.status(201).json(apiary);
  }),
);

apiaryRoutes.patch(
  "/:apiaryId",
  requireOrgRoleFromParam("organizationId", ...MANAGE_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = orgOf(req);
    const data = updateApiarySchema.parse(req.body);

    const repo = AppDataSource.getRepository(Apiary);
    const apiary = await repo.findOne({
      where: { id: req.params.apiaryId, organizationId: orgId },
    });
    if (!apiary) throw new AppError(404, "Apiary not found");

    const updateData: Record<string, unknown> = { ...data };
    if (data.lastInspectedAt) updateData.lastInspectedAt = new Date(data.lastInspectedAt);

    Object.assign(apiary, updateData);
    await repo.save(apiary);

    res.json(apiary);
  }),
);

apiaryRoutes.delete(
  "/:apiaryId",
  requireOrgRoleFromParam("organizationId", ...MANAGE_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = orgOf(req);
    const result = await AppDataSource.getRepository(Apiary).delete({
      id: req.params.apiaryId,
      organizationId: orgId,
    });
    if (result.affected === 0) throw new AppError(404, "Apiary not found");
    res.status(204).send();
  }),
);
