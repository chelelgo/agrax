import { Router, Response } from "express";
import { z } from "zod";
import { AppDataSource } from "../config/data-source.js";
import { Farm, Field } from "../entities/Farm.js";
import { Organization } from "../entities/Organization.js";
import { OrgRole } from "../entities/enums.js";
import {
  AuthenticatedRequest,
  requireOrgRoleFromParam,
  asyncHandler,
  AppError,
} from "../middleware/index.js";

export const farmRoutes: Router = Router();

const createFarmSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().optional(),
  address: z.string().optional(),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  totalAreaHectares: z.number().nonnegative().optional(),
  timezone: z.string().optional(),
});

const updateFarmSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  description: z.string().optional(),
  address: z.string().optional(),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  totalAreaHectares: z.number().nonnegative().optional(),
  timezone: z.string().optional(),
});

const createFieldSchema = z.object({
  farmId: z.string().uuid(),
  name: z.string().min(1).max(100),
  description: z.string().optional(),
  areaHectares: z.number().nonnegative().optional(),
  soilType: z.string().optional(),
  irrigationType: z.string().optional(),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  boundaryGeoJson: z.record(z.any()).optional(),
});

const updateFieldSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  description: z.string().optional(),
  areaHectares: z.number().nonnegative().optional(),
  soilType: z.string().optional(),
  irrigationType: z.string().optional(),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  boundaryGeoJson: z.record(z.any()).optional(),
  isActive: z.boolean().optional(),
});

// Get all farms for organization
farmRoutes.get(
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

    const farmRepo = AppDataSource.getRepository(Farm);
    const farms = await farmRepo.find({
      where: { organizationId: orgId },
      relations: ["fields", "owner"],
      order: { createdAt: "DESC" },
    });

    res.json(farms);
  }),
);

// Get farm by ID
farmRoutes.get(
  "/:farmId",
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

    const farmRepo = AppDataSource.getRepository(Farm);
    const farm = await farmRepo.findOne({
      where: { id: req.params.farmId, organizationId: orgId },
      relations: ["fields", "owner", "livestockGroups"],
    });

    if (!farm) {
      throw new AppError(404, "Farm not found");
    }

    res.json(farm);
  }),
);

// Create farm
farmRoutes.post(
  "/",
  requireOrgRoleFromParam("organizationId", OrgRole.OWNER, OrgRole.MANAGER),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.body.organizationId || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const data = createFarmSchema.parse(req.body);

    const orgRepo = AppDataSource.getRepository(Organization);
    const org = await orgRepo.findOne({ where: { id: orgId } });
    if (!org) {
      throw new AppError(404, "Organization not found");
    }

    const farmRepo = AppDataSource.getRepository(Farm);
    const farm = farmRepo.create({
      ...data,
      organizationId: orgId,
      ownerId: req.user!.id,
    });
    await farmRepo.save(farm);

    res.status(201).json(farm);
  }),
);

// Update farm
farmRoutes.patch(
  "/:farmId",
  requireOrgRoleFromParam("organizationId", OrgRole.OWNER, OrgRole.MANAGER),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.body.organizationId || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const data = updateFarmSchema.parse(req.body);

    const farmRepo = AppDataSource.getRepository(Farm);
    const farm = await farmRepo.findOne({
      where: { id: req.params.farmId, organizationId: orgId },
    });

    if (!farm) {
      throw new AppError(404, "Farm not found");
    }

    Object.assign(farm, data);
    await farmRepo.save(farm);

    res.json(farm);
  }),
);

// Delete farm
farmRoutes.delete(
  "/:farmId",
  requireOrgRoleFromParam("organizationId", OrgRole.OWNER),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.query.organizationId as string || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const farmRepo = AppDataSource.getRepository(Farm);
    const result = await farmRepo.delete({ id: req.params.farmId, organizationId: orgId });

    if (result.affected === 0) {
      throw new AppError(404, "Farm not found");
    }

    res.status(204).send();
  }),
);

// ============ FIELDS ============

// Get all fields for farm/organization
farmRoutes.get(
  "/:farmId/fields",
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

    const fieldRepo = AppDataSource.getRepository(Field);
    const fields = await fieldRepo.find({
      where: { farmId: req.params.farmId, organizationId: orgId },
      order: { createdAt: "DESC" },
    });

    res.json(fields);
  }),
);

// Get field by ID
farmRoutes.get(
  "/fields/:fieldId",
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

    const fieldRepo = AppDataSource.getRepository(Field);
    const field = await fieldRepo.findOne({
      where: { id: req.params.fieldId, organizationId: orgId },
      relations: ["farm"],
    });

    if (!field) {
      throw new AppError(404, "Field not found");
    }

    res.json(field);
  }),
);

// Create field
farmRoutes.post(
  "/fields",
  requireOrgRoleFromParam("organizationId", OrgRole.OWNER, OrgRole.MANAGER),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.body.organizationId || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const data = createFieldSchema.parse(req.body);

    const farmRepo = AppDataSource.getRepository(Farm);
    const farm = await farmRepo.findOne({
      where: { id: data.farmId, organizationId: orgId },
    });
    if (!farm) {
      throw new AppError(404, "Farm not found");
    }

    const fieldRepo = AppDataSource.getRepository(Field);
    const field = fieldRepo.create({
      ...data,
      organizationId: orgId,
    });
    await fieldRepo.save(field);

    res.status(201).json(field);
  }),
);

// Update field
farmRoutes.patch(
  "/fields/:fieldId",
  requireOrgRoleFromParam("organizationId", OrgRole.OWNER, OrgRole.MANAGER),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.body.organizationId || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const data = updateFieldSchema.parse(req.body);

    const fieldRepo = AppDataSource.getRepository(Field);
    const field = await fieldRepo.findOne({
      where: { id: req.params.fieldId, organizationId: orgId },
    });

    if (!field) {
      throw new AppError(404, "Field not found");
    }

    Object.assign(field, data);
    await fieldRepo.save(field);

    res.json(field);
  }),
);

// Delete field
farmRoutes.delete(
  "/fields/:fieldId",
  requireOrgRoleFromParam("organizationId", OrgRole.OWNER, OrgRole.MANAGER),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.query.organizationId as string || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const fieldRepo = AppDataSource.getRepository(Field);
    const result = await fieldRepo.delete({ id: req.params.fieldId, organizationId: orgId });

    if (result.affected === 0) {
      throw new AppError(404, "Field not found");
    }

    res.status(204).send();
  }),
);