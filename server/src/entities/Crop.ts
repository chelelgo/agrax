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
  OneToOne,
} from "typeorm";
import { Organization } from "./Organization.js";
import { Profile } from "./Profile.js";
import { Field } from "./Farm.js";
import { Harvest } from "./Harvest.js";
import { CropCycleStage } from "./enums.js";

@Entity("crop_cycles")
@Index(["organizationId"])
@Index(["fieldId"])
@Index(["varietyId"])
@Index(["stage"])
@Index(["plantedAt"])
export class CropCycle {
  @PrimaryGeneratedColumn("uuid")
  declare id: string;

  @Column({ type: "uuid" })
  declare organizationId: string;

  @Column({ type: "uuid" })
  declare fieldId: string;

  @Column({ type: "uuid" })
  declare varietyId: string;

  @Column({ type: "uuid" })
  declare createdBy: string;

  @Column({ type: "text", nullable: true })
  declare batchName: string | null;

  @Column({
    type: "enum",
    enum: CropCycleStage,
    default: CropCycleStage.PLANNED,
  })
  declare stage: CropCycleStage;

  @Column({ type: "date", nullable: true })
  declare plannedPlantDate: Date | null;

  @Column({ type: "date", nullable: true })
  declare plantedAt: Date | null;

  @Column({ type: "date", nullable: true })
  declare emergedAt: Date | null;

  @Column({ type: "date", nullable: true })
  declare floweringAt: Date | null;

  @Column({ type: "date", nullable: true })
  declare harvestedAt: Date | null;

  @Column({ type: "int", default: 0 })
  declare plantedAreaHectares: number;

  @Column({ type: "int", default: 0 })
  declare plantPopulation: number;

  @Column({ type: "text", nullable: true })
  declare notes: string | null;

  @CreateDateColumn({ type: "timestamptz" })
  declare createdAt: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  declare updatedAt: Date;

  @ManyToOne(() => Organization, { onDelete: "CASCADE" })
  @JoinColumn({ name: "organization_id" })
  declare organization: Organization;

  @ManyToOne(() => Field, { onDelete: "CASCADE" })
  @JoinColumn({ name: "field_id" })
  declare field: Field;

  @ManyToOne(() => CropVariety, (variety) => variety.cropCycles)
  @JoinColumn({ name: "variety_id" })
  declare variety: CropVariety;

  @ManyToOne(() => Profile, { onDelete: "SET NULL" })
  @JoinColumn({ name: "created_by" })
  declare createdByProfile: Profile;

  @OneToMany(() => Harvest, (harvest) => harvest.cropCycle)
  declare harvests: Harvest[];

  @OneToMany(() => CropActivity, (activity) => activity.cropCycle)
  declare activities: CropActivity[];
}

@Entity("crop_varieties")
@Index(["organizationId"])
@Index(["cropType"])
export class CropVariety {
  @PrimaryGeneratedColumn("uuid")
  declare id: string;

  @Column({ type: "uuid" })
  declare organizationId: string;

  @Column({ type: "text" })
  declare name: string;

  @Column({ type: "text" })
  declare cropType: string;

  @Column({ type: "text", nullable: true })
  declare description: string | null;

  @Column({ type: "int", nullable: true })
  declare daysToMaturity: number | null;

  @Column({ type: "int", nullable: true })
  declare daysToFlowering: number | null;

  @Column({ type: "decimal", precision: 8, scale: 2, nullable: true })
  declare expectedYieldKgPerHectare: number | null;

  @Column({ type: "decimal", precision: 5, scale: 2, nullable: true })
  declare seedRateKgPerHectare: number | null;

  @Column({ type: "jsonb", nullable: true })
  declare characteristics: Record<string, any> | null;

  @Column({ type: "boolean", default: true })
  declare isActive: boolean;

  @CreateDateColumn({ type: "timestamptz" })
  declare createdAt: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  declare updatedAt: Date;

  @ManyToOne(() => Organization, { onDelete: "CASCADE" })
  @JoinColumn({ name: "organization_id" })
  declare organization: Organization;

  @OneToMany(() => CropCycle, (cycle) => cycle.variety)
  declare cropCycles: CropCycle[];
}

@Entity("crop_activities")
@Index(["cropCycleId"])
@Index(["activityType"])
@Index(["performedAt"])
export class CropActivity {
  @PrimaryGeneratedColumn("uuid")
  declare id: string;

  @Column({ type: "uuid" })
  declare cropCycleId: string;

  @Column({ type: "uuid" })
  declare organizationId: string;

  @Column({ type: "text" })
  declare activityType: string;

  @Column({ type: "text", nullable: true })
  declare description: string | null;

  @Column({ type: "jsonb", nullable: true })
  declare inputs: Record<string, any> | null;

  @Column({ type: "decimal", precision: 12, scale: 2, default: 0 })
  declare cost: number;

  @Column({ type: "uuid", nullable: true })
  declare performedBy: string | null;

  @Column({ type: "timestamptz" })
  declare performedAt: Date;

  @CreateDateColumn({ type: "timestamptz" })
  declare createdAt: Date;

  @ManyToOne(() => CropCycle, { onDelete: "CASCADE" })
  @JoinColumn({ name: "crop_cycle_id" })
  declare cropCycle: CropCycle;

  @ManyToOne(() => Organization, { onDelete: "CASCADE" })
  @JoinColumn({ name: "organization_id" })
  declare organization: Organization;

  @ManyToOne(() => Profile, { onDelete: "SET NULL" })
  @JoinColumn({ name: "performed_by" })
  declare performer: Profile;
}