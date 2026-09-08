import { Router, Response } from "express";
import { AppDataSource } from "../config/data-source.js";
import { Invitation, InvitationStatus } from "../entities/Invitation.js";
import { OrganizationMember } from "../entities/OrganizationMember.js";
import { Profile } from "../entities/Profile.js";
import {
  AuthenticatedRequest,
  asyncHandler,
  AppError,
  authMiddleware,
} from "../middleware/index.js";

export const invitationRoutes: Router = Router();

/**
 * Loads a pending, unexpired invitation by token, marking it expired if its
 * time has passed. Returns null when the token is unusable for any reason —
 * callers report a single generic error so a token cannot be probed.
 */
async function loadUsableInvitation(token: string): Promise<Invitation | null> {
  const repo = AppDataSource.getRepository(Invitation);
  const invitation = await repo.findOne({
    where: { token },
    relations: ["organization", "inviter"],
  });

  if (!invitation || invitation.status !== InvitationStatus.PENDING) {
    return null;
  }

  if (invitation.expiresAt < new Date()) {
    invitation.status = InvitationStatus.EXPIRED;
    await repo.save(invitation);
    return null;
  }

  return invitation;
}

/**
 * Preview an invitation. Deliberately unauthenticated: the recipient follows
 * this link before signing in, and needs to see which farm invited them.
 *
 * Only non-sensitive fields are returned.
 */
invitationRoutes.get(
  "/:token",
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const invitation = await loadUsableInvitation(req.params.token);

    if (!invitation) {
      throw new AppError(404, "This invitation is invalid, expired or already used");
    }

    const hasAccount = await AppDataSource.getRepository(Profile).exists({
      where: { email: invitation.email },
    });

    res.json({
      organizationName: invitation.organization?.name ?? null,
      email: invitation.email,
      role: invitation.role,
      invitedBy: invitation.inviter?.fullName ?? null,
      expiresAt: invitation.expiresAt,
      // Lets the frontend send the visitor to sign-in or registration.
      requiresRegistration: !hasAccount,
    });
  }),
);

/**
 * Accepts an invitation as the signed-in user.
 *
 * The caller's email must match the address the invitation was sent to, so a
 * leaked link cannot be redeemed by a different account.
 */
invitationRoutes.post(
  "/:token/accept",
  authMiddleware,
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const invitation = await loadUsableInvitation(req.params.token);

    if (!invitation) {
      throw new AppError(404, "This invitation is invalid, expired or already used");
    }

    const profileRepo = AppDataSource.getRepository(Profile);
    const profile = await profileRepo.findOne({ where: { id: req.user!.id } });

    if (!profile) {
      throw new AppError(404, "Profile not found");
    }

    if (profile.email.toLowerCase() !== invitation.email.toLowerCase()) {
      throw new AppError(403, "This invitation was sent to a different email address");
    }

    const memberRepo = AppDataSource.getRepository(OrganizationMember);
    const existing = await memberRepo.findOne({
      where: { organizationId: invitation.organizationId, userId: profile.id },
    });

    if (!existing) {
      const member = memberRepo.create({
        organizationId: invitation.organizationId,
        userId: profile.id,
        role: invitation.role,
        invitedBy: invitation.invitedBy,
      });
      await memberRepo.save(member);
    }

    invitation.status = InvitationStatus.ACCEPTED;
    invitation.acceptedAt = new Date();
    invitation.acceptedBy = profile.id;
    await AppDataSource.getRepository(Invitation).save(invitation);

    // Accepting an invitation is normally the point of signing in, so make the
    // new organization active unless the user already has one.
    if (!profile.activeOrganizationId) {
      profile.activeOrganizationId = invitation.organizationId;
      await profileRepo.save(profile);
    }

    res.json({
      organizationId: invitation.organizationId,
      role: invitation.role,
      alreadyMember: !!existing,
    });
  }),
);
