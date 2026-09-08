import { Router, Response } from "express";
import { z } from "zod";
import { AppDataSource } from "../config/data-source.js";
import { OrchardBlock, NurseryStock, FruitHarvest } from "../entities/Orchard.js";
import { Farm, Field } from "../entities/Farm.js";
import { OrgRole, OrchardStatus } from "../entities/enums.js";
import {
  AuthenticatedRequest,
  requireOrgRoleFromParam,
  asyncHandler,
  AppError,
} from "../middleware/index.js";

export const orchardRoutes: Router = Router();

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

const createBlockSchema = z.object({
  farmId: z.string().uuid(),
  fieldId: z.string().uuid().optional(),
  name: z.string().min(1).max(120),
  variety: z.string().min(1).max(100),
  treeCount: z.number().int().nonnegative().optional(),
  plantedAt: z.string().optional(),
  graftedAt: z.string().optional(),
  lastPrunedAt: z.string().optional(),
  canopyPercent: z.number().min(0).max(100).optional(),
  yearsToBearing: z.number().nonnegative().optional(),
  status: z.nativeEnum(OrchardStatus).optional(),
  notes: z.string().optional(),
});

const updateBlockSchema = createBlockSchema.partial().omit({ farmId: true });

const createNurserySchema = z.object({
  farmId: z.string().uuid(),
  species: z.string().min(1).max(100),
  rootstock: z.string().optional(),
  purchasedAt: z.string().optional(),
  seedsSown: z.number().int().nonnegative().optional(),
  germinated: z.number().int().nonnegative().optional(),
  bagged: z.number().int().nonnegative().optional(),
  soldToDate: z.number().int().nonnegative().optional(),
  unitPrice: z.number().nonnegative().optional(),
  notes: z.string().optional(),
});

const updateNurserySchema = createNurserySchema.partial().omit({ farmId: true });

const createFruitHarvestSchema = z.object({
  orchardBlockId: z.string().uuid(),
  batchCode: z.string().min(1).max(50),
  exportKg: z.number().nonnegative().optional(),
  localKg: z.number().nonnegative().optional(),
  blemishedKg: z.number().nonnegative().optional(),
  pickedAt: z.string(),
  notes: z.string().optional(),
});

// ============ NURSERY STOCK ============

orchardRoutes.get(
  "/nursery",
  requireOrgRoleFromParam("organizationId", ...READ_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = orgOf(req);
    const stocks = await AppDataSource.getRepository(NurseryStock).find({
      where: { organizationId: orgId },
      relations: ["farm"],
      order: { species: "ASC" },
    });
    res.json(stocks);
  }),
);

orchardRoutes.post(
  "/nursery",
  requireOrgRoleFromParam("organizationId", ...WRITE_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = orgOf(req);
    const data = createNurserySchema.parse(req.body);

    const farm = await AppDataSource.getRepository(Farm).findOne({
      where: { id: data.farmId, organizationId: orgId },
    });
    if (!farm) throw new AppError(404, "Farm not found");

    const repo = AppDataSource.getRepository(NurseryStock);
    const stock = repo.create({
      ...data,
      organizationId: orgId,
      purchasedAt: data.purchasedAt ? new Date(data.purchasedAt) : null,
    });
    await repo.save(stock);

    res.status(201).json(stock);
  }),
);

orchardRoutes.patch(
  "/nursery/:stockId",
  requireOrgRoleFromParam("organizationId", ...WRITE_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = orgOf(req);
    const data = updateNurserySchema.parse(req.body);

    const repo = AppDataSource.getRepository(NurseryStock);
    const stock = await repo.findOne({
      where: { id: req.params.stockId, organizationId: orgId },
    });
    if (!stock) throw new AppError(404, "Nursery stock not found");

    const updateData: Record<string, unknown> = { ...data };
    if (data.purchasedAt) updateData.purchasedAt = new Date(data.purchasedAt);

    Object.assign(stock, updateData);
    await repo.save(stock);

    res.json(stock);
  }),
);

orchardRoutes.delete(
  "/nursery/:stockId",
  requireOrgRoleFromParam("organizationId", ...MANAGE_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = orgOf(req);
    const result = await AppDataSource.getRepository(NurseryStock).delete({
      id: req.params.stockId,
      organizationId: orgId,
    });
    if (result.affected === 0) throw new AppError(404, "Nursery stock not found");
    res.status(204).send();
  }),
);

// ============ FRUIT HARVESTS ============

orchardRoutes.get(
  "/fruit-harvests",
  requireOrgRoleFromParam("organizationId", ...READ_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = orgOf(req);
    const qb = AppDataSource.getRepository(FruitHarvest)
      .createQueryBuilder("harvest")
      .leftJoinAndSelect("harvest.orchardBlock", "block")
      .where("harvest.organizationId = :orgId", { orgId });

    if (req.query.orchardBlockId) {
      qb.andWhere("harvest.orchardBlockId = :blockId", { blockId: req.query.orchardBlockId });
    }
    if (req.query.startDate) {
      qb.andWhere("harvest.pickedAt >= :startDate", { startDate: req.query.startDate });
    }
    if (req.query.endDate) {
      qb.andWhere("harvest.pickedAt <= :endDate", { endDate: req.query.endDate });
    }

    res.json(await qb.orderBy("harvest.pickedAt", "DESC").getMany());
  }),
);

orchardRoutes.post(
  "/fruit-harvests",
  requireOrgRoleFromParam("organizationId", ...WRITE_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = orgOf(req);
    const data = createFruitHarvestSchema.parse(req.body);

    const block = await AppDataSource.getRepository(OrchardBlock).findOne({
      where: { id: data.orchardBlockId, organizationId: orgId },
    });
    if (!block) throw new AppError(404, "Orchard block not found");

    const exportKg = data.exportKg ?? 0;
    const localKg = data.localKg ?? 0;
    const blemishedKg = data.blemishedKg ?? 0;

    const repo = AppDataSource.getRepository(FruitHarvest);
    const harvest = repo.create({
      ...data,
      organizationId: orgId,
      recordedBy: req.user!.id,
      pickedAt: new Date(data.pickedAt),
      totalKg: exportKg + localKg + blemishedKg,
    });
    await repo.save(harvest);

    res.status(201).json(harvest);
  }),
);

// ============ ORCHARD BLOCKS ============

orchardRoutes.get(
  "/",
  requireOrgRoleFromParam("organizationId", ...READ_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = orgOf(req);
    const qb = AppDataSource.getRepository(OrchardBlock)
      .createQueryBuilder("block")
      .leftJoinAndSelect("block.farm", "farm")
      .leftJoinAndSelect("block.field", "field")
      .where("block.organizationId = :orgId", { orgId });

    if (req.query.farmId) {
      qb.andWhere("block.farmId = :farmId", { farmId: req.query.farmId });
    }
    if (req.query.status) {
      qb.andWhere("block.status = :status", { status: req.query.status });
    }

    res.json(await qb.orderBy("block.name", "ASC").getMany());
  }),
);

orchardRoutes.get(
  "/:blockId",
  requireOrgRoleFromParam("organizationId", ...READ_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = orgOf(req);
    const block = await AppDataSource.getRepository(OrchardBlock).findOne({
      where: { id: req.params.blockId, organizationId: orgId },
      relations: ["farm", "field", "harvests"],
    });
    if (!block) throw new AppError(404, "Orchard block not found");
    res.json(block);
  }),
);

orchardRoutes.post(
  "/",
  requireOrgRoleFromParam("organizationId", ...MANAGE_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = orgOf(req);
    const data = createBlockSchema.parse(req.body);

    const farm = await AppDataSource.getRepository(Farm).findOne({
      where: { id: data.farmId, organizationId: orgId },
    });
    if (!farm) throw new AppError(404, "Farm not found");

    if (data.fieldId) {
      const field = await AppDataSource.getRepository(Field).findOne({
        where: { id: data.fieldId, organizationId: orgId },
      });
      if (!field) throw new AppError(404, "Field not found");
    }

    const repo = AppDataSource.getRepository(OrchardBlock);
    const block = repo.create({
      ...data,
      organizationId: orgId,
      plantedAt: data.plantedAt ? new Date(data.plantedAt) : null,
      graftedAt: data.graftedAt ? new Date(data.graftedAt) : null,
      lastPrunedAt: data.lastPrunedAt ? new Date(data.lastPrunedAt) : null,
    });
    await repo.save(block);

    res.status(201).json(block);
  }),
);

orchardRoutes.patch(
  "/:blockId",
  requireOrgRoleFromParam("organizationId", ...WRITE_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = orgOf(req);
    const data = updateBlockSchema.parse(req.body);

    const repo = AppDataSource.getRepository(OrchardBlock);
    const block = await repo.findOne({
      where: { id: req.params.blockId, organizationId: orgId },
    });
    if (!block) throw new AppError(404, "Orchard block not found");

    const updateData: Record<string, unknown> = { ...data };
    if (data.plantedAt) updateData.plantedAt = new Date(data.plantedAt);
    if (data.graftedAt) updateData.graftedAt = new Date(data.graftedAt);
    if (data.lastPrunedAt) updateData.lastPrunedAt = new Date(data.lastPrunedAt);

    Object.assign(block, updateData);
    await repo.save(block);

    res.json(block);
  }),
);

orchardRoutes.delete(
  "/:blockId",
  requireOrgRoleFromParam("organizationId", ...MANAGE_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = orgOf(req);
    const result = await AppDataSource.getRepository(OrchardBlock).delete({
      id: req.params.blockId,
      organizationId: orgId,
    });
    if (result.affected === 0) throw new AppError(404, "Orchard block not found");
    res.status(204).send();
  }),
);
