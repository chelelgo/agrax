import { Router, Response } from "express";
import { z } from "zod";
import { AppDataSource } from "../config/data-source.js";
import { MarketplaceListing } from "../entities/Marketplace.js";
import { Harvest } from "../entities/Harvest.js";
import { OrgRole, ListingStatus } from "../entities/enums.js";
import {
  AuthenticatedRequest,
  requireOrgRoleFromParam,
  asyncHandler,
  AppError,
} from "../middleware/index.js";

export const marketplaceRoutes: Router = Router();

const READ_ROLES = [
  OrgRole.OWNER,
  OrgRole.MANAGER,
  OrgRole.WORKER,
  OrgRole.ACCOUNTANT,
  OrgRole.VET,
  OrgRole.VIEWER,
] as const;

const WRITE_ROLES = [OrgRole.OWNER, OrgRole.MANAGER, OrgRole.ACCOUNTANT] as const;

function orgOf(req: AuthenticatedRequest): string {
  const orgId =
    (req.query.organizationId as string) || req.body?.organizationId || req.user?.activeOrganizationId;
  if (!orgId) throw new AppError(400, "Organization ID required");
  return orgId;
}

const createListingSchema = z.object({
  harvestId: z.string().uuid().optional(),
  title: z.string().min(1).max(200),
  category: z.string().optional(),
  description: z.string().optional(),
  quantity: z.number().positive(),
  unit: z.string().default("kg"),
  askPricePerUnit: z.number().nonnegative(),
  currency: z.string().default("USD"),
  status: z.nativeEnum(ListingStatus).optional(),
  location: z.string().optional(),
});

const updateListingSchema = createListingSchema.partial();

marketplaceRoutes.get(
  "/listings",
  requireOrgRoleFromParam("organizationId", ...READ_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = orgOf(req);
    const qb = AppDataSource.getRepository(MarketplaceListing)
      .createQueryBuilder("listing")
      .leftJoinAndSelect("listing.harvest", "harvest")
      .where("listing.organizationId = :orgId", { orgId });

    if (req.query.status) {
      qb.andWhere("listing.status = :status", { status: req.query.status });
    }
    if (req.query.harvestId) {
      qb.andWhere("listing.harvestId = :harvestId", { harvestId: req.query.harvestId });
    }

    res.json(await qb.orderBy("listing.createdAt", "DESC").getMany());
  }),
);

marketplaceRoutes.get(
  "/listings/:listingId",
  requireOrgRoleFromParam("organizationId", ...READ_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = orgOf(req);
    const listing = await AppDataSource.getRepository(MarketplaceListing).findOne({
      where: { id: req.params.listingId, organizationId: orgId },
      relations: ["harvest", "creator"],
    });
    if (!listing) throw new AppError(404, "Listing not found");
    res.json(listing);
  }),
);

marketplaceRoutes.post(
  "/listings",
  requireOrgRoleFromParam("organizationId", ...WRITE_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = orgOf(req);
    const data = createListingSchema.parse(req.body);

    if (data.harvestId) {
      const harvest = await AppDataSource.getRepository(Harvest).findOne({
        where: { id: data.harvestId, organizationId: orgId },
      });
      if (!harvest) throw new AppError(404, "Harvest not found");
    }

    const repo = AppDataSource.getRepository(MarketplaceListing);
    const status = data.status ?? ListingStatus.DRAFT;
    const listing = repo.create({
      ...data,
      organizationId: orgId,
      createdBy: req.user!.id,
      status,
      listedAt: status === ListingStatus.LIVE ? new Date() : null,
    });
    await repo.save(listing);

    res.status(201).json(listing);
  }),
);

marketplaceRoutes.patch(
  "/listings/:listingId",
  requireOrgRoleFromParam("organizationId", ...WRITE_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = orgOf(req);
    const data = updateListingSchema.parse(req.body);

    const repo = AppDataSource.getRepository(MarketplaceListing);
    const listing = await repo.findOne({
      where: { id: req.params.listingId, organizationId: orgId },
    });
    if (!listing) throw new AppError(404, "Listing not found");

    const updateData: Record<string, unknown> = { ...data };
    // Stamp listedAt the first time a listing actually goes live.
    if (data.status === ListingStatus.LIVE && !listing.listedAt) {
      updateData.listedAt = new Date();
    }

    Object.assign(listing, updateData);
    await repo.save(listing);

    res.json(listing);
  }),
);

marketplaceRoutes.delete(
  "/listings/:listingId",
  requireOrgRoleFromParam("organizationId", OrgRole.OWNER, OrgRole.MANAGER),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = orgOf(req);
    const result = await AppDataSource.getRepository(MarketplaceListing).delete({
      id: req.params.listingId,
      organizationId: orgId,
    });
    if (result.affected === 0) throw new AppError(404, "Listing not found");
    res.status(204).send();
  }),
);
