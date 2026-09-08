import { Router, Response } from "express";
import { z } from "zod";
import { AppDataSource } from "../config/data-source.js";
import { Profile } from "../entities/Profile.js";
import { Organization } from "../entities/Organization.js";
import { OrganizationMember } from "../entities/OrganizationMember.js";
import { AuthenticatedRequest, asyncHandler, AppError } from "../middleware/index.js";

export const profileRoutes: Router = Router();

const updateProfileSchema = z.object({
  fullName: z.string().min(1).max(100).optional(),
  phone: z.string().optional(),
  avatarUrl: z.string().url().optional(),
  activeOrganizationId: z.string().uuid().optional(),
});

// Get current user profile
profileRoutes.get(
  "/me",
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const profileRepo = AppDataSource.getRepository(Profile);
    const profile = await profileRepo.findOne({
      where: { id: req.user!.id },
      relations: ["activeOrganization"],
    });

    if (!profile) {
      throw new AppError(404, "Profile not found");
    }

    res.json(profile);
  }),
);

// Update profile
profileRoutes.patch(
  "/me",
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const data = updateProfileSchema.parse(req.body);

    const profileRepo = AppDataSource.getRepository(Profile);
    const profile = await profileRepo.findOne({
      where: { id: req.user!.id },
    });

    if (!profile) {
      throw new AppError(404, "Profile not found");
    }

    // Verify organization membership if switching active org
    if (data.activeOrganizationId) {
      const memberRepo = AppDataSource.getRepository(OrganizationMember);
      const membership = await memberRepo.findOne({
        where: {
          userId: req.user!.id,
          organizationId: data.activeOrganizationId,
        },
      });
      if (!membership) {
        throw new AppError(403, "Not a member of this organization");
      }
    }

    Object.assign(profile, data);
    await profileRepo.save(profile);

    res.json(profile);
  }),
);

// Get all profiles in organization (for members)
profileRoutes.get(
  "/organization/:organizationId",
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    // Verify user is member of organization
    const memberRepo = AppDataSource.getRepository(OrganizationMember);
    const membership = await memberRepo.findOne({
      where: {
        userId: req.user!.id,
        organizationId: req.params.organizationId,
      },
    });

    if (!membership) {
      throw new AppError(403, "Not a member of this organization");
    }

    // Get all members with their profiles
    const members = await memberRepo.find({
      where: { organizationId: req.params.organizationId },
      relations: ["organization"],
    });

    const userIds = members.map((m) => m.userId);
    const profiles = await AppDataSource.getRepository(Profile).find({
      where: { id: userIds as any },
    });

    const profilesMap = new Map(profiles.map((p) => [p.id, p]));
    const result = members.map((m) => ({
      ...m,
      profile: profilesMap.get(m.userId) || null,
    }));

    res.json(result);
  }),
);
