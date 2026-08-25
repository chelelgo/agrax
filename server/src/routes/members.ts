import { Router, Response } from "express";
import { z } from "zod";
import { AppDataSource } from "../config/data-source.js";
import { OrganizationMember } from "../entities/OrganizationMember.js";
import { OrgRole } from "../entities/enums.js";
import {
  AuthenticatedRequest,
  requireOrgRoleFromParam,
  asyncHandler,
  AppError,
} from "../middleware/index.js";

export const memberRoutes = Router();

const inviteMemberSchema = z.object({
  email: z.string().email(),
  role: z.nativeEnum(OrgRole).default(OrgRole.WORKER),
});

const updateMemberSchema = z.object({
  role: z.nativeEnum(OrgRole),
});

// Get organization members
memberRoutes.get(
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
    const memberRepo = AppDataSource.getRepository(OrganizationMember);
    const members = await memberRepo.find({
      where: { organizationId: req.params.organizationId },
    });

    res.json(members);
  }),
);

// Invite member (placeholder - would integrate with email service)
memberRoutes.post(
  "/:organizationId/invite",
  requireOrgRoleFromParam("organizationId", OrgRole.OWNER, OrgRole.MANAGER),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const data = inviteMemberSchema.parse(req.body);

    // In a real app, you'd send an invitation email
    // For now, we'll create the membership directly if user exists
    // or create a pending invitation record

    const existingMember = await AppDataSource.getRepository(OrganizationMember).findOne({
      where: {
        organizationId: req.params.organizationId,
        userId: data.email,
      },
    });

    if (existingMember) {
      throw new AppError(409, "User is already a member");
    }

    const member = AppDataSource.getRepository(OrganizationMember).create({
      organizationId: req.params.organizationId,
      userId: data.email,
      role: data.role,
      invitedBy: req.user!.id,
    });

    await AppDataSource.getRepository(OrganizationMember).save(member);

    res.status(201).json(member);
  }),
);

// Update member role
memberRoutes.patch(
  "/:organizationId/:memberId",
  requireOrgRoleFromParam("organizationId", OrgRole.OWNER, OrgRole.MANAGER),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const data = updateMemberSchema.parse(req.body);

    const memberRepo = AppDataSource.getRepository(OrganizationMember);
    const member = await memberRepo.findOne({
      where: { id: req.params.memberId, organizationId: req.params.organizationId },
    });

    if (!member) {
      throw new AppError(404, "Member not found");
    }

    // Prevent changing owner role
    if (member.role === OrgRole.OWNER) {
      throw new AppError(403, "Cannot change owner role");
    }

    // Prevent non-owners from assigning owner role
    if (
      data.role === OrgRole.OWNER &&
      req.user!.orgRoles.get(req.params.organizationId) !== OrgRole.OWNER
    ) {
      throw new AppError(403, "Only owners can assign owner role");
    }

    member.role = data.role;
    await memberRepo.save(member);

    res.json(member);
  }),
);

// Remove member
memberRoutes.delete(
  "/:organizationId/:memberId",
  requireOrgRoleFromParam("organizationId", OrgRole.OWNER, OrgRole.MANAGER),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const memberRepo = AppDataSource.getRepository(OrganizationMember);
    const member = await memberRepo.findOne({
      where: { id: req.params.memberId, organizationId: req.params.organizationId },
    });

    if (!member) {
      throw new AppError(404, "Member not found");
    }

    // Prevent removing owner
    if (member.role === OrgRole.OWNER) {
      throw new AppError(403, "Cannot remove owner");
    }

    // Managers can only remove workers/viewers
    const requesterRole = req.user!.orgRoles.get(req.params.organizationId);
    if (
      requesterRole === OrgRole.MANAGER &&
      [OrgRole.OWNER, OrgRole.MANAGER, OrgRole.ACCOUNTANT, OrgRole.VET].includes(member.role)
    ) {
      throw new AppError(403, "Insufficient permissions to remove this member");
    }

    await memberRepo.remove(member);
    res.status(204).send();
  }),
);

// Leave organization
memberRoutes.post(
  "/:organizationId/leave",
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
    const memberRepo = AppDataSource.getRepository(OrganizationMember);
    const member = await memberRepo.findOne({
      where: { userId: req.user!.id, organizationId: req.params.organizationId },
    });

    if (!member) {
      throw new AppError(404, "Membership not found");
    }

    // Owner cannot leave without transferring ownership
    if (member.role === OrgRole.OWNER) {
      throw new AppError(403, "Owner must transfer ownership before leaving");
    }

    await memberRepo.remove(member);
    res.status(204).send();
  }),
);
