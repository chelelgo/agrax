import { Router, Response } from "express";
import { z } from "zod";
import { AppDataSource } from "../config/data-source.js";
import {
  FinancialTransaction,
  Account,
  Budget,
  BudgetLine,
  Asset,
  Loan,
  TransactionType,
} from "../entities/Finance.js";
import { Farm } from "../entities/Farm.js";
import { CropCycle } from "../entities/Crop.js";
import { Animal } from "../entities/Livestock.js";
import { Harvest } from "../entities/Harvest.js";
import { OrgRole } from "../entities/enums.js";
import {
  AuthenticatedRequest,
  requireOrgRoleFromParam,
  asyncHandler,
  AppError,
} from "../middleware/index.js";

export const financeRoutes: Router = Router();

const READ_ROLES = [
  OrgRole.OWNER,
  OrgRole.MANAGER,
  OrgRole.ACCOUNTANT,
  OrgRole.VIEWER,
] as const;

const WRITE_ROLES = [OrgRole.OWNER, OrgRole.MANAGER, OrgRole.ACCOUNTANT] as const;

const createTransactionSchema = z.object({
  farmId: z.string().uuid().optional(),
  transactionType: z.nativeEnum(TransactionType),
  category: z.string().min(1),
  subCategory: z.string().optional(),
  description: z.string().min(1),
  amount: z.number(),
  currency: z.string().default("USD"),
  exchangeRate: z.number().positive().default(1),
  amountBaseCurrency: z.number().optional(),
  cropCycleId: z.string().uuid().optional(),
  animalId: z.string().uuid().optional(),
  harvestId: z.string().uuid().optional(),
  inventoryTransactionId: z.string().uuid().optional(),
  referenceType: z.string().optional(),
  referenceId: z.string().uuid().optional(),
  vendorCustomer: z.string().optional(),
  paymentMethod: z.string().optional(),
  invoiceNumber: z.string().optional(),
  transactionDate: z.string(),
  notes: z.string().optional(),
});

const updateTransactionSchema = z.object({
  farmId: z.string().uuid().optional().nullable(),
  transactionType: z.nativeEnum(TransactionType).optional(),
  category: z.string().min(1).optional(),
  subCategory: z.string().optional(),
  description: z.string().min(1).optional(),
  amount: z.number().optional(),
  currency: z.string().optional(),
  exchangeRate: z.number().positive().optional(),
  amountBaseCurrency: z.number().optional(),
  cropCycleId: z.string().uuid().optional().nullable(),
  animalId: z.string().uuid().optional().nullable(),
  harvestId: z.string().uuid().optional().nullable(),
  vendorCustomer: z.string().optional(),
  paymentMethod: z.string().optional(),
  invoiceNumber: z.string().optional(),
  transactionDate: z.string().optional(),
  isReconciled: z.boolean().optional(),
  reconciledAt: z.string().optional(),
  notes: z.string().optional(),
});

const createAccountSchema = z.object({
  name: z.string().min(1).max(200),
  code: z.string().min(1).max(50),
  accountType: z.string().min(1),
  parentAccountId: z.string().uuid().optional(),
  openingBalance: z.number().default(0),
  currency: z.string().default("USD"),
});

const updateAccountSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  code: z.string().min(1).max(50).optional(),
  accountType: z.string().min(1).optional(),
  parentAccountId: z.string().uuid().optional().nullable(),
  openingBalance: z.number().optional(),
  currentBalance: z.number().optional(),
  currency: z.string().optional(),
  isActive: z.boolean().optional(),
});

const createBudgetSchema = z.object({
  farmId: z.string().uuid().optional(),
  name: z.string().min(1).max(200),
  fiscalYear: z.number().int(),
  startDate: z.string(),
  endDate: z.string(),
  status: z.string().default("draft"),
  totalBudgetedIncome: z.number().nonnegative().default(0),
  totalBudgetedExpense: z.number().nonnegative().default(0),
});

const updateBudgetSchema = z.object({
  farmId: z.string().uuid().optional().nullable(),
  name: z.string().min(1).max(200).optional(),
  fiscalYear: z.number().int().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  status: z.string().optional(),
  totalBudgetedIncome: z.number().nonnegative().optional(),
  totalBudgetedExpense: z.number().nonnegative().optional(),
  actualIncome: z.number().nonnegative().optional(),
  actualExpense: z.number().nonnegative().optional(),
});

const createBudgetLineSchema = z.object({
  category: z.string().min(1),
  subCategory: z.string().optional(),
  budgetedAmount: z.number().default(0),
  actualAmount: z.number().default(0),
  notes: z.string().optional(),
});

const updateBudgetLineSchema = z.object({
  category: z.string().min(1).optional(),
  subCategory: z.string().optional(),
  budgetedAmount: z.number().optional(),
  actualAmount: z.number().optional(),
  notes: z.string().optional(),
});

const createAssetSchema = z.object({
  farmId: z.string().uuid().optional(),
  name: z.string().min(1).max(200),
  assetType: z.string().min(1),
  serialNumber: z.string().optional(),
  purchasePrice: z.number().nonnegative().default(0),
  purchaseDate: z.string().optional(),
  usefulLifeYears: z.number().int().positive().optional(),
  salvageValue: z.number().nonnegative().default(0),
  depreciationMethod: z.string().default("straight_line"),
  location: z.string().optional(),
  condition: z.string().optional(),
});

const updateAssetSchema = z.object({
  farmId: z.string().uuid().optional().nullable(),
  name: z.string().min(1).max(200).optional(),
  assetType: z.string().min(1).optional(),
  serialNumber: z.string().optional(),
  purchasePrice: z.number().nonnegative().optional(),
  purchaseDate: z.string().optional(),
  usefulLifeYears: z.number().int().positive().optional(),
  salvageValue: z.number().nonnegative().optional(),
  depreciationMethod: z.string().optional(),
  accumulatedDepreciation: z.number().nonnegative().optional(),
  currentValue: z.number().nonnegative().optional(),
  lastDepreciationDate: z.string().optional(),
  location: z.string().optional(),
  condition: z.string().optional(),
  isActive: z.boolean().optional(),
});

const createLoanSchema = z.object({
  lender: z.string().min(1).max(200),
  loanNumber: z.string().min(1).max(100),
  principalAmount: z.number().positive(),
  interestRate: z.number().nonnegative(),
  interestType: z.string().default("fixed"),
  termMonths: z.number().int().positive(),
  startDate: z.string(),
  maturityDate: z.string(),
  outstandingPrincipal: z.number().nonnegative().optional(),
  purpose: z.string().optional(),
  repaymentSchedule: z
    .array(
      z.object({
        dueDate: z.string(),
        principal: z.number(),
        interest: z.number(),
        total: z.number(),
        status: z.string(),
      }),
    )
    .optional(),
});

const updateLoanSchema = z.object({
  lender: z.string().min(1).max(200).optional(),
  loanNumber: z.string().min(1).max(100).optional(),
  principalAmount: z.number().positive().optional(),
  interestRate: z.number().nonnegative().optional(),
  interestType: z.string().optional(),
  termMonths: z.number().int().positive().optional(),
  startDate: z.string().optional(),
  maturityDate: z.string().optional(),
  outstandingPrincipal: z.number().nonnegative().optional(),
  totalInterestPaid: z.number().nonnegative().optional(),
  status: z.string().optional(),
  purpose: z.string().optional(),
  repaymentSchedule: z
    .array(
      z.object({
        dueDate: z.string(),
        principal: z.number(),
        interest: z.number(),
        total: z.number(),
        status: z.string(),
      }),
    )
    .optional(),
});

// ============ TRANSACTIONS ============

financeRoutes.get(
  "/transactions",
  requireOrgRoleFromParam("organizationId", ...READ_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = (req.query.organizationId as string) || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const txRepo = AppDataSource.getRepository(FinancialTransaction);
    const qb = txRepo
      .createQueryBuilder("tx")
      .leftJoinAndSelect("tx.farm", "farm")
      .leftJoinAndSelect("tx.recorder", "recorder")
      .where("tx.organizationId = :orgId", { orgId });

    if (req.query.farmId) {
      qb.andWhere("tx.farmId = :farmId", { farmId: req.query.farmId });
    }
    if (req.query.transactionType) {
      qb.andWhere("tx.transactionType = :type", { type: req.query.transactionType });
    }
    if (req.query.category) {
      qb.andWhere("tx.category = :category", { category: req.query.category });
    }
    if (req.query.startDate) {
      qb.andWhere("tx.transactionDate >= :startDate", { startDate: req.query.startDate });
    }
    if (req.query.endDate) {
      qb.andWhere("tx.transactionDate <= :endDate", { endDate: req.query.endDate });
    }

    const transactions = await qb.orderBy("tx.transactionDate", "DESC").getMany();

    res.json(transactions);
  }),
);

financeRoutes.get(
  "/transactions/:transactionId",
  requireOrgRoleFromParam("organizationId", ...READ_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = (req.query.organizationId as string) || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const txRepo = AppDataSource.getRepository(FinancialTransaction);
    const transaction = await txRepo.findOne({
      where: { id: req.params.transactionId, organizationId: orgId },
      relations: ["farm", "cropCycle", "animal", "harvest", "recorder"],
    });

    if (!transaction) {
      throw new AppError(404, "Transaction not found");
    }

    res.json(transaction);
  }),
);

financeRoutes.post(
  "/transactions",
  requireOrgRoleFromParam("organizationId", ...WRITE_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.body.organizationId || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const data = createTransactionSchema.parse(req.body);

    if (data.farmId) {
      const farm = await AppDataSource.getRepository(Farm).findOne({
        where: { id: data.farmId, organizationId: orgId },
      });
      if (!farm) {
        throw new AppError(404, "Farm not found");
      }
    }

    if (data.cropCycleId) {
      const cycle = await AppDataSource.getRepository(CropCycle).findOne({
        where: { id: data.cropCycleId, organizationId: orgId },
      });
      if (!cycle) {
        throw new AppError(404, "Crop cycle not found");
      }
    }

    if (data.animalId) {
      const animal = await AppDataSource.getRepository(Animal).findOne({
        where: { id: data.animalId, organizationId: orgId },
      });
      if (!animal) {
        throw new AppError(404, "Animal not found");
      }
    }

    if (data.harvestId) {
      const harvest = await AppDataSource.getRepository(Harvest).findOne({
        where: { id: data.harvestId, organizationId: orgId },
      });
      if (!harvest) {
        throw new AppError(404, "Harvest not found");
      }
    }

    const txRepo = AppDataSource.getRepository(FinancialTransaction);
    const transaction = txRepo.create({
      ...data,
      organizationId: orgId,
      recordedBy: req.user!.id,
      transactionDate: new Date(data.transactionDate),
      amountBaseCurrency: data.amountBaseCurrency ?? data.amount * data.exchangeRate,
    });
    await txRepo.save(transaction);

    res.status(201).json(transaction);
  }),
);

financeRoutes.patch(
  "/transactions/:transactionId",
  requireOrgRoleFromParam("organizationId", ...WRITE_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.body.organizationId || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const data = updateTransactionSchema.parse(req.body);

    const txRepo = AppDataSource.getRepository(FinancialTransaction);
    const transaction = await txRepo.findOne({
      where: { id: req.params.transactionId, organizationId: orgId },
    });

    if (!transaction) {
      throw new AppError(404, "Transaction not found");
    }

    if (data.farmId) {
      const farm = await AppDataSource.getRepository(Farm).findOne({
        where: { id: data.farmId, organizationId: orgId },
      });
      if (!farm) {
        throw new AppError(404, "Farm not found");
      }
    }

    const updateData: Record<string, unknown> = { ...data };
    if (data.transactionDate) updateData.transactionDate = new Date(data.transactionDate);
    if (data.reconciledAt) updateData.reconciledAt = new Date(data.reconciledAt);

    const amount = data.amount ?? transaction.amount;
    const rate = data.exchangeRate ?? transaction.exchangeRate;
    if (data.amountBaseCurrency !== undefined) {
      updateData.amountBaseCurrency = data.amountBaseCurrency;
    } else if (data.amount !== undefined || data.exchangeRate !== undefined) {
      updateData.amountBaseCurrency = amount * rate;
    }

    Object.assign(transaction, updateData);
    await txRepo.save(transaction);

    res.json(transaction);
  }),
);

financeRoutes.delete(
  "/transactions/:transactionId",
  requireOrgRoleFromParam("organizationId", OrgRole.OWNER, OrgRole.ACCOUNTANT),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = (req.query.organizationId as string) || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const txRepo = AppDataSource.getRepository(FinancialTransaction);
    const result = await txRepo.delete({
      id: req.params.transactionId,
      organizationId: orgId,
    });

    if (result.affected === 0) {
      throw new AppError(404, "Transaction not found");
    }

    res.status(204).send();
  }),
);

// ============ ACCOUNTS ============

financeRoutes.get(
  "/accounts",
  requireOrgRoleFromParam("organizationId", ...READ_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = (req.query.organizationId as string) || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const accountRepo = AppDataSource.getRepository(Account);
    const accounts = await accountRepo.find({
      where: { organizationId: orgId },
      order: { code: "ASC" },
    });

    res.json(accounts);
  }),
);

financeRoutes.get(
  "/accounts/:accountId",
  requireOrgRoleFromParam("organizationId", ...READ_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = (req.query.organizationId as string) || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const accountRepo = AppDataSource.getRepository(Account);
    const account = await accountRepo.findOne({
      where: { id: req.params.accountId, organizationId: orgId },
    });

    if (!account) {
      throw new AppError(404, "Account not found");
    }

    res.json(account);
  }),
);

financeRoutes.post(
  "/accounts",
  requireOrgRoleFromParam("organizationId", ...WRITE_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.body.organizationId || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const data = createAccountSchema.parse(req.body);

    const accountRepo = AppDataSource.getRepository(Account);
    const account = accountRepo.create({
      ...data,
      organizationId: orgId,
      currentBalance: data.openingBalance,
    });
    await accountRepo.save(account);

    res.status(201).json(account);
  }),
);

financeRoutes.patch(
  "/accounts/:accountId",
  requireOrgRoleFromParam("organizationId", ...WRITE_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.body.organizationId || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const data = updateAccountSchema.parse(req.body);

    const accountRepo = AppDataSource.getRepository(Account);
    const account = await accountRepo.findOne({
      where: { id: req.params.accountId, organizationId: orgId },
    });

    if (!account) {
      throw new AppError(404, "Account not found");
    }

    Object.assign(account, data);
    await accountRepo.save(account);

    res.json(account);
  }),
);

financeRoutes.delete(
  "/accounts/:accountId",
  requireOrgRoleFromParam("organizationId", OrgRole.OWNER, OrgRole.ACCOUNTANT),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = (req.query.organizationId as string) || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const accountRepo = AppDataSource.getRepository(Account);
    const result = await accountRepo.delete({
      id: req.params.accountId,
      organizationId: orgId,
    });

    if (result.affected === 0) {
      throw new AppError(404, "Account not found");
    }

    res.status(204).send();
  }),
);

// ============ BUDGETS ============

financeRoutes.get(
  "/budgets",
  requireOrgRoleFromParam("organizationId", ...READ_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = (req.query.organizationId as string) || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const budgetRepo = AppDataSource.getRepository(Budget);
    const qb = budgetRepo
      .createQueryBuilder("budget")
      .leftJoinAndSelect("budget.farm", "farm")
      .leftJoinAndSelect("budget.lines", "lines")
      .where("budget.organizationId = :orgId", { orgId });

    if (req.query.fiscalYear) {
      qb.andWhere("budget.fiscalYear = :year", { year: Number(req.query.fiscalYear) });
    }
    if (req.query.status) {
      qb.andWhere("budget.status = :status", { status: req.query.status });
    }

    const budgets = await qb.orderBy("budget.fiscalYear", "DESC").getMany();

    res.json(budgets);
  }),
);

financeRoutes.get(
  "/budgets/:budgetId",
  requireOrgRoleFromParam("organizationId", ...READ_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = (req.query.organizationId as string) || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const budgetRepo = AppDataSource.getRepository(Budget);
    const budget = await budgetRepo.findOne({
      where: { id: req.params.budgetId, organizationId: orgId },
      relations: ["farm", "creator", "lines"],
    });

    if (!budget) {
      throw new AppError(404, "Budget not found");
    }

    res.json(budget);
  }),
);

financeRoutes.post(
  "/budgets",
  requireOrgRoleFromParam("organizationId", ...WRITE_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.body.organizationId || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const data = createBudgetSchema.parse(req.body);

    if (data.farmId) {
      const farm = await AppDataSource.getRepository(Farm).findOne({
        where: { id: data.farmId, organizationId: orgId },
      });
      if (!farm) {
        throw new AppError(404, "Farm not found");
      }
    }

    const budgetRepo = AppDataSource.getRepository(Budget);
    const budget = budgetRepo.create({
      ...data,
      organizationId: orgId,
      createdBy: req.user!.id,
      startDate: new Date(data.startDate),
      endDate: new Date(data.endDate),
    });
    await budgetRepo.save(budget);

    res.status(201).json(budget);
  }),
);

financeRoutes.patch(
  "/budgets/:budgetId",
  requireOrgRoleFromParam("organizationId", ...WRITE_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.body.organizationId || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const data = updateBudgetSchema.parse(req.body);

    const budgetRepo = AppDataSource.getRepository(Budget);
    const budget = await budgetRepo.findOne({
      where: { id: req.params.budgetId, organizationId: orgId },
    });

    if (!budget) {
      throw new AppError(404, "Budget not found");
    }

    const updateData: Record<string, unknown> = { ...data };
    if (data.startDate) updateData.startDate = new Date(data.startDate);
    if (data.endDate) updateData.endDate = new Date(data.endDate);

    Object.assign(budget, updateData);
    await budgetRepo.save(budget);

    res.json(budget);
  }),
);

financeRoutes.delete(
  "/budgets/:budgetId",
  requireOrgRoleFromParam("organizationId", OrgRole.OWNER, OrgRole.ACCOUNTANT),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = (req.query.organizationId as string) || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const budgetRepo = AppDataSource.getRepository(Budget);
    const result = await budgetRepo.delete({ id: req.params.budgetId, organizationId: orgId });

    if (result.affected === 0) {
      throw new AppError(404, "Budget not found");
    }

    res.status(204).send();
  }),
);

// ============ BUDGET LINES ============

financeRoutes.post(
  "/budgets/:budgetId/lines",
  requireOrgRoleFromParam("organizationId", ...WRITE_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.body.organizationId || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const data = createBudgetLineSchema.parse(req.body);

    const budget = await AppDataSource.getRepository(Budget).findOne({
      where: { id: req.params.budgetId, organizationId: orgId },
    });
    if (!budget) {
      throw new AppError(404, "Budget not found");
    }

    const lineRepo = AppDataSource.getRepository(BudgetLine);
    const line = lineRepo.create({ ...data, budgetId: budget.id });
    await lineRepo.save(line);

    res.status(201).json(line);
  }),
);

financeRoutes.patch(
  "/budgets/:budgetId/lines/:lineId",
  requireOrgRoleFromParam("organizationId", ...WRITE_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.body.organizationId || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const data = updateBudgetLineSchema.parse(req.body);

    const budget = await AppDataSource.getRepository(Budget).findOne({
      where: { id: req.params.budgetId, organizationId: orgId },
    });
    if (!budget) {
      throw new AppError(404, "Budget not found");
    }

    const lineRepo = AppDataSource.getRepository(BudgetLine);
    const line = await lineRepo.findOne({
      where: { id: req.params.lineId, budgetId: budget.id },
    });
    if (!line) {
      throw new AppError(404, "Budget line not found");
    }

    Object.assign(line, data);
    await lineRepo.save(line);

    res.json(line);
  }),
);

financeRoutes.delete(
  "/budgets/:budgetId/lines/:lineId",
  requireOrgRoleFromParam("organizationId", ...WRITE_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = (req.query.organizationId as string) || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const budget = await AppDataSource.getRepository(Budget).findOne({
      where: { id: req.params.budgetId, organizationId: orgId },
    });
    if (!budget) {
      throw new AppError(404, "Budget not found");
    }

    const lineRepo = AppDataSource.getRepository(BudgetLine);
    const result = await lineRepo.delete({ id: req.params.lineId, budgetId: budget.id });

    if (result.affected === 0) {
      throw new AppError(404, "Budget line not found");
    }

    res.status(204).send();
  }),
);

// ============ ASSETS ============

financeRoutes.get(
  "/assets",
  requireOrgRoleFromParam("organizationId", ...READ_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = (req.query.organizationId as string) || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const assetRepo = AppDataSource.getRepository(Asset);
    const qb = assetRepo
      .createQueryBuilder("asset")
      .leftJoinAndSelect("asset.farm", "farm")
      .where("asset.organizationId = :orgId", { orgId });

    if (req.query.farmId) {
      qb.andWhere("asset.farmId = :farmId", { farmId: req.query.farmId });
    }
    if (req.query.assetType) {
      qb.andWhere("asset.assetType = :assetType", { assetType: req.query.assetType });
    }

    const assets = await qb.orderBy("asset.name", "ASC").getMany();

    res.json(assets);
  }),
);

financeRoutes.get(
  "/assets/:assetId",
  requireOrgRoleFromParam("organizationId", ...READ_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = (req.query.organizationId as string) || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const assetRepo = AppDataSource.getRepository(Asset);
    const asset = await assetRepo.findOne({
      where: { id: req.params.assetId, organizationId: orgId },
      relations: ["farm"],
    });

    if (!asset) {
      throw new AppError(404, "Asset not found");
    }

    res.json(asset);
  }),
);

financeRoutes.post(
  "/assets",
  requireOrgRoleFromParam("organizationId", ...WRITE_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.body.organizationId || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const data = createAssetSchema.parse(req.body);

    if (data.farmId) {
      const farm = await AppDataSource.getRepository(Farm).findOne({
        where: { id: data.farmId, organizationId: orgId },
      });
      if (!farm) {
        throw new AppError(404, "Farm not found");
      }
    }

    const assetRepo = AppDataSource.getRepository(Asset);
    const asset = assetRepo.create({
      ...data,
      organizationId: orgId,
      purchaseDate: data.purchaseDate ? new Date(data.purchaseDate) : null,
      currentValue: data.purchasePrice,
    });
    await assetRepo.save(asset);

    res.status(201).json(asset);
  }),
);

financeRoutes.patch(
  "/assets/:assetId",
  requireOrgRoleFromParam("organizationId", ...WRITE_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.body.organizationId || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const data = updateAssetSchema.parse(req.body);

    const assetRepo = AppDataSource.getRepository(Asset);
    const asset = await assetRepo.findOne({
      where: { id: req.params.assetId, organizationId: orgId },
    });

    if (!asset) {
      throw new AppError(404, "Asset not found");
    }

    const updateData: Record<string, unknown> = { ...data };
    if (data.purchaseDate) updateData.purchaseDate = new Date(data.purchaseDate);
    if (data.lastDepreciationDate) {
      updateData.lastDepreciationDate = new Date(data.lastDepreciationDate);
    }

    Object.assign(asset, updateData);
    await assetRepo.save(asset);

    res.json(asset);
  }),
);

financeRoutes.delete(
  "/assets/:assetId",
  requireOrgRoleFromParam("organizationId", OrgRole.OWNER, OrgRole.ACCOUNTANT),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = (req.query.organizationId as string) || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const assetRepo = AppDataSource.getRepository(Asset);
    const result = await assetRepo.delete({ id: req.params.assetId, organizationId: orgId });

    if (result.affected === 0) {
      throw new AppError(404, "Asset not found");
    }

    res.status(204).send();
  }),
);

// ============ LOANS ============

financeRoutes.get(
  "/loans",
  requireOrgRoleFromParam("organizationId", ...READ_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = (req.query.organizationId as string) || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const loanRepo = AppDataSource.getRepository(Loan);
    const qb = loanRepo.createQueryBuilder("loan").where("loan.organizationId = :orgId", { orgId });

    if (req.query.status) {
      qb.andWhere("loan.status = :status", { status: req.query.status });
    }

    const loans = await qb.orderBy("loan.startDate", "DESC").getMany();

    res.json(loans);
  }),
);

financeRoutes.get(
  "/loans/:loanId",
  requireOrgRoleFromParam("organizationId", ...READ_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = (req.query.organizationId as string) || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const loanRepo = AppDataSource.getRepository(Loan);
    const loan = await loanRepo.findOne({
      where: { id: req.params.loanId, organizationId: orgId },
    });

    if (!loan) {
      throw new AppError(404, "Loan not found");
    }

    res.json(loan);
  }),
);

financeRoutes.post(
  "/loans",
  requireOrgRoleFromParam("organizationId", OrgRole.OWNER, OrgRole.ACCOUNTANT),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.body.organizationId || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const data = createLoanSchema.parse(req.body);

    const loanRepo = AppDataSource.getRepository(Loan);
    const loan = loanRepo.create({
      ...data,
      organizationId: orgId,
      startDate: new Date(data.startDate),
      maturityDate: new Date(data.maturityDate),
      outstandingPrincipal: data.outstandingPrincipal ?? data.principalAmount,
    });
    await loanRepo.save(loan);

    res.status(201).json(loan);
  }),
);

financeRoutes.patch(
  "/loans/:loanId",
  requireOrgRoleFromParam("organizationId", OrgRole.OWNER, OrgRole.ACCOUNTANT),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.body.organizationId || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const data = updateLoanSchema.parse(req.body);

    const loanRepo = AppDataSource.getRepository(Loan);
    const loan = await loanRepo.findOne({
      where: { id: req.params.loanId, organizationId: orgId },
    });

    if (!loan) {
      throw new AppError(404, "Loan not found");
    }

    const updateData: Record<string, unknown> = { ...data };
    if (data.startDate) updateData.startDate = new Date(data.startDate);
    if (data.maturityDate) updateData.maturityDate = new Date(data.maturityDate);

    Object.assign(loan, updateData);
    await loanRepo.save(loan);

    res.json(loan);
  }),
);

financeRoutes.delete(
  "/loans/:loanId",
  requireOrgRoleFromParam("organizationId", OrgRole.OWNER),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = (req.query.organizationId as string) || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const loanRepo = AppDataSource.getRepository(Loan);
    const result = await loanRepo.delete({ id: req.params.loanId, organizationId: orgId });

    if (result.affected === 0) {
      throw new AppError(404, "Loan not found");
    }

    res.status(204).send();
  }),
);
