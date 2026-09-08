import { Router, Response } from "express";
import { z } from "zod";
import { AppDataSource } from "../config/data-source.js";
import { CropCycle, CropVariety, CropActivity } from "../entities/Crop.js";
import { Field } from "../entities/Farm.js";
import { OrgRole, CropCycleStage } from "../entities/enums.js";
import {
  AuthenticatedRequest,
  requireOrgRoleFromParam,
  asyncHandler,
  AppError,
} from "../middleware/index.js";

export const cropRoutes: Router = Router();

const createCropVarietySchema = z.object({
  name: z.string().min(1).max(100),
  cropType: z.string().min(1).max(50),
  description: z.string().optional(),
  daysToMaturity: z.number().int().positive().optional(),
  daysToFlowering: z.number().int().positive().optional(),
  expectedYieldKgPerHectare: z.number().nonnegative().optional(),
  seedRateKgPerHectare: z.number().nonnegative().optional(),
  characteristics: z.record(z.any()).optional(),
});

const updateCropVarietySchema = z.object({
  name: z.string().min(1).max(100).optional(),
  cropType: z.string().min(1).max(50).optional(),
  description: z.string().optional(),
  daysToMaturity: z.number().int().positive().optional(),
  daysToFlowering: z.number().int().positive().optional(),
  expectedYieldKgPerHectare: z.number().nonnegative().optional(),
  seedRateKgPerHectare: z.number().nonnegative().optional(),
  characteristics: z.record(z.any()).optional(),
  isActive: z.boolean().optional(),
});

const createCropCycleSchema = z.object({
  fieldId: z.string().uuid(),
  varietyId: z.string().uuid(),
  batchName: z.string().max(100).optional(),
  stage: z.nativeEnum(CropCycleStage).optional(),
  plannedPlantDate: z.string().date().optional(),
  plantedAreaHectares: z.number().nonnegative().optional(),
  plantPopulation: z.number().int().nonnegative().optional(),
  notes: z.string().optional(),
});

const updateCropCycleSchema = z.object({
  fieldId: z.string().uuid().optional(),
  varietyId: z.string().uuid().optional(),
  batchName: z.string().max(100).optional(),
  stage: z.nativeEnum(CropCycleStage).optional(),
  plannedPlantDate: z.string().date().optional(),
  plantedAt: z.string().date().optional(),
  emergedAt: z.string().date().optional(),
  floweringAt: z.string().date().optional(),
  harvestedAt: z.string().date().optional(),
  plantedAreaHectares: z.number().nonnegative().optional(),
  plantPopulation: z.number().int().nonnegative().optional(),
  notes: z.string().optional(),
});

const createCropActivitySchema = z.object({
  cropCycleId: z.string().uuid(),
  activityType: z.string().min(1).max(50),
  description: z.string().optional(),
  inputs: z.record(z.any()).optional(),
  cost: z.number().nonnegative().optional(),
  performedAt: z.string().datetime(),
});

const updateCropActivitySchema = z.object({
  activityType: z.string().min(1).max(50).optional(),
  description: z.string().optional(),
  inputs: z.record(z.any()).optional(),
  cost: z.number().nonnegative().optional(),
  performedAt: z.string().datetime().optional(),
});

// ============ CROP VARIETIES ============

// Get all crop varieties for organization
cropRoutes.get(
  "/varieties",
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

    const varietyRepo = AppDataSource.getRepository(CropVariety);
    const varieties = await varietyRepo.find({
      where: { organizationId: orgId, isActive: true },
      order: { cropType: "ASC", name: "ASC" },
    });

    res.json(varieties);
  }),
);

// Get crop variety by ID
cropRoutes.get(
  "/varieties/:varietyId",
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

    const varietyRepo = AppDataSource.getRepository(CropVariety);
    const variety = await varietyRepo.findOne({
      where: { id: req.params.varietyId, organizationId: orgId },
    });

    if (!variety) {
      throw new AppError(404, "Crop variety not found");
    }

    res.json(variety);
  }),
);

// Create crop variety
cropRoutes.post(
  "/varieties",
  requireOrgRoleFromParam("organizationId", OrgRole.OWNER, OrgRole.MANAGER),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.body.organizationId || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const data = createCropVarietySchema.parse(req.body);

    const varietyRepo = AppDataSource.getRepository(CropVariety);
    const variety = varietyRepo.create({
      ...data,
      organizationId: orgId,
    });
    await varietyRepo.save(variety);

    res.status(201).json(variety);
  }),
);

// Update crop variety
cropRoutes.patch(
  "/varieties/:varietyId",
  requireOrgRoleFromParam("organizationId", OrgRole.OWNER, OrgRole.MANAGER),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.body.organizationId || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const data = updateCropVarietySchema.parse(req.body);

    const varietyRepo = AppDataSource.getRepository(CropVariety);
    const variety = await varietyRepo.findOne({
      where: { id: req.params.varietyId, organizationId: orgId },
    });

    if (!variety) {
      throw new AppError(404, "Crop variety not found");
    }

    Object.assign(variety, data);
    await varietyRepo.save(variety);

    res.json(variety);
  }),
);

// Delete crop variety (soft delete - set isActive to false)
cropRoutes.delete(
  "/varieties/:varietyId",
  requireOrgRoleFromParam("organizationId", OrgRole.OWNER, OrgRole.MANAGER),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.query.organizationId as string || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const varietyRepo = AppDataSource.getRepository(CropVariety);
    const variety = await varietyRepo.findOne({
      where: { id: req.params.varietyId, organizationId: orgId },
    });

    if (!variety) {
      throw new AppError(404, "Crop variety not found");
    }

    variety.isActive = false;
    await varietyRepo.save(variety);

    res.status(204).send();
  }),
);

// ============ CROP CYCLES ============

// Get all crop cycles for organization
cropRoutes.get(
  "/cycles",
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

    const cycleRepo = AppDataSource.getRepository(CropCycle);
    const cycles = await cycleRepo.find({
      where: { organizationId: orgId },
      relations: ["field", "variety", "createdByProfile", "activities", "activities.performer"],
      order: { createdAt: "DESC" },
    });

    res.json(cycles);
  }),
);

// Get crop cycle by ID
cropRoutes.get(
  "/cycles/:cycleId",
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

    const cycleRepo = AppDataSource.getRepository(CropCycle);
    const cycle = await cycleRepo.findOne({
      where: { id: req.params.cycleId, organizationId: orgId },
      relations: ["field", "variety", "createdByProfile", "harvests", "activities"],
    });

    if (!cycle) {
      throw new AppError(404, "Crop cycle not found");
    }

    res.json(cycle);
  }),
);

// Create crop cycle
cropRoutes.post(
  "/cycles",
  requireOrgRoleFromParam("organizationId", OrgRole.OWNER, OrgRole.MANAGER),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.body.organizationId || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const data = createCropCycleSchema.parse(req.body);

    const fieldRepo = AppDataSource.getRepository(Field);
    const field = await fieldRepo.findOne({
      where: { id: data.fieldId, organizationId: orgId },
    });
    if (!field) {
      throw new AppError(404, "Field not found");
    }

    const varietyRepo = AppDataSource.getRepository(CropVariety);
    const variety = await varietyRepo.findOne({
      where: { id: data.varietyId, organizationId: orgId },
    });
    if (!variety) {
      throw new AppError(404, "Crop variety not found");
    }

    const cycleRepo = AppDataSource.getRepository(CropCycle);
    const cycle = cycleRepo.create({
      ...data,
      organizationId: orgId,
      createdBy: req.user!.id,
      plannedPlantDate: data.plannedPlantDate ? new Date(data.plannedPlantDate) : null,
    });
    await cycleRepo.save(cycle);

    res.status(201).json(cycle);
  }),
);

// Update crop cycle
cropRoutes.patch(
  "/cycles/:cycleId",
  requireOrgRoleFromParam("organizationId", OrgRole.OWNER, OrgRole.MANAGER),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.body.organizationId || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const data = updateCropCycleSchema.parse(req.body);

    const cycleRepo = AppDataSource.getRepository(CropCycle);
    const cycle = await cycleRepo.findOne({
      where: { id: req.params.cycleId, organizationId: orgId },
    });

    if (!cycle) {
      throw new AppError(404, "Crop cycle not found");
    }

    // Validate field if provided
    if (data.fieldId) {
      const fieldRepo = AppDataSource.getRepository(Field);
      const field = await fieldRepo.findOne({
        where: { id: data.fieldId, organizationId: orgId },
      });
      if (!field) {
        throw new AppError(404, "Field not found");
      }
    }

    // Validate variety if provided
    if (data.varietyId) {
      const varietyRepo = AppDataSource.getRepository(CropVariety);
      const variety = await varietyRepo.findOne({
        where: { id: data.varietyId, organizationId: orgId },
      });
      if (!variety) {
        throw new AppError(404, "Crop variety not found");
      }
    }

    const updateData: Record<string, unknown> = { ...data };
    if (data.plannedPlantDate) updateData.plannedPlantDate = new Date(data.plannedPlantDate);
    if (data.plantedAt) updateData.plantedAt = new Date(data.plantedAt);
    if (data.emergedAt) updateData.emergedAt = new Date(data.emergedAt);
    if (data.floweringAt) updateData.floweringAt = new Date(data.floweringAt);
    if (data.harvestedAt) updateData.harvestedAt = new Date(data.harvestedAt);

    Object.assign(cycle, updateData);
    await cycleRepo.save(cycle);

    res.json(cycle);
  }),
);

// Delete crop cycle
cropRoutes.delete(
  "/cycles/:cycleId",
  requireOrgRoleFromParam("organizationId", OrgRole.OWNER, OrgRole.MANAGER),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.query.organizationId as string || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const cycleRepo = AppDataSource.getRepository(CropCycle);
    const result = await cycleRepo.delete({ id: req.params.cycleId, organizationId: orgId });

    if (result.affected === 0) {
      throw new AppError(404, "Crop cycle not found");
    }

    res.status(204).send();
  }),
);

// ============ CROP ACTIVITIES ============

// Get activities for a crop cycle
cropRoutes.get(
  "/cycles/:cycleId/activities",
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

    const activityRepo = AppDataSource.getRepository(CropActivity);
    const activities = await activityRepo.find({
      where: { cropCycleId: req.params.cycleId, organizationId: orgId },
      relations: ["performer"],
      order: { performedAt: "DESC" },
    });

    res.json(activities);
  }),
);

// Create crop activity
cropRoutes.post(
  "/activities",
  requireOrgRoleFromParam("organizationId", OrgRole.OWNER, OrgRole.MANAGER, OrgRole.WORKER),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.body.organizationId || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const data = createCropActivitySchema.parse(req.body);

    const cycleRepo = AppDataSource.getRepository(CropCycle);
    const cycle = await cycleRepo.findOne({
      where: { id: data.cropCycleId, organizationId: orgId },
    });
    if (!cycle) {
      throw new AppError(404, "Crop cycle not found");
    }

    const activityRepo = AppDataSource.getRepository(CropActivity);
    const activity = activityRepo.create({
      ...data,
      organizationId: orgId,
      performedBy: req.user!.id,
      performedAt: new Date(data.performedAt),
    });
    await activityRepo.save(activity);

    res.status(201).json(activity);
  }),
);

// Update crop activity
cropRoutes.patch(
  "/activities/:activityId",
  requireOrgRoleFromParam("organizationId", OrgRole.OWNER, OrgRole.MANAGER, OrgRole.WORKER),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.body.organizationId || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const data = updateCropActivitySchema.parse(req.body);

    const activityRepo = AppDataSource.getRepository(CropActivity);
    const activity = await activityRepo.findOne({
      where: { id: req.params.activityId, organizationId: orgId },
    });

    if (!activity) {
      throw new AppError(404, "Crop activity not found");
    }

    const updateData: Record<string, unknown> = { ...data };
    if (data.performedAt) updateData.performedAt = new Date(data.performedAt);

    Object.assign(activity, updateData);
    await activityRepo.save(activity);

    res.json(activity);
  }),
);

// Delete crop activity
cropRoutes.delete(
  "/activities/:activityId",
  requireOrgRoleFromParam("organizationId", OrgRole.OWNER, OrgRole.MANAGER),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.query.organizationId as string || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const activityRepo = AppDataSource.getRepository(CropActivity);
    const result = await activityRepo.delete({ id: req.params.activityId, organizationId: orgId });

    if (result.affected === 0) {
      throw new AppError(404, "Crop activity not found");
    }

    res.status(204).send();
  }),
);