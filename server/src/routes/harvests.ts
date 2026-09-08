import { Router, Response } from "express";
import { z } from "zod";
import { AppDataSource } from "../config/data-source.js";
import { Harvest, HarvestSale } from "../entities/Harvest.js";
import { CropCycle } from "../entities/Crop.js";
import { Field } from "../entities/Farm.js";
import { OrgRole, CropCycleStage } from "../entities/enums.js";
import {
  AuthenticatedRequest,
  requireOrgRoleFromParam,
  asyncHandler,
  AppError,
} from "../middleware/index.js";

export const harvestRoutes: Router = Router();

const createHarvestSchema = z.object({
  cropCycleId: z.string().uuid(),
  fieldId: z.string().uuid(),
  quantity: z.number().positive(),
  unit: z.string().default("kg"),
  moistureContent: z.number().nonnegative().optional(),
  qualityGrade: z.number().min(0).max(100).optional(),
  areaHarvestedHectares: z.number().nonnegative().optional(),
  laborHours: z.number().nonnegative().optional(),
  totalCost: z.number().nonnegative().optional(),
  revenue: z.number().nonnegative().optional(),
  notes: z.string().optional(),
  harvestedAt: z.string().datetime(),
});

const updateHarvestSchema = z.object({
  cropCycleId: z.string().uuid().optional(),
  fieldId: z.string().uuid().optional(),
  quantity: z.number().positive().optional(),
  unit: z.string().optional(),
  moistureContent: z.number().nonnegative().optional(),
  qualityGrade: z.number().min(0).max(100).optional(),
  areaHarvestedHectares: z.number().nonnegative().optional(),
  laborHours: z.number().nonnegative().optional(),
  totalCost: z.number().nonnegative().optional(),
  revenue: z.number().nonnegative().optional(),
  notes: z.string().optional(),
  harvestedAt: z.string().datetime().optional(),
});

const createHarvestSaleSchema = z.object({
  harvestId: z.string().uuid().optional(),
  buyer: z.string().min(1).max(200),
  quantity: z.number().positive(),
  unit: z.string(),
  pricePerUnit: z.number().positive(),
  totalAmount: z.number().positive(),
  paymentTerms: z.string().optional(),
  contractReference: z.string().optional(),
  soldAt: z.string().datetime(),
});

const updateHarvestSaleSchema = z.object({
  harvestId: z.string().uuid().optional().nullable(),
  buyer: z.string().min(1).max(200).optional(),
  quantity: z.number().positive().optional(),
  unit: z.string().optional(),
  pricePerUnit: z.number().positive().optional(),
  totalAmount: z.number().positive().optional(),
  paymentTerms: z.string().optional(),
  contractReference: z.string().optional(),
  soldAt: z.string().datetime().optional(),
});

// ============ HARVESTS ============

harvestRoutes.get(
  "/",
  requireOrgRoleFromParam(
    "organizationId",
    OrgRole.OWNER,
    OrgRole.MANAGER,
    OrgRole.WORKER,
    OrgRole.ACCOUNTANT,
    OrgRole.VET,
    OrgRole.VIEWER,
  ),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.query.organizationId as string || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const harvestRepo = AppDataSource.getRepository(Harvest);
    const harvests = await harvestRepo.find({
      where: { organizationId: orgId },
      relations: ["cropCycle", "field", "recorder", "sales"],
      order: { harvestedAt: "DESC" },
    });

    res.json(harvests);
  }),
);

// ============ HARVEST SALES ============

harvestRoutes.get(
  "/sales",
  requireOrgRoleFromParam(
    "organizationId",
    OrgRole.OWNER,
    OrgRole.MANAGER,
    OrgRole.WORKER,
    OrgRole.ACCOUNTANT,
    OrgRole.VET,
    OrgRole.VIEWER,
  ),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.query.organizationId as string || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const saleRepo = AppDataSource.getRepository(HarvestSale);
    const sales = await saleRepo.find({
      where: { organizationId: orgId },
      relations: ["harvest", "recorder"],
      order: { soldAt: "DESC" },
    });

    res.json(sales);
  }),
);

harvestRoutes.get(
  "/sales/:saleId",
  requireOrgRoleFromParam(
    "organizationId",
    OrgRole.OWNER,
    OrgRole.MANAGER,
    OrgRole.WORKER,
    OrgRole.ACCOUNTANT,
    OrgRole.VET,
    OrgRole.VIEWER,
  ),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.query.organizationId as string || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const saleRepo = AppDataSource.getRepository(HarvestSale);
    const sale = await saleRepo.findOne({
      where: { id: req.params.saleId, organizationId: orgId },
      relations: ["harvest", "recorder"],
    });

    if (!sale) {
      throw new AppError(404, "Harvest sale not found");
    }

    res.json(sale);
  }),
);

harvestRoutes.post(
  "/sales",
  requireOrgRoleFromParam("organizationId", OrgRole.OWNER, OrgRole.MANAGER, OrgRole.ACCOUNTANT),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.body.organizationId || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const data = createHarvestSaleSchema.parse(req.body);

    if (data.harvestId) {
      const harvestRepo = AppDataSource.getRepository(Harvest);
      const harvest = await harvestRepo.findOne({
        where: { id: data.harvestId, organizationId: orgId },
      });
      if (!harvest) {
        throw new AppError(404, "Harvest not found");
      }
    }

    const saleRepo = AppDataSource.getRepository(HarvestSale);
    const sale = saleRepo.create({
      ...data,
      organizationId: orgId,
      recordedBy: req.user!.id,
      soldAt: new Date(data.soldAt),
    });
    await saleRepo.save(sale);

    res.status(201).json(sale);
  }),
);

harvestRoutes.patch(
  "/sales/:saleId",
  requireOrgRoleFromParam("organizationId", OrgRole.OWNER, OrgRole.MANAGER, OrgRole.ACCOUNTANT),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.body.organizationId || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const data = updateHarvestSaleSchema.parse(req.body);

    const saleRepo = AppDataSource.getRepository(HarvestSale);
    const sale = await saleRepo.findOne({
      where: { id: req.params.saleId, organizationId: orgId },
    });

    if (!sale) {
      throw new AppError(404, "Harvest sale not found");
    }

    if (data.harvestId !== undefined) {
      if (data.harvestId) {
        const harvestRepo = AppDataSource.getRepository(Harvest);
        const harvest = await harvestRepo.findOne({
          where: { id: data.harvestId, organizationId: orgId },
        });
        if (!harvest) {
          throw new AppError(404, "Harvest not found");
        }
      }
    }

    const updateData: Record<string, unknown> = { ...data };
    if (data.soldAt) updateData.soldAt = new Date(data.soldAt);

    Object.assign(sale, updateData);
    await saleRepo.save(sale);

    res.json(sale);
  }),
);

harvestRoutes.delete(
  "/sales/:saleId",
  requireOrgRoleFromParam("organizationId", OrgRole.OWNER, OrgRole.MANAGER, OrgRole.ACCOUNTANT),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.query.organizationId as string || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const saleRepo = AppDataSource.getRepository(HarvestSale);
    const result = await saleRepo.delete({ id: req.params.saleId, organizationId: orgId });

    if (result.affected === 0) {
      throw new AppError(404, "Harvest sale not found");
    }

    res.status(204).send();
  }),
);

// ============ HARVESTS (by id) ============

harvestRoutes.get(
  "/:harvestId",
  requireOrgRoleFromParam(
    "organizationId",
    OrgRole.OWNER,
    OrgRole.MANAGER,
    OrgRole.WORKER,
    OrgRole.ACCOUNTANT,
    OrgRole.VET,
    OrgRole.VIEWER,
  ),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.query.organizationId as string || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const harvestRepo = AppDataSource.getRepository(Harvest);
    const harvest = await harvestRepo.findOne({
      where: { id: req.params.harvestId, organizationId: orgId },
      relations: ["cropCycle", "field", "recorder", "sales"],
    });

    if (!harvest) {
      throw new AppError(404, "Harvest not found");
    }

    res.json(harvest);
  }),
);

harvestRoutes.post(
  "/",
  requireOrgRoleFromParam("organizationId", OrgRole.OWNER, OrgRole.MANAGER, OrgRole.WORKER),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.body.organizationId || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const data = createHarvestSchema.parse(req.body);

    const cycleRepo = AppDataSource.getRepository(CropCycle);
    const cycle = await cycleRepo.findOne({
      where: { id: data.cropCycleId, organizationId: orgId },
    });
    if (!cycle) {
      throw new AppError(404, "Crop cycle not found");
    }

    const fieldRepo = AppDataSource.getRepository(Field);
    const field = await fieldRepo.findOne({
      where: { id: data.fieldId, organizationId: orgId },
    });
    if (!field) {
      throw new AppError(404, "Field not found");
    }

    const harvestRepo = AppDataSource.getRepository(Harvest);
    const harvest = harvestRepo.create({
      ...data,
      organizationId: orgId,
      recordedBy: req.user!.id,
      harvestedAt: new Date(data.harvestedAt),
    });
    await harvestRepo.save(harvest);

    // Update crop cycle stage to HARVESTED
    cycle.stage = CropCycleStage.HARVESTED;
    cycle.harvestedAt = new Date(data.harvestedAt);
    await cycleRepo.save(cycle);

    res.status(201).json(harvest);
  }),
);

harvestRoutes.patch(
  "/:harvestId",
  requireOrgRoleFromParam("organizationId", OrgRole.OWNER, OrgRole.MANAGER),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.body.organizationId || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const data = updateHarvestSchema.parse(req.body);

    const harvestRepo = AppDataSource.getRepository(Harvest);
    const harvest = await harvestRepo.findOne({
      where: { id: req.params.harvestId, organizationId: orgId },
    });

    if (!harvest) {
      throw new AppError(404, "Harvest not found");
    }

    if (data.cropCycleId) {
      const cycleRepo = AppDataSource.getRepository(CropCycle);
      const cycle = await cycleRepo.findOne({
        where: { id: data.cropCycleId, organizationId: orgId },
      });
      if (!cycle) {
        throw new AppError(404, "Crop cycle not found");
      }
    }

    if (data.fieldId) {
      const fieldRepo = AppDataSource.getRepository(Field);
      const field = await fieldRepo.findOne({
        where: { id: data.fieldId, organizationId: orgId },
      });
      if (!field) {
        throw new AppError(404, "Field not found");
      }
    }

    const updateData: Record<string, unknown> = { ...data };
    if (data.harvestedAt) updateData.harvestedAt = new Date(data.harvestedAt);

    Object.assign(harvest, updateData);
    await harvestRepo.save(harvest);

    res.json(harvest);
  }),
);

harvestRoutes.delete(
  "/:harvestId",
  requireOrgRoleFromParam("organizationId", OrgRole.OWNER, OrgRole.MANAGER),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.query.organizationId as string || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const harvestRepo = AppDataSource.getRepository(Harvest);
    const result = await harvestRepo.delete({ id: req.params.harvestId, organizationId: orgId });

    if (result.affected === 0) {
      throw new AppError(404, "Harvest not found");
    }

    res.status(204).send();
  }),
);
