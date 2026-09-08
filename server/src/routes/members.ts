import { Router, Response } from "express";
import { z } from "zod";
import { AppDataSource } from "../config/data-source.js";
import { OrganizationMember } from "../entities/OrganizationMember.js";
import { Profile } from "../entities/Profile.js";
import { Organization } from "../entities/Organization.js";
import { Invitation, InvitationStatus } from "../entities/Invitation.js";
import { OrgRole } from "../entities/enums.js";
import {
  AuthenticatedRequest,
  requireOrgRoleFromParam,
  asyncHandler,
  AppError,
} from "../middleware/index.js";
import crypto from "crypto";
import { queueInvitationEmail } from "../services/email/index.js";

export const memberRoutes: Router = Router();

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

/** How long an invitation stays valid. */
const INVITATION_TTL_DAYS = 7;

// Invite a member by email. The address does not need an Agrax account yet:
// the invitation is redeemed when they register or sign in from the link.
memberRoutes.post(
  "/:organizationId/invite",
  requireOrgRoleFromParam("organizationId", OrgRole.OWNER, OrgRole.MANAGER),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const data = inviteMemberSchema.parse(req.body);
    const organizationId = req.params.organizationId;
    const email = data.email.toLowerCase();

    const organization = await AppDataSource.getRepository(Organization).findOne({
      where: { id: organizationId },
    });
    if (!organization) {
      throw new AppError(404, "Organization not found");
    }

    const profileRepo = AppDataSource.getRepository(Profile);
    const invitee = await profileRepo.findOne({ where: { email } });

    if (invitee) {
      const existingMember = await AppDataSource.getRepository(OrganizationMember).findOne({
        where: { organizationId, userId: invitee.id },
      });
      if (existingMember) {
        throw new AppError(409, "User is already a member");
      }
    }

    const invitationRepo = AppDataSource.getRepository(Invitation);

    // Re-inviting the same address supersedes the previous pending invitation
    // rather than leaving two live tokens for one seat.
    await invitationRepo.update(
      { organizationId, email, status: InvitationStatus.PENDING },
      { status: InvitationStatus.REVOKED },
    );

    const token = crypto.randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + INVITATION_TTL_DAYS * 24 * 60 * 60 * 1000);

    const invitation = invitationRepo.create({
      organizationId,
      email,
      role: data.role,
      token,
      status: InvitationStatus.PENDING,
      invitedBy: req.user!.id,
      expiresAt,
    });
    await invitationRepo.save(invitation);

    await queueInvitationEmail({
      to: email,
      organizationName: organization.name,
      inviterName: req.user?.profile?.fullName ?? null,
      role: data.role,
      token,
      expiresInDays: INVITATION_TTL_DAYS,
      isNewUser: !invitee,
    });

    // The token is deliberately not returned: possession of it grants access to
    // the organization, and it belongs only in the invitee's inbox.
    res.status(201).json({
      id: invitation.id,
      organizationId,
      email,
      role: invitation.role,
      status: invitation.status,
      expiresAt: invitation.expiresAt,
      invitedExistingUser: !!invitee,
    });
  }),
);

// List invitations for an organization.
memberRoutes.get(
  "/:organizationId/invitations",
  requireOrgRoleFromParam("organizationId", OrgRole.OWNER, OrgRole.MANAGER),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const invitations = await AppDataSource.getRepository(Invitation).find({
      where: { organizationId: req.params.organizationId },
      order: { createdAt: "DESC" },
    });

    // Tokens never leave the server.
    res.json(
      invitations.map(({ token: _token, ...rest }) => ({
        ...rest,
        // Surface expiry without needing a background sweep.
        status:
          rest.status === InvitationStatus.PENDING && rest.expiresAt < new Date()
            ? InvitationStatus.EXPIRED
            : rest.status,
      })),
    );
  }),
);

// Revoke a pending invitation.
memberRoutes.delete(
  "/:organizationId/invitations/:invitationId",
  requireOrgRoleFromParam("organizationId", OrgRole.OWNER, OrgRole.MANAGER),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const invitationRepo = AppDataSource.getRepository(Invitation);
    const invitation = await invitationRepo.findOne({
      where: { id: req.params.invitationId, organizationId: req.params.organizationId },
    });

    if (!invitation) {
      throw new AppError(404, "Invitation not found");
    }
    if (invitation.status !== InvitationStatus.PENDING) {
      throw new AppError(409, `Invitation is already ${invitation.status}`);
    }

    invitation.status = InvitationStatus.REVOKED;
    await invitationRepo.save(invitation);

    res.status(204).send();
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
