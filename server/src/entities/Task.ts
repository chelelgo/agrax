import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  OneToMany,
  Index,
} from "typeorm";
import { Organization } from "./Organization.js";
import { Profile } from "./Profile.js";
import { Farm } from "./Farm.js";
import { Field } from "./Farm.js";
import { CropCycle } from "./Crop.js";
import { Animal } from "./Livestock.js";

export enum TaskType {
  PLANTING = "planting",
  FERTILIZING = "fertilizing",
  SPRAYING = "spraying",
  IRRIGATING = "irrigating",
  WEEDING = "weeding",
  HARVESTING = "harvesting",
  FEEDING = "feeding",
  HEALTH_CHECK = "health_check",
  VACCINATION = "vaccination",
  MILKING = "milking",
  EGG_COLLECTION = "egg_collection",
  BREEDING = "breeding",
  MAINTENANCE = "maintenance",
  INSPECTION = "inspection",
  OTHER = "other",
}

export enum TaskStatus {
  PENDING = "pending",
  IN_PROGRESS = "in_progress",
  COMPLETED = "completed",
  CANCELLED = "cancelled",
  OVERDUE = "overdue",
}

export enum TaskPriority {
  LOW = "low",
  MEDIUM = "medium",
  HIGH = "high",
  URGENT = "urgent",
}

@Entity("tasks")
@Index(["organizationId"])
@Index(["farmId"])
@Index(["assignedToId"])
@Index(["taskType"])
@Index(["status"])
@Index(["priority"])
@Index(["scheduledAt"])
@Index(["dueAt"])
export class Task {
  @PrimaryGeneratedColumn("uuid")
  declare id: string;

  @Column({ type: "uuid" })
  declare organizationId: string;

  @Column({ type: "uuid", nullable: true })
  declare farmId: string | null;

  @Column({ type: "uuid", nullable: true })
  declare fieldId: string | null;

  @Column({ type: "uuid", nullable: true })
  declare cropCycleId: string | null;

  @Column({ type: "uuid", nullable: true })
  declare animalId: string | null;

  @Column({ type: "text" })
  declare title: string;

  @Column({ type: "text", nullable: true })
  declare description: string | null;

  @Column({
    type: "enum",
    enum: TaskType,
  })
  declare taskType: TaskType;

  @Column({
    type: "enum",
    enum: TaskStatus,
    default: TaskStatus.PENDING,
  })
  declare status: TaskStatus;

  @Column({
    type: "enum",
    enum: TaskPriority,
    default: TaskPriority.MEDIUM,
  })
  declare priority: TaskPriority;

  @Column({ type: "uuid", nullable: true })
  declare assignedToId: string | null;

  @Column({ type: "uuid", nullable: true })
  declare createdById: string | null;

  @Column({ type: "timestamptz", nullable: true })
  declare scheduledAt: Date | null;

  @Column({ type: "timestamptz", nullable: true })
  declare startedAt: Date | null;

  @Column({ type: "timestamptz", nullable: true })
  declare completedAt: Date | null;

  @Column({ type: "timestamptz", nullable: true })
  declare dueAt: Date | null;

  @Column({ type: "decimal", precision: 8, scale: 2, nullable: true })
  declare estimatedHours: number | null;

  @Column({ type: "decimal", precision: 8, scale: 2, nullable: true })
  declare actualHours: number | null;

  @Column({ type: "jsonb", nullable: true })
  declare inputs: Array<{
    itemId: string;
    quantity: number;
    unit: string;
  }> | null;

  @Column({ type: "jsonb", nullable: true })
  declare outputs: Array<{
    itemId: string;
    quantity: number;
    unit: string;
  }> | null;

  @Column({ type: "text", nullable: true })
  declare notes: string | null;

  @Column({ type: "jsonb", nullable: true })
  declare checklists: Array<{
    item: string;
    completed: boolean;
  }> | null;

  @CreateDateColumn({ type: "timestamptz" })
  declare createdAt: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  declare updatedAt: Date;

  @ManyToOne(() => Organization, { onDelete: "CASCADE" })
  @JoinColumn({ name: "organization_id" })
  declare organization: Organization;

  @ManyToOne(() => Farm, { onDelete: "SET NULL" })
  @JoinColumn({ name: "farm_id" })
  declare farm: Farm;

  @ManyToOne(() => Field, { onDelete: "SET NULL" })
  @JoinColumn({ name: "field_id" })
  declare field: Field;

  @ManyToOne(() => CropCycle, { onDelete: "SET NULL" })
  @JoinColumn({ name: "crop_cycle_id" })
  declare cropCycle: CropCycle;

  @ManyToOne(() => Animal, { onDelete: "SET NULL" })
  @JoinColumn({ name: "animal_id" })
  declare animal: Animal;

  @ManyToOne(() => Profile, { onDelete: "SET NULL" })
  @JoinColumn({ name: "assigned_to_id" })
  declare assignee: Profile;

  @ManyToOne(() => Profile, { onDelete: "SET NULL" })
  @JoinColumn({ name: "created_by_id" })
  declare creator: Profile;

  @OneToMany(() => TaskTimeLog, (log) => log.task)
  declare timeLogs: TaskTimeLog[];
}

@Entity("task_time_logs")
@Index(["taskId"])
@Index(["workerId"])
@Index(["startedAt"])
export class TaskTimeLog {
  @PrimaryGeneratedColumn("uuid")
  declare id: string;

  @Column({ type: "uuid" })
  declare taskId: string;

  @Column({ type: "uuid" })
  declare workerId: string;

  @Column({ type: "timestamptz" })
  declare startedAt: Date;

  @Column({ type: "timestamptz", nullable: true })
  declare endedAt: Date | null;

  @Column({ type: "decimal", precision: 8, scale: 2, nullable: true })
  declare durationHours: number | null;

  @Column({ type: "text", nullable: true })
  declare notes: string | null;

  @CreateDateColumn({ type: "timestamptz" })
  declare createdAt: Date;

  @ManyToOne(() => Task, (task) => task.timeLogs, { onDelete: "CASCADE" })
  @JoinColumn({ name: "task_id" })
  declare task: Task;

  @ManyToOne(() => Profile, { onDelete: "CASCADE" })
  @JoinColumn({ name: "worker_id" })
  declare worker: Profile;
}

@Entity("workers")
@Index(["organizationId"])
@Index(["userId"])
@Index(["employeeId"])
@Index(["status"])
export class Worker {
  @PrimaryGeneratedColumn("uuid")
  declare id: string;

  @Column({ type: "uuid" })
  declare organizationId: string;

  @Column({ type: "uuid", nullable: true })
  declare userId: string | null;

  @Column({ type: "text" })
  declare employeeId: string;

  @Column({ type: "text", nullable: true })
  declare fullName: string | null;

  @Column({ type: "text", nullable: true })
  declare phone: string | null;

  @Column({ type: "text", nullable: true })
  declare email: string | null;

  @Column({ type: "date", nullable: true })
  declare dateOfBirth: Date | null;

  @Column({ type: "text", nullable: true })
  declare address: string | null;

  @Column({ type: "text", default: "worker" })
  declare role: string;

  @Column({ type: "text", default: "full_time" })
  declare employmentType: string;

  @Column({ type: "date", nullable: true })
  declare hireDate: Date | null;

  @Column({ type: "date", nullable: true })
  declare terminationDate: Date | null;

  @Column({ type: "text", default: "active" })
  declare status: string;

  @Column({ type: "decimal", precision: 10, scale: 2, nullable: true })
  declare hourlyRate: number | null;

  @Column({ type: "decimal", precision: 10, scale: 2, nullable: true })
  declare monthlySalary: number | null;

  @Column({ type: "jsonb", nullable: true })
  declare skills: string[] | null;

  @Column({ type: "jsonb", nullable: true })
  declare certifications: Array<{
    name: string;
    issuedAt: string;
    expiresAt: string | null;
  }> | null;

  @Column({ type: "text", nullable: true })
  declare emergencyContact: string | null;

  @Column({ type: "text", nullable: true })
  declare bankDetails: string | null;

  @CreateDateColumn({ type: "timestamptz" })
  declare createdAt: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  declare updatedAt: Date;

  @ManyToOne(() => Organization, { onDelete: "CASCADE" })
  @JoinColumn({ name: "organization_id" })
  declare organization: Organization;

  @ManyToOne(() => Profile, { onDelete: "SET NULL" })
  @JoinColumn({ name: "user_id" })
  declare user: Profile;

  @OneToMany(() => Attendance, (attendance) => attendance.worker)
  declare attendances: Attendance[];

  @OneToMany(() => Payroll, (payroll) => payroll.worker)
  declare payrolls: Payroll[];
}

@Entity("attendance")
@Index(["organizationId"])
@Index(["workerId"])
@Index(["date"])
export class Attendance {
  @PrimaryGeneratedColumn("uuid")
  declare id: string;

  @Column({ type: "uuid" })
  declare organizationId: string;

  @Column({ type: "uuid" })
  declare workerId: string;

  @Column({ type: "date" })
  declare date: Date;

  @Column({ type: "timestamptz", nullable: true })
  declare checkIn: Date | null;

  @Column({ type: "timestamptz", nullable: true })
  declare checkOut: Date | null;

  @Column({ type: "decimal", precision: 8, scale: 2, nullable: true })
  declare hoursWorked: number | null;

  @Column({ type: "decimal", precision: 8, scale: 2, default: 0 })
  declare overtimeHours: number;

  @Column({ type: "text", default: "present" })
  declare status: string;

  @Column({ type: "text", nullable: true })
  declare notes: string | null;

  @CreateDateColumn({ type: "timestamptz" })
  declare createdAt: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  declare updatedAt: Date;

  @ManyToOne(() => Organization, { onDelete: "CASCADE" })
  @JoinColumn({ name: "organization_id" })
  declare organization: Organization;

  @ManyToOne(() => Worker, (worker) => worker.attendances, { onDelete: "CASCADE" })
  @JoinColumn({ name: "worker_id" })
  declare worker: Worker;
}

@Entity("payrolls")
@Index(["organizationId"])
@Index(["workerId"])
@Index(["payPeriodStart"])
@Index(["payPeriodEnd"])
export class Payroll {
  @PrimaryGeneratedColumn("uuid")
  declare id: string;

  @Column({ type: "uuid" })
  declare organizationId: string;

  @Column({ type: "uuid" })
  declare workerId: string;

  @Column({ type: "date" })
  declare payPeriodStart: Date;

  @Column({ type: "date" })
  declare payPeriodEnd: Date;

  @Column({ type: "decimal", precision: 10, scale: 2, default: 0 })
  declare basePay: number;

  @Column({ type: "decimal", precision: 10, scale: 2, default: 0 })
  declare overtimePay: number;

  @Column({ type: "decimal", precision: 10, scale: 2, default: 0 })
  declare bonuses: number;

  @Column({ type: "decimal", precision: 10, scale: 2, default: 0 })
  declare deductions: number;

  @Column({ type: "decimal", precision: 10, scale: 2, default: 0 })
  declare netPay: number;

  @Column({ type: "text", default: "pending" })
  declare status: string;

  @Column({ type: "date", nullable: true })
  declare paidAt: Date | null;

  @Column({ type: "text", nullable: true })
  declare paymentMethod: string | null;

  @Column({ type: "text", nullable: true })
  declare notes: string | null;

  @CreateDateColumn({ type: "timestamptz" })
  declare createdAt: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  declare updatedAt: Date;

  @ManyToOne(() => Organization, { onDelete: "CASCADE" })
  @JoinColumn({ name: "organization_id" })
  declare organization: Organization;

  @ManyToOne(() => Worker, (worker) => worker.payrolls, { onDelete: "CASCADE" })
  @JoinColumn({ name: "worker_id" })
  declare worker: Worker;
}