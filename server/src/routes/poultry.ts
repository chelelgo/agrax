import { Router, Response } from "express";
import { z } from "zod";
import { AppDataSource } from "../config/data-source.js";
import { Flock, EggCollection } from "../entities/Poultry.js";
import { Farm } from "../entities/Farm.js";
import { OrgRole, FlockType, FlockStage } from "../entities/enums.js";
import {
  AuthenticatedRequest,
  requireOrgRoleFromParam,
  asyncHandler,
  AppError,
} from "../middleware/index.js";

export const poultryRoutes: Router = Router();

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

function orgOf(req: AuthenticatedRequest): string {
  const orgId =
    (req.query.organizationId as string) || req.body?.organizationId || req.user?.activeOrganizationId;
  if (!orgId) throw new AppError(400, "Organization ID required");
  return orgId;
}

const createFlockSchema = z.object({
  farmId: z.string().uuid(),
  code: z.string().min(1).max(50),
  flockType: z.nativeEnum(FlockType).optional(),
  stage: z.nativeEnum(FlockStage).optional(),
  breed: z.string().optional(),
  initialCount: z.number().int().nonnegative(),
  currentCount: z.number().int().nonnegative().optional(),
  arrivedAt: z.string().optional(),
  feedKgPerDay: z.number().nonnegative().optional(),
  notes: z.string().optional(),
});

const updateFlockSchema = createFlockSchema.partial().omit({ farmId: true }).extend({
  isActive: z.boolean().optional(),
});

const createEggCollectionSchema = z.object({
  flockId: z.string().uuid(),
  large: z.number().int().nonnegative().optional(),
  medium: z.number().int().nonnegative().optional(),
  small: z.number().int().nonnegative().optional(),
  broken: z.number().int().nonnegative().optional(),
  feedKg: z.number().nonnegative().optional(),
  collectedAt: z.string(),
});

// ============ EGG COLLECTIONS ============

poultryRoutes.get(
  "/egg-collections",
  requireOrgRoleFromParam("organizationId", ...READ_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = orgOf(req);
    const qb = AppDataSource.getRepository(EggCollection)
      .createQueryBuilder("collection")
      .leftJoinAndSelect("collection.flock", "flock")
      .where("collection.organizationId = :orgId", { orgId });

    if (req.query.flockId) {
      qb.andWhere("collection.flockId = :flockId", { flockId: req.query.flockId });
    }
    if (req.query.startDate) {
      qb.andWhere("collection.collectedAt >= :startDate", { startDate: req.query.startDate });
    }
    if (req.query.endDate) {
      qb.andWhere("collection.collectedAt <= :endDate", { endDate: req.query.endDate });
    }

    res.json(await qb.orderBy("collection.collectedAt", "DESC").getMany());
  }),
);

poultryRoutes.post(
  "/egg-collections",
  requireOrgRoleFromParam("organizationId", ...WRITE_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = orgOf(req);
    const data = createEggCollectionSchema.parse(req.body);

    const flock = await AppDataSource.getRepository(Flock).findOne({
      where: { id: data.flockId, organizationId: orgId },
    });
    if (!flock) throw new AppError(404, "Flock not found");

    const large = data.large ?? 0;
    const medium = data.medium ?? 0;
    const small = data.small ?? 0;

    const repo = AppDataSource.getRepository(EggCollection);
    const collection = repo.create({
      ...data,
      organizationId: orgId,
      recordedBy: req.user!.id,
      collectedAt: new Date(data.collectedAt),
      // Breakages are recorded but excluded from the saleable total.
      totalEggs: large + medium + small,
    });
    await repo.save(collection);

    res.status(201).json(collection);
  }),
);

poultryRoutes.patch(
  "/egg-collections/:collectionId",
  requireOrgRoleFromParam("organizationId", ...WRITE_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = orgOf(req);
    const data = createEggCollectionSchema.partial().omit({ flockId: true }).parse(req.body);

    const repo = AppDataSource.getRepository(EggCollection);
    const collection = await repo.findOne({
      where: { id: req.params.collectionId, organizationId: orgId },
    });
    if (!collection) throw new AppError(404, "Egg collection not found");

    const updateData: Record<string, unknown> = { ...data };
    if (data.collectedAt) updateData.collectedAt = new Date(data.collectedAt);

    const large = data.large ?? collection.large;
    const medium = data.medium ?? collection.medium;
    const small = data.small ?? collection.small;
    updateData.totalEggs = Number(large) + Number(medium) + Number(small);

    Object.assign(collection, updateData);
    await repo.save(collection);

    res.json(collection);
  }),
);

poultryRoutes.delete(
  "/egg-collections/:collectionId",
  requireOrgRoleFromParam("organizationId", ...MANAGE_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = orgOf(req);
    const result = await AppDataSource.getRepository(EggCollection).delete({
      id: req.params.collectionId,
      organizationId: orgId,
    });
    if (result.affected === 0) throw new AppError(404, "Egg collection not found");
    res.status(204).send();
  }),
);

// ============ FLOCKS ============

poultryRoutes.get(
  "/",
  requireOrgRoleFromParam("organizationId", ...READ_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = orgOf(req);
    const qb = AppDataSource.getRepository(Flock)
      .createQueryBuilder("flock")
      .leftJoinAndSelect("flock.farm", "farm")
      .where("flock.organizationId = :orgId", { orgId });

    if (req.query.farmId) {
      qb.andWhere("flock.farmId = :farmId", { farmId: req.query.farmId });
    }
    if (req.query.flockType) {
      qb.andWhere("flock.flockType = :flockType", { flockType: req.query.flockType });
    }
    if (req.query.stage) {
      qb.andWhere("flock.stage = :stage", { stage: req.query.stage });
    }

    res.json(await qb.orderBy("flock.code", "ASC").getMany());
  }),
);

poultryRoutes.get(
  "/:flockId",
  requireOrgRoleFromParam("organizationId", ...READ_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = orgOf(req);
    const flock = await AppDataSource.getRepository(Flock).findOne({
      where: { id: req.params.flockId, organizationId: orgId },
      relations: ["farm", "eggCollections"],
    });
    if (!flock) throw new AppError(404, "Flock not found");
    res.json(flock);
  }),
);

poultryRoutes.post(
  "/",
  requireOrgRoleFromParam("organizationId", ...MANAGE_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = orgOf(req);
    const data = createFlockSchema.parse(req.body);

    const farm = await AppDataSource.getRepository(Farm).findOne({
      where: { id: data.farmId, organizationId: orgId },
    });
    if (!farm) throw new AppError(404, "Farm not found");

    const repo = AppDataSource.getRepository(Flock);
    const flock = repo.create({
      ...data,
      organizationId: orgId,
      // A new batch is fully alive until mortality is recorded against it.
      currentCount: data.currentCount ?? data.initialCount,
      arrivedAt: data.arrivedAt ? new Date(data.arrivedAt) : null,
    });
    await repo.save(flock);

    res.status(201).json(flock);
  }),
);

poultryRoutes.patch(
  "/:flockId",
  requireOrgRoleFromParam("organizationId", ...WRITE_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = orgOf(req);
    const data = updateFlockSchema.parse(req.body);

    const repo = AppDataSource.getRepository(Flock);
    const flock = await repo.findOne({
      where: { id: req.params.flockId, organizationId: orgId },
    });
    if (!flock) throw new AppError(404, "Flock not found");

    const updateData: Record<string, unknown> = { ...data };
    if (data.arrivedAt) updateData.arrivedAt = new Date(data.arrivedAt);

    Object.assign(flock, updateData);
    await repo.save(flock);

    res.json(flock);
  }),
);

poultryRoutes.delete(
  "/:flockId",
  requireOrgRoleFromParam("organizationId", ...MANAGE_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = orgOf(req);
    const result = await AppDataSource.getRepository(Flock).delete({
      id: req.params.flockId,
      organizationId: orgId,
    });
    if (result.affected === 0) throw new AppError(404, "Flock not found");
    res.status(204).send();
  }),
);
