import { Router, Response } from "express";
import { z } from "zod";
import { AppDataSource } from "../config/data-source.js";
import { Animal, LivestockGroup, LivestockBreed, AnimalHealthLog, AnimalProduction } from "../entities/Livestock.js";
import { Farm } from "../entities/Farm.js";
import { OrgRole, LivestockSpecies, AnimalSex, AnimalStatus } from "../entities/enums.js";
import {
  AuthenticatedRequest,
  requireOrgRoleFromParam,
  asyncHandler,
  AppError,
} from "../middleware/index.js";

export const livestockRoutes: Router = Router();

const createLivestockBreedSchema = z.object({
  name: z.string().min(1).max(100),
  species: z.nativeEnum(LivestockSpecies),
  description: z.string().optional(),
  avgAdultWeightKg: z.number().nonnegative().optional(),
  avgMilkYieldPerLactationKg: z.number().int().nonnegative().optional(),
  avgEggsPerYear: z.number().int().nonnegative().optional(),
  characteristics: z.record(z.any()).optional(),
});

const updateLivestockBreedSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  species: z.nativeEnum(LivestockSpecies).optional(),
  description: z.string().optional(),
  avgAdultWeightKg: z.number().nonnegative().optional(),
  avgMilkYieldPerLactationKg: z.number().int().nonnegative().optional(),
  avgEggsPerYear: z.number().int().nonnegative().optional(),
  characteristics: z.record(z.any()).optional(),
  isActive: z.boolean().optional(),
});

const createLivestockGroupSchema = z.object({
  farmId: z.string().uuid(),
  name: z.string().min(1).max(100),
  description: z.string().optional(),
  species: z.nativeEnum(LivestockSpecies),
  breedId: z.string().uuid().optional(),
});

const updateLivestockGroupSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  description: z.string().optional(),
  breedId: z.string().uuid().optional(),
  isActive: z.boolean().optional(),
});

const createAnimalSchema = z.object({
  groupId: z.string().uuid().optional(),
  farmId: z.string().uuid(),
  tagNumber: z.string().min(1).max(50),
  rfidTag: z.string().optional(),
  name: z.string().min(1).max(100),
  species: z.nativeEnum(LivestockSpecies),
  breedId: z.string().uuid().optional(),
  sex: z.nativeEnum(AnimalSex),
  dateOfBirth: z.string().date().optional(),
  // For animals with no known date of birth; ignored when one is given.
  ageDays: z.number().int().nonnegative().optional(),
  currentWeightKg: z.number().nonnegative().optional(),
  status: z.nativeEnum(AnimalStatus).optional(),
  motherId: z.string().uuid().optional(),
  fatherId: z.string().uuid().optional(),
  metadata: z.record(z.any()).optional(),
});

const updateAnimalSchema = z.object({
  groupId: z.string().uuid().optional().nullable(),
  farmId: z.string().uuid().optional(),
  tagNumber: z.string().min(1).max(50).optional(),
  rfidTag: z.string().optional().nullable(),
  name: z.string().min(1).max(100).optional(),
  species: z.nativeEnum(LivestockSpecies).optional(),
  breedId: z.string().uuid().optional().nullable(),
  sex: z.nativeEnum(AnimalSex).optional(),
  dateOfBirth: z.string().date().optional().nullable(),
  currentWeightKg: z.number().nonnegative().optional().nullable(),
  status: z.nativeEnum(AnimalStatus).optional(),
  motherId: z.string().uuid().optional().nullable(),
  fatherId: z.string().uuid().optional().nullable(),
  metadata: z.record(z.any()).optional(),
});

const createAnimalHealthLogSchema = z.object({
  animalId: z.string().uuid(),
  logType: z.string().min(1).max(50),
  diagnosis: z.string().optional(),
  treatment: z.string().optional(),
  // Only the drug name is required: health and breeding records capture
  // medication as a quick free-text entry, with detail filled in when known.
  medications: z.array(z.object({
    name: z.string().min(1),
    dosage: z.string().optional(),
    route: z.string().optional(),
    frequency: z.string().optional(),
    durationDays: z.number().int().positive().optional(),
  })).optional(),
  veterinarian: z.string().optional(),
  cost: z.number().nonnegative().optional(),
  loggedAt: z.string().datetime(),
  followUpAt: z.string().datetime().optional(),
  notes: z.string().optional(),
});

const createAnimalProductionSchema = z.object({
  animalId: z.string().uuid(),
  productionType: z.string().min(1).max(50),
  quantity: z.number().positive(),
  unit: z.string().optional(),
  qualityScore: z.number().min(0).max(100).optional(),
  metadata: z.record(z.any()).optional(),
  recordedAt: z.string().datetime(),
});

// ============ LIVESTOCK BREEDS ============

livestockRoutes.get(
  "/breeds",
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

    const breedRepo = AppDataSource.getRepository(LivestockBreed);
    const breeds = await breedRepo.find({
      where: { organizationId: orgId, isActive: true },
      order: { species: "ASC", name: "ASC" },
    });

    res.json(breeds);
  }),
);

livestockRoutes.get(
  "/breeds/:breedId",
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

    const breedRepo = AppDataSource.getRepository(LivestockBreed);
    const breed = await breedRepo.findOne({
      where: { id: req.params.breedId, organizationId: orgId },
    });

    if (!breed) {
      throw new AppError(404, "Livestock breed not found");
    }

    res.json(breed);
  }),
);

livestockRoutes.post(
  "/breeds",
  requireOrgRoleFromParam("organizationId", OrgRole.OWNER, OrgRole.MANAGER),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.body.organizationId || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const data = createLivestockBreedSchema.parse(req.body);

    const breedRepo = AppDataSource.getRepository(LivestockBreed);
    const breed = breedRepo.create({
      ...data,
      organizationId: orgId,
    });
    await breedRepo.save(breed);

    res.status(201).json(breed);
  }),
);

livestockRoutes.patch(
  "/breeds/:breedId",
  requireOrgRoleFromParam("organizationId", OrgRole.OWNER, OrgRole.MANAGER),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.body.organizationId || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const data = updateLivestockBreedSchema.parse(req.body);

    const breedRepo = AppDataSource.getRepository(LivestockBreed);
    const breed = await breedRepo.findOne({
      where: { id: req.params.breedId, organizationId: orgId },
    });

    if (!breed) {
      throw new AppError(404, "Livestock breed not found");
    }

    Object.assign(breed, data);
    await breedRepo.save(breed);

    res.json(breed);
  }),
);

livestockRoutes.delete(
  "/breeds/:breedId",
  requireOrgRoleFromParam("organizationId", OrgRole.OWNER, OrgRole.MANAGER),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.query.organizationId as string || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const breedRepo = AppDataSource.getRepository(LivestockBreed);
    const breed = await breedRepo.findOne({
      where: { id: req.params.breedId, organizationId: orgId },
    });

    if (!breed) {
      throw new AppError(404, "Livestock breed not found");
    }

    breed.isActive = false;
    await breedRepo.save(breed);

    res.status(204).send();
  }),
);

// ============ LIVESTOCK GROUPS ============

livestockRoutes.get(
  "/groups",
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

    const groupRepo = AppDataSource.getRepository(LivestockGroup);
    const groups = await groupRepo.find({
      where: { organizationId: orgId },
      relations: ["farm", "breed"],
      order: { createdAt: "DESC" },
    });

    res.json(groups);
  }),
);

livestockRoutes.get(
  "/groups/:groupId",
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

    const groupRepo = AppDataSource.getRepository(LivestockGroup);
    const group = await groupRepo.findOne({
      where: { id: req.params.groupId, organizationId: orgId },
      relations: ["farm", "breed", "animals"],
    });

    if (!group) {
      throw new AppError(404, "Livestock group not found");
    }

    res.json(group);
  }),
);

livestockRoutes.post(
  "/groups",
  requireOrgRoleFromParam("organizationId", OrgRole.OWNER, OrgRole.MANAGER),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.body.organizationId || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const data = createLivestockGroupSchema.parse(req.body);

    const farmRepo = AppDataSource.getRepository(Farm);
    const farm = await farmRepo.findOne({
      where: { id: data.farmId, organizationId: orgId },
    });
    if (!farm) {
      throw new AppError(404, "Farm not found");
    }

    if (data.breedId) {
      const breedRepo = AppDataSource.getRepository(LivestockBreed);
      const breed = await breedRepo.findOne({
        where: { id: data.breedId, organizationId: orgId },
      });
      if (!breed) {
        throw new AppError(404, "Breed not found");
      }
    }

    const groupRepo = AppDataSource.getRepository(LivestockGroup);
    const group = groupRepo.create({
      ...data,
      organizationId: orgId,
    });
    await groupRepo.save(group);

    res.status(201).json(group);
  }),
);

livestockRoutes.patch(
  "/groups/:groupId",
  requireOrgRoleFromParam("organizationId", OrgRole.OWNER, OrgRole.MANAGER),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.body.organizationId || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const data = updateLivestockGroupSchema.parse(req.body);

    const groupRepo = AppDataSource.getRepository(LivestockGroup);
    const group = await groupRepo.findOne({
      where: { id: req.params.groupId, organizationId: orgId },
    });

    if (!group) {
      throw new AppError(404, "Livestock group not found");
    }

    if (data.breedId) {
      const breedRepo = AppDataSource.getRepository(LivestockBreed);
      const breed = await breedRepo.findOne({
        where: { id: data.breedId, organizationId: orgId },
      });
      if (!breed) {
        throw new AppError(404, "Breed not found");
      }
    }

    Object.assign(group, data);
    await groupRepo.save(group);

    res.json(group);
  }),
);

livestockRoutes.delete(
  "/groups/:groupId",
  requireOrgRoleFromParam("organizationId", OrgRole.OWNER, OrgRole.MANAGER),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.query.organizationId as string || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const groupRepo = AppDataSource.getRepository(LivestockGroup);
    const result = await groupRepo.delete({ id: req.params.groupId, organizationId: orgId });

    if (result.affected === 0) {
      throw new AppError(404, "Livestock group not found");
    }

    res.status(204).send();
  }),
);

// ============ ANIMALS ============

livestockRoutes.get(
  "/animals",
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

    const animalRepo = AppDataSource.getRepository(Animal);
    const animals = await animalRepo.find({
      where: { organizationId: orgId },
      relations: ["group", "farm", "breed"],
      order: { createdAt: "DESC" },
    });

    res.json(animals);
  }),
);

livestockRoutes.get(
  "/animals/:animalId",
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

    const animalRepo = AppDataSource.getRepository(Animal);
    const animal = await animalRepo.findOne({
      where: { id: req.params.animalId, organizationId: orgId },
      relations: ["group", "farm", "breed", "healthLogs", "productions", "mother", "father"],
    });

    if (!animal) {
      throw new AppError(404, "Animal not found");
    }

    res.json(animal);
  }),
);

livestockRoutes.post(
  "/animals",
  requireOrgRoleFromParam("organizationId", OrgRole.OWNER, OrgRole.MANAGER, OrgRole.WORKER),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.body.organizationId || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const data = createAnimalSchema.parse(req.body);

    const farmRepo = AppDataSource.getRepository(Farm);
    const farm = await farmRepo.findOne({
      where: { id: data.farmId, organizationId: orgId },
    });
    if (!farm) {
      throw new AppError(404, "Farm not found");
    }

    if (data.groupId) {
      const groupRepo = AppDataSource.getRepository(LivestockGroup);
      const group = await groupRepo.findOne({
        where: { id: data.groupId, organizationId: orgId },
      });
      if (!group) {
        throw new AppError(404, "Livestock group not found");
      }
    }

    if (data.breedId) {
      const breedRepo = AppDataSource.getRepository(LivestockBreed);
      const breed = await breedRepo.findOne({
        where: { id: data.breedId, organizationId: orgId },
      });
      if (!breed) {
        throw new AppError(404, "Breed not found");
      }
    }

    // Check tag number uniqueness
    const existingAnimal = await AppDataSource.getRepository(Animal).findOne({
      where: { tagNumber: data.tagNumber, organizationId: orgId },
    });
    if (existingAnimal) {
      throw new AppError(409, "Tag number already exists");
    }

    const animalRepo = AppDataSource.getRepository(Animal);
    const animal = animalRepo.create({
      ...data,
      organizationId: orgId,
      dateOfBirth: data.dateOfBirth ? new Date(data.dateOfBirth) : null,
      ageDays: data.dateOfBirth ? Math.floor((Date.now() - new Date(data.dateOfBirth).getTime()) / (1000 * 60 * 60 * 24)) : (data.ageDays ?? null),
    });
    await animalRepo.save(animal);

    // Update group animal count
    if (data.groupId) {
      const groupRepo = AppDataSource.getRepository(LivestockGroup);
      await groupRepo.increment({ id: data.groupId }, "animalCount", 1);
    }

    res.status(201).json(animal);
  }),
);

livestockRoutes.patch(
  "/animals/:animalId",
  requireOrgRoleFromParam("organizationId", OrgRole.OWNER, OrgRole.MANAGER, OrgRole.WORKER),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.body.organizationId || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const data = updateAnimalSchema.parse(req.body);

    const animalRepo = AppDataSource.getRepository(Animal);
    const animal = await animalRepo.findOne({
      where: { id: req.params.animalId, organizationId: orgId },
    });

    if (!animal) {
      throw new AppError(404, "Animal not found");
    }

    // Validate farm if provided
    if (data.farmId) {
      const farmRepo = AppDataSource.getRepository(Farm);
      const farm = await farmRepo.findOne({
        where: { id: data.farmId, organizationId: orgId },
      });
      if (!farm) {
        throw new AppError(404, "Farm not found");
      }
    }

    // Validate group if provided
    if (data.groupId) {
      const groupRepo = AppDataSource.getRepository(LivestockGroup);
      const group = await groupRepo.findOne({
        where: { id: data.groupId, organizationId: orgId },
      });
      if (!group) {
        throw new AppError(404, "Livestock group not found");
      }
    }

    // Validate breed if provided
    if (data.breedId) {
      const breedRepo = AppDataSource.getRepository(LivestockBreed);
      const breed = await breedRepo.findOne({
        where: { id: data.breedId, organizationId: orgId },
      });
      if (!breed) {
        throw new AppError(404, "Breed not found");
      }
    }

    // Check tag number uniqueness if changed
    if (data.tagNumber && data.tagNumber !== animal.tagNumber) {
      const existingAnimal = await animalRepo.findOne({
        where: { tagNumber: data.tagNumber, organizationId: orgId },
      });
      if (existingAnimal) {
        throw new AppError(409, "Tag number already exists");
      }
    }

    const updateData: Record<string, unknown> = { ...data };
    if (data.dateOfBirth) updateData.dateOfBirth = new Date(data.dateOfBirth);

    Object.assign(animal, updateData);
    await animalRepo.save(animal);

    res.json(animal);
  }),
);

livestockRoutes.delete(
  "/animals/:animalId",
  requireOrgRoleFromParam("organizationId", OrgRole.OWNER, OrgRole.MANAGER),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.query.organizationId as string || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const animalRepo = AppDataSource.getRepository(Animal);
    const animal = await animalRepo.findOne({
      where: { id: req.params.animalId, organizationId: orgId },
    });

    if (!animal) {
      throw new AppError(404, "Animal not found");
    }

    // Update group animal count
    if (animal.groupId) {
      const groupRepo = AppDataSource.getRepository(LivestockGroup);
      await groupRepo.decrement({ id: animal.groupId }, "animalCount", 1);
    }

    const result = await animalRepo.delete({ id: req.params.animalId, organizationId: orgId });

    if (result.affected === 0) {
      throw new AppError(404, "Animal not found");
    }

    res.status(204).send();
  }),
);

// ============ ANIMAL HEALTH LOGS ============

// Org-wide health log feed, for dashboards and the livestock health tab.
livestockRoutes.get(
  "/health-logs",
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
    const orgId = (req.query.organizationId as string) || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const qb = AppDataSource.getRepository(AnimalHealthLog)
      .createQueryBuilder("log")
      .leftJoinAndSelect("log.animal", "animal")
      .leftJoinAndSelect("log.logger", "logger")
      .where("log.organizationId = :orgId", { orgId });

    if (req.query.animalId) {
      qb.andWhere("log.animalId = :animalId", { animalId: req.query.animalId });
    }
    if (req.query.logType) {
      qb.andWhere("log.logType = :logType", { logType: req.query.logType });
    }
    if (req.query.startDate) {
      qb.andWhere("log.loggedAt >= :startDate", { startDate: req.query.startDate });
    }
    if (req.query.endDate) {
      qb.andWhere("log.loggedAt <= :endDate", { endDate: req.query.endDate });
    }

    const logs = await qb.orderBy("log.loggedAt", "DESC").getMany();

    res.json(logs);
  }),
);

livestockRoutes.get(
  "/animals/:animalId/health-logs",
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

    const logRepo = AppDataSource.getRepository(AnimalHealthLog);
    const logs = await logRepo.find({
      where: { animalId: req.params.animalId, organizationId: orgId },
      relations: ["logger"],
      order: { loggedAt: "DESC" },
    });

    res.json(logs);
  }),
);

livestockRoutes.post(
  "/health-logs",
  requireOrgRoleFromParam("organizationId", OrgRole.OWNER, OrgRole.MANAGER, OrgRole.WORKER, OrgRole.VET),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.body.organizationId || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const data = createAnimalHealthLogSchema.parse(req.body);

    const animalRepo = AppDataSource.getRepository(Animal);
    const animal = await animalRepo.findOne({
      where: { id: data.animalId, organizationId: orgId },
    });
    if (!animal) {
      throw new AppError(404, "Animal not found");
    }

    const logRepo = AppDataSource.getRepository(AnimalHealthLog);
    const log = logRepo.create({
      ...data,
      organizationId: orgId,
      loggedBy: req.user!.id,
      loggedAt: new Date(data.loggedAt),
      followUpAt: data.followUpAt ? new Date(data.followUpAt) : null,
    });
    await logRepo.save(log);

    res.status(201).json(log);
  }),
);

// ============ ANIMAL PRODUCTION ============

// Org-wide production feed, for dashboards and production summaries.
livestockRoutes.get(
  "/production",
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
    const orgId = (req.query.organizationId as string) || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const qb = AppDataSource.getRepository(AnimalProduction)
      .createQueryBuilder("production")
      .leftJoinAndSelect("production.animal", "animal")
      .leftJoinAndSelect("production.recorder", "recorder")
      .where("production.organizationId = :orgId", { orgId });

    if (req.query.animalId) {
      qb.andWhere("production.animalId = :animalId", { animalId: req.query.animalId });
    }
    if (req.query.productionType) {
      qb.andWhere("production.productionType = :type", { type: req.query.productionType });
    }
    if (req.query.startDate) {
      qb.andWhere("production.recordedAt >= :startDate", { startDate: req.query.startDate });
    }
    if (req.query.endDate) {
      qb.andWhere("production.recordedAt <= :endDate", { endDate: req.query.endDate });
    }

    const records = await qb.orderBy("production.recordedAt", "DESC").getMany();

    res.json(records);
  }),
);

livestockRoutes.get(
  "/animals/:animalId/production",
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

    const productionRepo = AppDataSource.getRepository(AnimalProduction);
    const productions = await productionRepo.find({
      where: { animalId: req.params.animalId, organizationId: orgId },
      relations: ["recorder"],
      order: { recordedAt: "DESC" },
    });

    res.json(productions);
  }),
);

livestockRoutes.post(
  "/production",
  requireOrgRoleFromParam("organizationId", OrgRole.OWNER, OrgRole.MANAGER, OrgRole.WORKER),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.body.organizationId || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const data = createAnimalProductionSchema.parse(req.body);

    const animalRepo = AppDataSource.getRepository(Animal);
    const animal = await animalRepo.findOne({
      where: { id: data.animalId, organizationId: orgId },
    });
    if (!animal) {
      throw new AppError(404, "Animal not found");
    }

    const productionRepo = AppDataSource.getRepository(AnimalProduction);
    const production = productionRepo.create({
      ...data,
      organizationId: orgId,
      recordedBy: req.user!.id,
      recordedAt: new Date(data.recordedAt),
    });
    await productionRepo.save(production);

    res.status(201).json(production);
  }),
);