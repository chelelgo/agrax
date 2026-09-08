import { Router, Response } from "express";
import { z } from "zod";
import { AppDataSource } from "../config/data-source.js";
import {
  Task,
  TaskTimeLog,
  Worker,
  Attendance,
  Payroll,
  TaskType,
  TaskStatus,
  TaskPriority,
} from "../entities/Task.js";
import { Farm, Field } from "../entities/Farm.js";
import { CropCycle } from "../entities/Crop.js";
import { Animal } from "../entities/Livestock.js";
import { OrgRole } from "../entities/enums.js";
import {
  AuthenticatedRequest,
  requireOrgRoleFromParam,
  asyncHandler,
  AppError,
} from "../middleware/index.js";

export const taskRoutes: Router = Router();

const READ_ROLES = [
  OrgRole.OWNER,
  OrgRole.MANAGER,
  OrgRole.WORKER,
  OrgRole.ACCOUNTANT,
  OrgRole.VET,
  OrgRole.VIEWER,
] as const;

const MANAGE_ROLES = [OrgRole.OWNER, OrgRole.MANAGER] as const;

const HR_ROLES = [OrgRole.OWNER, OrgRole.MANAGER, OrgRole.ACCOUNTANT] as const;

const checklistSchema = z.array(
  z.object({
    item: z.string(),
    completed: z.boolean(),
  }),
);

const resourceSchema = z.array(
  z.object({
    itemId: z.string().uuid(),
    quantity: z.number(),
    unit: z.string(),
  }),
);

const createTaskSchema = z.object({
  farmId: z.string().uuid().optional(),
  fieldId: z.string().uuid().optional(),
  cropCycleId: z.string().uuid().optional(),
  animalId: z.string().uuid().optional(),
  title: z.string().min(1).max(200),
  description: z.string().optional(),
  taskType: z.nativeEnum(TaskType),
  status: z.nativeEnum(TaskStatus).optional(),
  priority: z.nativeEnum(TaskPriority).optional(),
  assignedToId: z.string().uuid().optional(),
  scheduledAt: z.string().datetime().optional(),
  dueAt: z.string().datetime().optional(),
  estimatedHours: z.number().nonnegative().optional(),
  inputs: resourceSchema.optional(),
  outputs: resourceSchema.optional(),
  checklists: checklistSchema.optional(),
  notes: z.string().optional(),
});

const updateTaskSchema = z.object({
  farmId: z.string().uuid().optional().nullable(),
  fieldId: z.string().uuid().optional().nullable(),
  cropCycleId: z.string().uuid().optional().nullable(),
  animalId: z.string().uuid().optional().nullable(),
  title: z.string().min(1).max(200).optional(),
  description: z.string().optional(),
  taskType: z.nativeEnum(TaskType).optional(),
  status: z.nativeEnum(TaskStatus).optional(),
  priority: z.nativeEnum(TaskPriority).optional(),
  assignedToId: z.string().uuid().optional().nullable(),
  scheduledAt: z.string().datetime().optional(),
  startedAt: z.string().datetime().optional(),
  completedAt: z.string().datetime().optional(),
  dueAt: z.string().datetime().optional(),
  estimatedHours: z.number().nonnegative().optional(),
  actualHours: z.number().nonnegative().optional(),
  inputs: resourceSchema.optional(),
  outputs: resourceSchema.optional(),
  checklists: checklistSchema.optional(),
  notes: z.string().optional(),
});

const createTimeLogSchema = z.object({
  workerId: z.string().uuid(),
  startedAt: z.string().datetime(),
  endedAt: z.string().datetime().optional(),
  notes: z.string().optional(),
});

const updateTimeLogSchema = z.object({
  startedAt: z.string().datetime().optional(),
  endedAt: z.string().datetime().optional(),
  notes: z.string().optional(),
});

const createWorkerSchema = z.object({
  userId: z.string().uuid().optional(),
  employeeId: z.string().min(1).max(50),
  fullName: z.string().max(200).optional(),
  phone: z.string().max(50).optional(),
  email: z.string().email().optional(),
  dateOfBirth: z.string().optional(),
  address: z.string().optional(),
  role: z.string().default("worker"),
  employmentType: z.string().default("full_time"),
  hireDate: z.string().optional(),
  hourlyRate: z.number().nonnegative().optional(),
  monthlySalary: z.number().nonnegative().optional(),
  skills: z.array(z.string()).optional(),
  certifications: z
    .array(
      z.object({
        name: z.string(),
        issuedAt: z.string(),
        expiresAt: z.string().nullable(),
      }),
    )
    .optional(),
  emergencyContact: z.string().optional(),
  bankDetails: z.string().optional(),
});

const updateWorkerSchema = z.object({
  userId: z.string().uuid().optional().nullable(),
  employeeId: z.string().min(1).max(50).optional(),
  fullName: z.string().max(200).optional(),
  phone: z.string().max(50).optional(),
  email: z.string().email().optional(),
  dateOfBirth: z.string().optional(),
  address: z.string().optional(),
  role: z.string().optional(),
  employmentType: z.string().optional(),
  hireDate: z.string().optional(),
  terminationDate: z.string().optional(),
  status: z.string().optional(),
  hourlyRate: z.number().nonnegative().optional(),
  monthlySalary: z.number().nonnegative().optional(),
  skills: z.array(z.string()).optional(),
  certifications: z
    .array(
      z.object({
        name: z.string(),
        issuedAt: z.string(),
        expiresAt: z.string().nullable(),
      }),
    )
    .optional(),
  emergencyContact: z.string().optional(),
  bankDetails: z.string().optional(),
});

const createAttendanceSchema = z.object({
  workerId: z.string().uuid(),
  date: z.string(),
  checkIn: z.string().datetime().optional(),
  checkOut: z.string().datetime().optional(),
  hoursWorked: z.number().nonnegative().optional(),
  overtimeHours: z.number().nonnegative().default(0),
  status: z.string().default("present"),
  notes: z.string().optional(),
});

const updateAttendanceSchema = z.object({
  date: z.string().optional(),
  checkIn: z.string().datetime().optional(),
  checkOut: z.string().datetime().optional(),
  hoursWorked: z.number().nonnegative().optional(),
  overtimeHours: z.number().nonnegative().optional(),
  status: z.string().optional(),
  notes: z.string().optional(),
});

const createPayrollSchema = z.object({
  workerId: z.string().uuid(),
  payPeriodStart: z.string(),
  payPeriodEnd: z.string(),
  basePay: z.number().nonnegative().default(0),
  overtimePay: z.number().nonnegative().default(0),
  bonuses: z.number().nonnegative().default(0),
  deductions: z.number().nonnegative().default(0),
  paymentMethod: z.string().optional(),
  notes: z.string().optional(),
});

const updatePayrollSchema = z.object({
  payPeriodStart: z.string().optional(),
  payPeriodEnd: z.string().optional(),
  basePay: z.number().nonnegative().optional(),
  overtimePay: z.number().nonnegative().optional(),
  bonuses: z.number().nonnegative().optional(),
  deductions: z.number().nonnegative().optional(),
  status: z.string().optional(),
  paidAt: z.string().optional(),
  paymentMethod: z.string().optional(),
  notes: z.string().optional(),
});

// Hours between two instants, rounded to 2dp.
function hoursBetween(start: Date, end: Date): number {
  return Math.round(((end.getTime() - start.getTime()) / 3_600_000) * 100) / 100;
}

// ============ WORKERS ============

taskRoutes.get(
  "/workers",
  requireOrgRoleFromParam("organizationId", ...READ_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = (req.query.organizationId as string) || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const workerRepo = AppDataSource.getRepository(Worker);
    const qb = workerRepo
      .createQueryBuilder("worker")
      .leftJoinAndSelect("worker.user", "user")
      .where("worker.organizationId = :orgId", { orgId });

    if (req.query.status) {
      qb.andWhere("worker.status = :status", { status: req.query.status });
    }
    if (req.query.role) {
      qb.andWhere("worker.role = :role", { role: req.query.role });
    }

    const workers = await qb.orderBy("worker.employeeId", "ASC").getMany();

    res.json(workers);
  }),
);

taskRoutes.get(
  "/workers/:workerId",
  requireOrgRoleFromParam("organizationId", ...READ_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = (req.query.organizationId as string) || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const workerRepo = AppDataSource.getRepository(Worker);
    const worker = await workerRepo.findOne({
      where: { id: req.params.workerId, organizationId: orgId },
      relations: ["user"],
    });

    if (!worker) {
      throw new AppError(404, "Worker not found");
    }

    res.json(worker);
  }),
);

taskRoutes.post(
  "/workers",
  requireOrgRoleFromParam("organizationId", ...HR_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.body.organizationId || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const data = createWorkerSchema.parse(req.body);

    const workerRepo = AppDataSource.getRepository(Worker);
    const existing = await workerRepo.findOne({
      where: { employeeId: data.employeeId, organizationId: orgId },
    });
    if (existing) {
      throw new AppError(409, "A worker with that employee ID already exists");
    }

    const worker = workerRepo.create({
      ...data,
      organizationId: orgId,
      dateOfBirth: data.dateOfBirth ? new Date(data.dateOfBirth) : null,
      hireDate: data.hireDate ? new Date(data.hireDate) : null,
    });
    await workerRepo.save(worker);

    res.status(201).json(worker);
  }),
);

taskRoutes.patch(
  "/workers/:workerId",
  requireOrgRoleFromParam("organizationId", ...HR_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.body.organizationId || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const data = updateWorkerSchema.parse(req.body);

    const workerRepo = AppDataSource.getRepository(Worker);
    const worker = await workerRepo.findOne({
      where: { id: req.params.workerId, organizationId: orgId },
    });

    if (!worker) {
      throw new AppError(404, "Worker not found");
    }

    if (data.employeeId && data.employeeId !== worker.employeeId) {
      const existing = await workerRepo.findOne({
        where: { employeeId: data.employeeId, organizationId: orgId },
      });
      if (existing) {
        throw new AppError(409, "A worker with that employee ID already exists");
      }
    }

    const updateData: Record<string, unknown> = { ...data };
    if (data.dateOfBirth) updateData.dateOfBirth = new Date(data.dateOfBirth);
    if (data.hireDate) updateData.hireDate = new Date(data.hireDate);
    if (data.terminationDate) updateData.terminationDate = new Date(data.terminationDate);

    Object.assign(worker, updateData);
    await workerRepo.save(worker);

    res.json(worker);
  }),
);

taskRoutes.delete(
  "/workers/:workerId",
  requireOrgRoleFromParam("organizationId", ...MANAGE_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = (req.query.organizationId as string) || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const workerRepo = AppDataSource.getRepository(Worker);
    const result = await workerRepo.delete({ id: req.params.workerId, organizationId: orgId });

    if (result.affected === 0) {
      throw new AppError(404, "Worker not found");
    }

    res.status(204).send();
  }),
);

// ============ ATTENDANCE ============

taskRoutes.get(
  "/attendance",
  requireOrgRoleFromParam("organizationId", ...READ_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = (req.query.organizationId as string) || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const attendanceRepo = AppDataSource.getRepository(Attendance);
    const qb = attendanceRepo
      .createQueryBuilder("attendance")
      .leftJoinAndSelect("attendance.worker", "worker")
      .where("attendance.organizationId = :orgId", { orgId });

    if (req.query.workerId) {
      qb.andWhere("attendance.workerId = :workerId", { workerId: req.query.workerId });
    }
    if (req.query.startDate) {
      qb.andWhere("attendance.date >= :startDate", { startDate: req.query.startDate });
    }
    if (req.query.endDate) {
      qb.andWhere("attendance.date <= :endDate", { endDate: req.query.endDate });
    }

    const records = await qb.orderBy("attendance.date", "DESC").getMany();

    res.json(records);
  }),
);

taskRoutes.post(
  "/attendance",
  requireOrgRoleFromParam("organizationId", ...HR_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.body.organizationId || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const data = createAttendanceSchema.parse(req.body);

    const worker = await AppDataSource.getRepository(Worker).findOne({
      where: { id: data.workerId, organizationId: orgId },
    });
    if (!worker) {
      throw new AppError(404, "Worker not found");
    }

    const checkIn = data.checkIn ? new Date(data.checkIn) : null;
    const checkOut = data.checkOut ? new Date(data.checkOut) : null;

    const attendanceRepo = AppDataSource.getRepository(Attendance);
    const attendance = attendanceRepo.create({
      ...data,
      organizationId: orgId,
      date: new Date(data.date),
      checkIn,
      checkOut,
      hoursWorked:
        data.hoursWorked ?? (checkIn && checkOut ? hoursBetween(checkIn, checkOut) : null),
    });
    await attendanceRepo.save(attendance);

    res.status(201).json(attendance);
  }),
);

taskRoutes.patch(
  "/attendance/:attendanceId",
  requireOrgRoleFromParam("organizationId", ...HR_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.body.organizationId || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const data = updateAttendanceSchema.parse(req.body);

    const attendanceRepo = AppDataSource.getRepository(Attendance);
    const attendance = await attendanceRepo.findOne({
      where: { id: req.params.attendanceId, organizationId: orgId },
    });

    if (!attendance) {
      throw new AppError(404, "Attendance record not found");
    }

    const updateData: Record<string, unknown> = { ...data };
    if (data.date) updateData.date = new Date(data.date);
    if (data.checkIn) updateData.checkIn = new Date(data.checkIn);
    if (data.checkOut) updateData.checkOut = new Date(data.checkOut);

    if (data.hoursWorked === undefined && (data.checkIn || data.checkOut)) {
      const checkIn = data.checkIn ? new Date(data.checkIn) : attendance.checkIn;
      const checkOut = data.checkOut ? new Date(data.checkOut) : attendance.checkOut;
      if (checkIn && checkOut) {
        updateData.hoursWorked = hoursBetween(checkIn, checkOut);
      }
    }

    Object.assign(attendance, updateData);
    await attendanceRepo.save(attendance);

    res.json(attendance);
  }),
);

taskRoutes.delete(
  "/attendance/:attendanceId",
  requireOrgRoleFromParam("organizationId", ...HR_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = (req.query.organizationId as string) || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const attendanceRepo = AppDataSource.getRepository(Attendance);
    const result = await attendanceRepo.delete({
      id: req.params.attendanceId,
      organizationId: orgId,
    });

    if (result.affected === 0) {
      throw new AppError(404, "Attendance record not found");
    }

    res.status(204).send();
  }),
);

// ============ PAYROLL ============

taskRoutes.get(
  "/payrolls",
  requireOrgRoleFromParam("organizationId", ...HR_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = (req.query.organizationId as string) || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const payrollRepo = AppDataSource.getRepository(Payroll);
    const qb = payrollRepo
      .createQueryBuilder("payroll")
      .leftJoinAndSelect("payroll.worker", "worker")
      .where("payroll.organizationId = :orgId", { orgId });

    if (req.query.workerId) {
      qb.andWhere("payroll.workerId = :workerId", { workerId: req.query.workerId });
    }
    if (req.query.status) {
      qb.andWhere("payroll.status = :status", { status: req.query.status });
    }
    if (req.query.startDate) {
      qb.andWhere("payroll.payPeriodStart >= :startDate", { startDate: req.query.startDate });
    }
    if (req.query.endDate) {
      qb.andWhere("payroll.payPeriodEnd <= :endDate", { endDate: req.query.endDate });
    }

    const payrolls = await qb.orderBy("payroll.payPeriodStart", "DESC").getMany();

    res.json(payrolls);
  }),
);

taskRoutes.get(
  "/payrolls/:payrollId",
  requireOrgRoleFromParam("organizationId", ...HR_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = (req.query.organizationId as string) || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const payrollRepo = AppDataSource.getRepository(Payroll);
    const payroll = await payrollRepo.findOne({
      where: { id: req.params.payrollId, organizationId: orgId },
      relations: ["worker"],
    });

    if (!payroll) {
      throw new AppError(404, "Payroll record not found");
    }

    res.json(payroll);
  }),
);

taskRoutes.post(
  "/payrolls",
  requireOrgRoleFromParam("organizationId", ...HR_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.body.organizationId || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const data = createPayrollSchema.parse(req.body);

    const worker = await AppDataSource.getRepository(Worker).findOne({
      where: { id: data.workerId, organizationId: orgId },
    });
    if (!worker) {
      throw new AppError(404, "Worker not found");
    }

    const payrollRepo = AppDataSource.getRepository(Payroll);
    const payroll = payrollRepo.create({
      ...data,
      organizationId: orgId,
      payPeriodStart: new Date(data.payPeriodStart),
      payPeriodEnd: new Date(data.payPeriodEnd),
      netPay: data.basePay + data.overtimePay + data.bonuses - data.deductions,
    });
    await payrollRepo.save(payroll);

    res.status(201).json(payroll);
  }),
);

taskRoutes.patch(
  "/payrolls/:payrollId",
  requireOrgRoleFromParam("organizationId", ...HR_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.body.organizationId || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const data = updatePayrollSchema.parse(req.body);

    const payrollRepo = AppDataSource.getRepository(Payroll);
    const payroll = await payrollRepo.findOne({
      where: { id: req.params.payrollId, organizationId: orgId },
    });

    if (!payroll) {
      throw new AppError(404, "Payroll record not found");
    }

    const updateData: Record<string, unknown> = { ...data };
    if (data.payPeriodStart) updateData.payPeriodStart = new Date(data.payPeriodStart);
    if (data.payPeriodEnd) updateData.payPeriodEnd = new Date(data.payPeriodEnd);
    if (data.paidAt) updateData.paidAt = new Date(data.paidAt);

    // Recompute net pay whenever any of its components move.
    const basePay = data.basePay ?? payroll.basePay;
    const overtimePay = data.overtimePay ?? payroll.overtimePay;
    const bonuses = data.bonuses ?? payroll.bonuses;
    const deductions = data.deductions ?? payroll.deductions;
    updateData.netPay = Number(basePay) + Number(overtimePay) + Number(bonuses) - Number(deductions);

    Object.assign(payroll, updateData);
    await payrollRepo.save(payroll);

    res.json(payroll);
  }),
);

taskRoutes.delete(
  "/payrolls/:payrollId",
  requireOrgRoleFromParam("organizationId", OrgRole.OWNER, OrgRole.ACCOUNTANT),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = (req.query.organizationId as string) || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const payrollRepo = AppDataSource.getRepository(Payroll);
    const result = await payrollRepo.delete({ id: req.params.payrollId, organizationId: orgId });

    if (result.affected === 0) {
      throw new AppError(404, "Payroll record not found");
    }

    res.status(204).send();
  }),
);

// ============ TASKS ============

taskRoutes.get(
  "/",
  requireOrgRoleFromParam("organizationId", ...READ_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = (req.query.organizationId as string) || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const taskRepo = AppDataSource.getRepository(Task);
    const qb = taskRepo
      .createQueryBuilder("task")
      .leftJoinAndSelect("task.farm", "farm")
      .leftJoinAndSelect("task.field", "field")
      .leftJoinAndSelect("task.assignee", "assignee")
      .where("task.organizationId = :orgId", { orgId });

    if (req.query.farmId) {
      qb.andWhere("task.farmId = :farmId", { farmId: req.query.farmId });
    }
    if (req.query.status) {
      qb.andWhere("task.status = :status", { status: req.query.status });
    }
    if (req.query.taskType) {
      qb.andWhere("task.taskType = :taskType", { taskType: req.query.taskType });
    }
    if (req.query.priority) {
      qb.andWhere("task.priority = :priority", { priority: req.query.priority });
    }
    if (req.query.assignedToId) {
      qb.andWhere("task.assignedToId = :assignedToId", {
        assignedToId: req.query.assignedToId,
      });
    }
    if (req.query.dueBefore) {
      qb.andWhere("task.dueAt <= :dueBefore", { dueBefore: req.query.dueBefore });
    }

    const tasks = await qb
      .orderBy("task.dueAt", "ASC", "NULLS LAST")
      .addOrderBy("task.createdAt", "DESC")
      .getMany();

    res.json(tasks);
  }),
);

taskRoutes.get(
  "/:taskId",
  requireOrgRoleFromParam("organizationId", ...READ_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = (req.query.organizationId as string) || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const taskRepo = AppDataSource.getRepository(Task);
    const task = await taskRepo.findOne({
      where: { id: req.params.taskId, organizationId: orgId },
      relations: [
        "farm",
        "field",
        "cropCycle",
        "animal",
        "assignee",
        "creator",
        "timeLogs",
        "timeLogs.worker",
      ],
    });

    if (!task) {
      throw new AppError(404, "Task not found");
    }

    res.json(task);
  }),
);

taskRoutes.post(
  "/",
  requireOrgRoleFromParam("organizationId", ...MANAGE_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.body.organizationId || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const data = createTaskSchema.parse(req.body);

    if (data.farmId) {
      const farm = await AppDataSource.getRepository(Farm).findOne({
        where: { id: data.farmId, organizationId: orgId },
      });
      if (!farm) {
        throw new AppError(404, "Farm not found");
      }
    }

    if (data.fieldId) {
      const field = await AppDataSource.getRepository(Field).findOne({
        where: { id: data.fieldId, organizationId: orgId },
      });
      if (!field) {
        throw new AppError(404, "Field not found");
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

    const taskRepo = AppDataSource.getRepository(Task);
    const task = taskRepo.create({
      ...data,
      organizationId: orgId,
      createdById: req.user!.id,
      scheduledAt: data.scheduledAt ? new Date(data.scheduledAt) : null,
      dueAt: data.dueAt ? new Date(data.dueAt) : null,
    });
    await taskRepo.save(task);

    res.status(201).json(task);
  }),
);

taskRoutes.patch(
  "/:taskId",
  requireOrgRoleFromParam(
    "organizationId",
    OrgRole.OWNER,
    OrgRole.MANAGER,
    OrgRole.WORKER,
    OrgRole.VET,
  ),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.body.organizationId || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const data = updateTaskSchema.parse(req.body);

    const taskRepo = AppDataSource.getRepository(Task);
    const task = await taskRepo.findOne({
      where: { id: req.params.taskId, organizationId: orgId },
    });

    if (!task) {
      throw new AppError(404, "Task not found");
    }

    const updateData: Record<string, unknown> = { ...data };
    if (data.scheduledAt) updateData.scheduledAt = new Date(data.scheduledAt);
    if (data.startedAt) updateData.startedAt = new Date(data.startedAt);
    if (data.completedAt) updateData.completedAt = new Date(data.completedAt);
    if (data.dueAt) updateData.dueAt = new Date(data.dueAt);

    // Stamp the lifecycle timestamps when status moves and the caller didn't set them.
    if (data.status === TaskStatus.IN_PROGRESS && !task.startedAt && !data.startedAt) {
      updateData.startedAt = new Date();
    }
    if (data.status === TaskStatus.COMPLETED && !data.completedAt) {
      updateData.completedAt = new Date();
    }

    Object.assign(task, updateData);
    await taskRepo.save(task);

    res.json(task);
  }),
);

taskRoutes.delete(
  "/:taskId",
  requireOrgRoleFromParam("organizationId", ...MANAGE_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = (req.query.organizationId as string) || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const taskRepo = AppDataSource.getRepository(Task);
    const result = await taskRepo.delete({ id: req.params.taskId, organizationId: orgId });

    if (result.affected === 0) {
      throw new AppError(404, "Task not found");
    }

    res.status(204).send();
  }),
);

// ============ TASK TIME LOGS ============

taskRoutes.get(
  "/:taskId/time-logs",
  requireOrgRoleFromParam("organizationId", ...READ_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = (req.query.organizationId as string) || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const task = await AppDataSource.getRepository(Task).findOne({
      where: { id: req.params.taskId, organizationId: orgId },
    });
    if (!task) {
      throw new AppError(404, "Task not found");
    }

    const logRepo = AppDataSource.getRepository(TaskTimeLog);
    const logs = await logRepo.find({
      where: { taskId: task.id },
      relations: ["worker"],
      order: { startedAt: "DESC" },
    });

    res.json(logs);
  }),
);

taskRoutes.post(
  "/:taskId/time-logs",
  requireOrgRoleFromParam(
    "organizationId",
    OrgRole.OWNER,
    OrgRole.MANAGER,
    OrgRole.WORKER,
    OrgRole.VET,
  ),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.body.organizationId || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const data = createTimeLogSchema.parse(req.body);

    const task = await AppDataSource.getRepository(Task).findOne({
      where: { id: req.params.taskId, organizationId: orgId },
    });
    if (!task) {
      throw new AppError(404, "Task not found");
    }

    const startedAt = new Date(data.startedAt);
    const endedAt = data.endedAt ? new Date(data.endedAt) : null;

    const logRepo = AppDataSource.getRepository(TaskTimeLog);
    const log = logRepo.create({
      ...data,
      taskId: task.id,
      startedAt,
      endedAt,
      durationHours: endedAt ? hoursBetween(startedAt, endedAt) : null,
    });
    await logRepo.save(log);

    res.status(201).json(log);
  }),
);

taskRoutes.patch(
  "/:taskId/time-logs/:logId",
  requireOrgRoleFromParam(
    "organizationId",
    OrgRole.OWNER,
    OrgRole.MANAGER,
    OrgRole.WORKER,
    OrgRole.VET,
  ),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.body.organizationId || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const data = updateTimeLogSchema.parse(req.body);

    const task = await AppDataSource.getRepository(Task).findOne({
      where: { id: req.params.taskId, organizationId: orgId },
    });
    if (!task) {
      throw new AppError(404, "Task not found");
    }

    const logRepo = AppDataSource.getRepository(TaskTimeLog);
    const log = await logRepo.findOne({ where: { id: req.params.logId, taskId: task.id } });
    if (!log) {
      throw new AppError(404, "Time log not found");
    }

    const startedAt = data.startedAt ? new Date(data.startedAt) : log.startedAt;
    const endedAt = data.endedAt ? new Date(data.endedAt) : log.endedAt;

    Object.assign(log, {
      ...data,
      startedAt,
      endedAt,
      durationHours: endedAt ? hoursBetween(startedAt, endedAt) : null,
    });
    await logRepo.save(log);

    res.json(log);
  }),
);

taskRoutes.delete(
  "/:taskId/time-logs/:logId",
  requireOrgRoleFromParam("organizationId", ...MANAGE_ROLES),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = (req.query.organizationId as string) || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const task = await AppDataSource.getRepository(Task).findOne({
      where: { id: req.params.taskId, organizationId: orgId },
    });
    if (!task) {
      throw new AppError(404, "Task not found");
    }

    const logRepo = AppDataSource.getRepository(TaskTimeLog);
    const result = await logRepo.delete({ id: req.params.logId, taskId: task.id });

    if (result.affected === 0) {
      throw new AppError(404, "Time log not found");
    }

    res.status(204).send();
  }),
);
