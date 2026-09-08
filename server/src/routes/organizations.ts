import { Router, Response } from "express";
import { z } from "zod";
import { AppDataSource } from "../config/data-source.js";
import { Organization } from "../entities/Organization.js";
import { OrganizationMember } from "../entities/OrganizationMember.js";
import { Profile } from "../entities/Profile.js";
import { OrgRole } from "../entities/enums.js";
import {
  AuthenticatedRequest,
  requireOrgRoleFromParam,
  asyncHandler,
  AppError,
} from "../middleware/index.js";

export const organizationRoutes: Router = Router();

const createOrgSchema = z.object({
  name: z.string().min(1).max(100),
  slug: z
    .string()
    .min(1)
    .max(50)
    .regex(/^[a-z0-9-]+$/),
  country: z.string().optional(),
  currency: z.string().length(3).optional(),
  timezone: z.string().optional(),
});

const updateOrgSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  country: z.string().optional(),
  currency: z.string().length(3).optional(),
  timezone: z.string().optional(),
  logoUrl: z.string().url().optional(),
});

// Get all organizations for current user
organizationRoutes.get(
  "/",
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const memberRepo = AppDataSource.getRepository(OrganizationMember);
    const memberships = await memberRepo.find({
      where: { userId: req.user!.id },
      relations: ["organization"],
    });

    const organizations = memberships.map((m) => ({
      ...m.organization,
      userRole: m.role,
    }));

    res.json(organizations);
  }),
);

// Get organization by ID
organizationRoutes.get(
  "/:organizationId",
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
    const orgRepo = AppDataSource.getRepository(Organization);
    const organization = await orgRepo.findOne({
      where: { id: req.params.organizationId },
    });

    if (!organization) {
      throw new AppError(404, "Organization not found");
    }

    res.json(organization);
  }),
);

// Create organization
organizationRoutes.post(
  "/",
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const data = createOrgSchema.parse(req.body);

    // Check slug uniqueness
    const existing = await AppDataSource.getRepository(Organization).findOne({
      where: { slug: data.slug },
    });
    if (existing) {
      throw new AppError(409, "Slug already taken");
    }

    const orgRepo = AppDataSource.getRepository(Organization);
    const organization = orgRepo.create({
      ...data,
      createdBy: req.user!.id,
    });
    await orgRepo.save(organization);

    // Add creator as owner
    const memberRepo = AppDataSource.getRepository(OrganizationMember);
    const member = memberRepo.create({
      organizationId: organization.id,
      userId: req.user!.id,
      role: OrgRole.OWNER,
    });
    await memberRepo.save(member);

    res.status(201).json(organization);
  }),
);

// Update organization
organizationRoutes.patch(
  "/:organizationId",
  requireOrgRoleFromParam("organizationId", OrgRole.OWNER, OrgRole.MANAGER),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const data = updateOrgSchema.parse(req.body);

    const orgRepo = AppDataSource.getRepository(Organization);
    const organization = await orgRepo.findOne({
      where: { id: req.params.organizationId },
    });

    if (!organization) {
      throw new AppError(404, "Organization not found");
    }

    Object.assign(organization, data);
    await orgRepo.save(organization);

    res.json(organization);
  }),
);

// Delete organization
organizationRoutes.delete(
  "/:organizationId",
  requireOrgRoleFromParam("organizationId", OrgRole.OWNER),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgRepo = AppDataSource.getRepository(Organization);
    const result = await orgRepo.delete(req.params.organizationId);

    if (result.affected === 0) {
      throw new AppError(404, "Organization not found");
    }

    res.status(204).send();
  }),
);

// Switch active organization
organizationRoutes.post(
  "/:organizationId/switch",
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
    const profileRepo = AppDataSource.getRepository(Profile);
    await profileRepo.update(req.user!.id, {
      activeOrganizationId: req.params.organizationId,
    });

    res.json({
      message: "Active organization switched",
      activeOrganizationId: req.params.organizationId,
    });
  }),
);
