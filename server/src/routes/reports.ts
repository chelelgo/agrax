import { Router, Response } from "express";
import { z } from "zod";
import { AppDataSource } from "../config/data-source.js";
import { FinancialTransaction, TransactionType } from "../entities/Finance.js";
import { Harvest } from "../entities/Harvest.js";
import { Animal, AnimalProduction } from "../entities/Livestock.js";
import { InventoryStock } from "../entities/Inventory.js";
import { Task, Worker, Attendance, Payroll, TaskStatus } from "../entities/Task.js";
import { CropCycle } from "../entities/Crop.js";
import { OrgRole } from "../entities/enums.js";
import {
  AuthenticatedRequest,
  requireOrgRoleFromParam,
  asyncHandler,
  AppError,
} from "../middleware/index.js";

export const reportRoutes: Router = Router();

const READ_ROLES = [
  OrgRole.OWNER,
  OrgRole.MANAGER,
  OrgRole.ACCOUNTANT,
  OrgRole.VIEWER,
] as const;

const OPERATIONS_ROLES = [
  OrgRole.OWNER,
  OrgRole.MANAGER,
  OrgRole.WORKER,
  OrgRole.ACCOUNTANT,
  OrgRole.VET,
  OrgRole.VIEWER,
] as const;

const rangeSchema = z.object({
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  farmId: z.string().uuid().optional(),
});

type Range = z.infer<typeof rangeSchema>;

function resolveOrgId(req: AuthenticatedRequest): string {
  const orgId = (req.query.organizationId as string) || req.user?.activeOrganizationId;
  if (!orgId) {
    throw new AppError(400, "Organization ID required");
  }
  return orgId;
}

// Postgres returns SUM/decimal aggregates as strings; coerce for JSON output.
function num(value: unknown): number {
  const parsed = Number(value ?? 0);
  return Number.isFinite(parsed) ? parsed : 0;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

// ============ FINANCIAL SUMMARY (P&L) ============

reportRoutes.get(
  "/financial-summary",
  requireOrgRoleFromParam("organizationId", ...READ_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = resolveOrgId(req);
    const range: Range = rangeSchema.parse(req.query);

    const txRepo = AppDataSource.getRepository(FinancialTransaction);

    const applyRange = (qb: ReturnType<typeof txRepo.createQueryBuilder>) => {
      qb.where("tx.organizationId = :orgId", { orgId });
      if (range.farmId) qb.andWhere("tx.farmId = :farmId", { farmId: range.farmId });
      if (range.startDate) {
        qb.andWhere("tx.transactionDate >= :startDate", { startDate: range.startDate });
      }
      if (range.endDate) {
        qb.andWhere("tx.transactionDate <= :endDate", { endDate: range.endDate });
      }
      return qb;
    };

    const totalsRows = await applyRange(txRepo.createQueryBuilder("tx"))
      .select("tx.transactionType", "transactionType")
      .addSelect("SUM(tx.amountBaseCurrency)", "total")
      .addSelect("COUNT(*)", "count")
      .groupBy("tx.transactionType")
      .getRawMany();

    const byCategoryRows = await applyRange(txRepo.createQueryBuilder("tx"))
      .select("tx.transactionType", "transactionType")
      .addSelect("tx.category", "category")
      .addSelect("SUM(tx.amountBaseCurrency)", "total")
      .addSelect("COUNT(*)", "count")
      .groupBy("tx.transactionType")
      .addGroupBy("tx.category")
      .orderBy("SUM(tx.amountBaseCurrency)", "DESC")
      .getRawMany();

    const monthlyRows = await applyRange(txRepo.createQueryBuilder("tx"))
      .select("TO_CHAR(tx.transactionDate, 'YYYY-MM')", "month")
      .addSelect("tx.transactionType", "transactionType")
      .addSelect("SUM(tx.amountBaseCurrency)", "total")
      .groupBy("TO_CHAR(tx.transactionDate, 'YYYY-MM')")
      .addGroupBy("tx.transactionType")
      .orderBy("month", "ASC")
      .getRawMany();

    const totalFor = (type: TransactionType) =>
      num(totalsRows.find((r) => r.transactionType === type)?.total);

    const totalIncome = totalFor(TransactionType.INCOME);
    const totalExpense = totalFor(TransactionType.EXPENSE);
    const netProfit = totalIncome - totalExpense;

    // Fold the per-type monthly rows into one row per month.
    const monthly = new Map<string, { month: string; income: number; expense: number; net: number }>();
    for (const row of monthlyRows) {
      const entry = monthly.get(row.month) ?? { month: row.month, income: 0, expense: 0, net: 0 };
      if (row.transactionType === TransactionType.INCOME) entry.income = num(row.total);
      if (row.transactionType === TransactionType.EXPENSE) entry.expense = num(row.total);
      entry.net = round2(entry.income - entry.expense);
      monthly.set(row.month, entry);
    }

    res.json({
      range: { startDate: range.startDate ?? null, endDate: range.endDate ?? null },
      totals: {
        income: round2(totalIncome),
        expense: round2(totalExpense),
        netProfit: round2(netProfit),
        profitMargin: totalIncome > 0 ? round2((netProfit / totalIncome) * 100) : 0,
      },
      byCategory: byCategoryRows.map((r) => ({
        transactionType: r.transactionType,
        category: r.category,
        total: round2(num(r.total)),
        count: num(r.count),
      })),
      monthly: [...monthly.values()],
    });
  }),
);

// ============ CROP YIELD ============

reportRoutes.get(
  "/crop-yield",
  requireOrgRoleFromParam("organizationId", ...OPERATIONS_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = resolveOrgId(req);
    const range: Range = rangeSchema.parse(req.query);

    const harvestRepo = AppDataSource.getRepository(Harvest);
    const qb = harvestRepo
      .createQueryBuilder("harvest")
      .leftJoin("harvest.cropCycle", "cycle")
      .leftJoin("cycle.variety", "variety")
      .leftJoin("harvest.field", "field")
      .where("harvest.organizationId = :orgId", { orgId });

    if (range.startDate) {
      qb.andWhere("harvest.harvestedAt >= :startDate", { startDate: range.startDate });
    }
    if (range.endDate) {
      qb.andWhere("harvest.harvestedAt <= :endDate", { endDate: range.endDate });
    }
    if (range.farmId) {
      qb.andWhere("field.farmId = :farmId", { farmId: range.farmId });
    }

    const byCropRows = await qb
      .clone()
      .select("variety.name", "variety")
      .addSelect("harvest.unit", "unit")
      .addSelect("SUM(harvest.quantity)", "totalQuantity")
      .addSelect("SUM(harvest.areaHarvestedHectares)", "totalAreaHectares")
      .addSelect("SUM(harvest.revenue)", "totalRevenue")
      .addSelect("SUM(harvest.totalCost)", "totalCost")
      .addSelect("COUNT(*)", "harvestCount")
      .groupBy("variety.name")
      .addGroupBy("harvest.unit")
      .orderBy("SUM(harvest.quantity)", "DESC")
      .getRawMany();

    const byFieldRows = await qb
      .clone()
      .select("field.id", "fieldId")
      .addSelect("field.name", "fieldName")
      .addSelect("harvest.unit", "unit")
      .addSelect("SUM(harvest.quantity)", "totalQuantity")
      .addSelect("SUM(harvest.areaHarvestedHectares)", "totalAreaHectares")
      .groupBy("field.id")
      .addGroupBy("field.name")
      .addGroupBy("harvest.unit")
      .orderBy("SUM(harvest.quantity)", "DESC")
      .getRawMany();

    const totalsRow = await qb
      .clone()
      .select("SUM(harvest.quantity)", "totalQuantity")
      .addSelect("SUM(harvest.revenue)", "totalRevenue")
      .addSelect("SUM(harvest.totalCost)", "totalCost")
      .addSelect("SUM(harvest.laborHours)", "totalLaborHours")
      .addSelect("COUNT(*)", "harvestCount")
      .getRawOne();

    const activeCycles = await AppDataSource.getRepository(CropCycle).count({
      where: { organizationId: orgId },
    });

    res.json({
      range: { startDate: range.startDate ?? null, endDate: range.endDate ?? null },
      totals: {
        totalQuantity: round2(num(totalsRow?.totalQuantity)),
        totalRevenue: round2(num(totalsRow?.totalRevenue)),
        totalCost: round2(num(totalsRow?.totalCost)),
        grossMargin: round2(num(totalsRow?.totalRevenue) - num(totalsRow?.totalCost)),
        totalLaborHours: round2(num(totalsRow?.totalLaborHours)),
        harvestCount: num(totalsRow?.harvestCount),
        cropCycles: activeCycles,
      },
      byCrop: byCropRows.map((r) => {
        const quantity = num(r.totalQuantity);
        const area = num(r.totalAreaHectares);
        return {
          variety: r.variety,
          unit: r.unit,
          totalQuantity: round2(quantity),
          totalAreaHectares: round2(area),
          yieldPerHectare: area > 0 ? round2(quantity / area) : null,
          totalRevenue: round2(num(r.totalRevenue)),
          totalCost: round2(num(r.totalCost)),
          harvestCount: num(r.harvestCount),
        };
      }),
      byField: byFieldRows.map((r) => {
        const quantity = num(r.totalQuantity);
        const area = num(r.totalAreaHectares);
        return {
          fieldId: r.fieldId,
          fieldName: r.fieldName,
          unit: r.unit,
          totalQuantity: round2(quantity),
          totalAreaHectares: round2(area),
          yieldPerHectare: area > 0 ? round2(quantity / area) : null,
        };
      }),
    });
  }),
);

// ============ LIVESTOCK ============

reportRoutes.get(
  "/livestock-summary",
  requireOrgRoleFromParam("organizationId", ...OPERATIONS_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = resolveOrgId(req);
    const range: Range = rangeSchema.parse(req.query);

    const animalRepo = AppDataSource.getRepository(Animal);
    const animalQb = animalRepo
      .createQueryBuilder("animal")
      .where("animal.organizationId = :orgId", { orgId });

    if (range.farmId) {
      animalQb.andWhere("animal.farmId = :farmId", { farmId: range.farmId });
    }

    const bySpeciesRows = await animalQb
      .clone()
      .select("animal.species", "species")
      .addSelect("animal.status", "status")
      .addSelect("COUNT(*)", "count")
      .addSelect("AVG(animal.currentWeightKg)", "avgWeightKg")
      .groupBy("animal.species")
      .addGroupBy("animal.status")
      .getRawMany();

    const totalAnimals = await animalQb.clone().getCount();

    const productionQb = AppDataSource.getRepository(AnimalProduction)
      .createQueryBuilder("production")
      .where("production.organizationId = :orgId", { orgId });

    if (range.startDate) {
      productionQb.andWhere("production.recordedAt >= :startDate", {
        startDate: range.startDate,
      });
    }
    if (range.endDate) {
      productionQb.andWhere("production.recordedAt <= :endDate", { endDate: range.endDate });
    }

    const productionRows = await productionQb
      .select("production.productionType", "productionType")
      .addSelect("production.unit", "unit")
      .addSelect("SUM(production.quantity)", "totalQuantity")
      .addSelect("AVG(production.qualityScore)", "avgQualityScore")
      .addSelect("COUNT(*)", "recordCount")
      .groupBy("production.productionType")
      .addGroupBy("production.unit")
      .orderBy("SUM(production.quantity)", "DESC")
      .getRawMany();

    res.json({
      range: { startDate: range.startDate ?? null, endDate: range.endDate ?? null },
      totals: { totalAnimals },
      bySpecies: bySpeciesRows.map((r) => ({
        species: r.species,
        status: r.status,
        count: num(r.count),
        avgWeightKg: r.avgWeightKg === null ? null : round2(num(r.avgWeightKg)),
      })),
      production: productionRows.map((r) => ({
        productionType: r.productionType,
        unit: r.unit,
        totalQuantity: round2(num(r.totalQuantity)),
        avgQualityScore: r.avgQualityScore === null ? null : round2(num(r.avgQualityScore)),
        recordCount: num(r.recordCount),
      })),
    });
  }),
);

// ============ INVENTORY VALUATION ============

reportRoutes.get(
  "/inventory-valuation",
  requireOrgRoleFromParam("organizationId", ...READ_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = resolveOrgId(req);
    const range: Range = rangeSchema.parse(req.query);

    const stockRepo = AppDataSource.getRepository(InventoryStock);
    const qb = stockRepo
      .createQueryBuilder("stock")
      .leftJoin("stock.item", "item")
      .where("stock.organizationId = :orgId", { orgId });

    if (range.farmId) {
      qb.andWhere("stock.farmId = :farmId", { farmId: range.farmId });
    }

    const byCategoryRows = await qb
      .clone()
      .select("item.category", "category")
      .addSelect("SUM(stock.quantityOnHand)", "quantityOnHand")
      .addSelect("SUM(stock.quantityOnHand * item.unitCost)", "value")
      .addSelect("COUNT(DISTINCT item.id)", "itemCount")
      .groupBy("item.category")
      .orderBy("SUM(stock.quantityOnHand * item.unitCost)", "DESC")
      .getRawMany();

    const totalsRow = await qb
      .clone()
      .select("SUM(stock.quantityOnHand * item.unitCost)", "totalValue")
      .addSelect("COUNT(DISTINCT item.id)", "itemCount")
      .getRawOne();

    // Items at or below their reorder threshold.
    const lowStockRows = await qb
      .clone()
      .select("item.id", "itemId")
      .addSelect("item.name", "itemName")
      .addSelect("item.sku", "sku")
      .addSelect("item.unit", "unit")
      .addSelect("item.reorderLevel", "reorderLevel")
      .addSelect("item.reorderQuantity", "reorderQuantity")
      .addSelect("SUM(stock.quantityAvailable)", "quantityAvailable")
      .groupBy("item.id")
      .addGroupBy("item.name")
      .addGroupBy("item.sku")
      .addGroupBy("item.unit")
      .addGroupBy("item.reorderLevel")
      .addGroupBy("item.reorderQuantity")
      .having("SUM(stock.quantityAvailable) <= item.reorderLevel")
      .orderBy("SUM(stock.quantityAvailable)", "ASC")
      .getRawMany();

    res.json({
      totals: {
        totalValue: round2(num(totalsRow?.totalValue)),
        itemCount: num(totalsRow?.itemCount),
        lowStockCount: lowStockRows.length,
      },
      byCategory: byCategoryRows.map((r) => ({
        category: r.category,
        quantityOnHand: round2(num(r.quantityOnHand)),
        value: round2(num(r.value)),
        itemCount: num(r.itemCount),
      })),
      lowStock: lowStockRows.map((r) => ({
        itemId: r.itemId,
        itemName: r.itemName,
        sku: r.sku,
        unit: r.unit,
        quantityAvailable: round2(num(r.quantityAvailable)),
        reorderLevel: num(r.reorderLevel),
        reorderQuantity: num(r.reorderQuantity),
      })),
    });
  }),
);

// ============ LABOR ============

reportRoutes.get(
  "/labor-summary",
  requireOrgRoleFromParam("organizationId", OrgRole.OWNER, OrgRole.MANAGER, OrgRole.ACCOUNTANT),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = resolveOrgId(req);
    const range: Range = rangeSchema.parse(req.query);

    const attendanceQb = AppDataSource.getRepository(Attendance)
      .createQueryBuilder("attendance")
      .leftJoin("attendance.worker", "worker")
      .where("attendance.organizationId = :orgId", { orgId });

    if (range.startDate) {
      attendanceQb.andWhere("attendance.date >= :startDate", { startDate: range.startDate });
    }
    if (range.endDate) {
      attendanceQb.andWhere("attendance.date <= :endDate", { endDate: range.endDate });
    }

    const byWorkerRows = await attendanceQb
      .clone()
      .select("worker.id", "workerId")
      .addSelect("worker.employeeId", "employeeId")
      .addSelect("worker.fullName", "fullName")
      .addSelect("SUM(attendance.hoursWorked)", "hoursWorked")
      .addSelect("SUM(attendance.overtimeHours)", "overtimeHours")
      .addSelect("COUNT(*)", "daysRecorded")
      .groupBy("worker.id")
      .addGroupBy("worker.employeeId")
      .addGroupBy("worker.fullName")
      .orderBy("SUM(attendance.hoursWorked)", "DESC")
      .getRawMany();

    const attendanceTotals = await attendanceQb
      .clone()
      .select("SUM(attendance.hoursWorked)", "totalHours")
      .addSelect("SUM(attendance.overtimeHours)", "totalOvertimeHours")
      .getRawOne();

    const payrollQb = AppDataSource.getRepository(Payroll)
      .createQueryBuilder("payroll")
      .where("payroll.organizationId = :orgId", { orgId });

    if (range.startDate) {
      payrollQb.andWhere("payroll.payPeriodStart >= :startDate", { startDate: range.startDate });
    }
    if (range.endDate) {
      payrollQb.andWhere("payroll.payPeriodEnd <= :endDate", { endDate: range.endDate });
    }

    const payrollTotals = await payrollQb
      .select("SUM(payroll.basePay)", "basePay")
      .addSelect("SUM(payroll.overtimePay)", "overtimePay")
      .addSelect("SUM(payroll.bonuses)", "bonuses")
      .addSelect("SUM(payroll.deductions)", "deductions")
      .addSelect("SUM(payroll.netPay)", "netPay")
      .getRawOne();

    const activeWorkers = await AppDataSource.getRepository(Worker).count({
      where: { organizationId: orgId, status: "active" },
    });

    res.json({
      range: { startDate: range.startDate ?? null, endDate: range.endDate ?? null },
      totals: {
        activeWorkers,
        totalHours: round2(num(attendanceTotals?.totalHours)),
        totalOvertimeHours: round2(num(attendanceTotals?.totalOvertimeHours)),
        payroll: {
          basePay: round2(num(payrollTotals?.basePay)),
          overtimePay: round2(num(payrollTotals?.overtimePay)),
          bonuses: round2(num(payrollTotals?.bonuses)),
          deductions: round2(num(payrollTotals?.deductions)),
          netPay: round2(num(payrollTotals?.netPay)),
        },
      },
      byWorker: byWorkerRows.map((r) => ({
        workerId: r.workerId,
        employeeId: r.employeeId,
        fullName: r.fullName,
        hoursWorked: round2(num(r.hoursWorked)),
        overtimeHours: round2(num(r.overtimeHours)),
        daysRecorded: num(r.daysRecorded),
      })),
    });
  }),
);

// ============ DASHBOARD ============

reportRoutes.get(
  "/dashboard",
  requireOrgRoleFromParam("organizationId", ...OPERATIONS_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = resolveOrgId(req);
    const range: Range = rangeSchema.parse(req.query);

    const txQb = AppDataSource.getRepository(FinancialTransaction)
      .createQueryBuilder("tx")
      .where("tx.organizationId = :orgId", { orgId });
    if (range.farmId) txQb.andWhere("tx.farmId = :farmId", { farmId: range.farmId });
    if (range.startDate) {
      txQb.andWhere("tx.transactionDate >= :startDate", { startDate: range.startDate });
    }
    if (range.endDate) {
      txQb.andWhere("tx.transactionDate <= :endDate", { endDate: range.endDate });
    }

    const financeRows = await txQb
      .select("tx.transactionType", "transactionType")
      .addSelect("SUM(tx.amountBaseCurrency)", "total")
      .groupBy("tx.transactionType")
      .getRawMany();

    const income = num(
      financeRows.find((r) => r.transactionType === TransactionType.INCOME)?.total,
    );
    const expense = num(
      financeRows.find((r) => r.transactionType === TransactionType.EXPENSE)?.total,
    );

    const taskRows = await AppDataSource.getRepository(Task)
      .createQueryBuilder("task")
      .select("task.status", "status")
      .addSelect("COUNT(*)", "count")
      .where("task.organizationId = :orgId", { orgId })
      .groupBy("task.status")
      .getRawMany();

    const overdueTasks = await AppDataSource.getRepository(Task)
      .createQueryBuilder("task")
      .where("task.organizationId = :orgId", { orgId })
      .andWhere("task.dueAt < NOW()")
      .andWhere("task.status NOT IN (:...done)", {
        done: [TaskStatus.COMPLETED, TaskStatus.CANCELLED],
      })
      .getCount();

    const [animalCount, activeWorkers, cropCycleCount] = await Promise.all([
      AppDataSource.getRepository(Animal).count({ where: { organizationId: orgId } }),
      AppDataSource.getRepository(Worker).count({
        where: { organizationId: orgId, status: "active" },
      }),
      AppDataSource.getRepository(CropCycle).count({ where: { organizationId: orgId } }),
    ]);

    const inventoryTotals = await AppDataSource.getRepository(InventoryStock)
      .createQueryBuilder("stock")
      .leftJoin("stock.item", "item")
      .select("SUM(stock.quantityOnHand * item.unitCost)", "totalValue")
      .where("stock.organizationId = :orgId", { orgId })
      .getRawOne();

    res.json({
      range: { startDate: range.startDate ?? null, endDate: range.endDate ?? null },
      finance: {
        income: round2(income),
        expense: round2(expense),
        netProfit: round2(income - expense),
      },
      operations: {
        animals: animalCount,
        cropCycles: cropCycleCount,
        activeWorkers,
        inventoryValue: round2(num(inventoryTotals?.totalValue)),
      },
      tasks: {
        byStatus: taskRows.map((r) => ({ status: r.status, count: num(r.count) })),
        overdue: overdueTasks,
      },
    });
  }),
);
