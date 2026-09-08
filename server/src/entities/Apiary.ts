import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
  Index,
} from "typeorm";
import { Organization } from "./Organization.js";
import { Profile } from "./Profile.js";
import { Farm } from "./Farm.js";
import { HiveType, HiveStatus, ForageSeason } from "./enums.js";

@Entity("apiaries")
@Index(["organizationId"])
@Index(["farmId"])
export class Apiary {
  @PrimaryGeneratedColumn("uuid")
  declare id: string;

  @Column({ type: "uuid" })
  declare organizationId: string;

  @Column({ type: "uuid" })
  declare farmId: string;

  @Column({ type: "text" })
  declare name: string;

  @Column({ type: "text", nullable: true })
  declare description: string | null;

  @Column({ type: "decimal", precision: 10, scale: 7, nullable: true })
  declare latitude: number | null;

  @Column({ type: "decimal", precision: 10, scale: 7, nullable: true })
  declare longitude: number | null;

  @Column({ type: "date", nullable: true })
  declare lastInspectedAt: Date | null;

  @Column({ type: "boolean", default: true })
  declare isActive: boolean;

  @CreateDateColumn({ type: "timestamptz" })
  declare createdAt: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  declare updatedAt: Date;

  @ManyToOne(() => Organization, { onDelete: "CASCADE" })
  @JoinColumn({ name: "organization_id" })
  declare organization: Organization;

  @ManyToOne(() => Farm, { onDelete: "CASCADE" })
  @JoinColumn({ name: "farm_id" })
  declare farm: Farm;

  @OneToMany(() => Hive, (hive) => hive.apiary)
  declare hives: Hive[];

  @OneToMany(() => ForageLog, (log) => log.apiary)
  declare forageLogs: ForageLog[];

  @OneToMany(() => HoneyExtraction, (extraction) => extraction.apiary)
  declare extractions: HoneyExtraction[];
}

@Entity("hives")
@Index(["organizationId"])
@Index(["apiaryId"])
@Index(["status"])
export class Hive {
  @PrimaryGeneratedColumn("uuid")
  declare id: string;

  @Column({ type: "uuid" })
  declare organizationId: string;

  @Column({ type: "uuid" })
  declare apiaryId: string;

  @Column({ type: "text" })
  declare code: string;

  @Column({ type: "enum", enum: HiveType, default: HiveType.LANGSTROTH })
  declare hiveType: HiveType;

  @Column({ type: "date", nullable: true })
  declare queenInstalledAt: Date | null;

  @Column({ type: "text", nullable: true })
  declare temperament: string | null;

  @Column({ type: "int", default: 0 })
  declare supers: number;

  /** Mites per 100 bees at the most recent count. */
  @Column({ type: "decimal", precision: 6, scale: 2, default: 0 })
  declare varroaCount: number;

  @Column({ type: "enum", enum: HiveStatus, default: HiveStatus.STRONG })
  declare status: HiveStatus;

  @Column({ type: "text", nullable: true })
  declare notes: string | null;

  @CreateDateColumn({ type: "timestamptz" })
  declare createdAt: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  declare updatedAt: Date;

  @ManyToOne(() => Organization, { onDelete: "CASCADE" })
  @JoinColumn({ name: "organization_id" })
  declare organization: Organization;

  @ManyToOne(() => Apiary, (apiary) => apiary.hives, { onDelete: "CASCADE" })
  @JoinColumn({ name: "apiary_id" })
  declare apiary: Apiary;

  @OneToMany(() => HiveInspection, (inspection) => inspection.hive)
  declare inspections: HiveInspection[];
}

@Entity("hive_inspections")
@Index(["organizationId"])
@Index(["hiveId"])
@Index(["inspectedAt"])
export class HiveInspection {
  @PrimaryGeneratedColumn("uuid")
  declare id: string;

  @Column({ type: "uuid" })
  declare organizationId: string;

  @Column({ type: "uuid" })
  declare hiveId: string;

  /** Sighted / eggs only / re-queened / absent. */
  @Column({ type: "text", nullable: true })
  declare queenStatus: string | null;

  @Column({ type: "int", default: 0 })
  declare supers: number;

  @Column({ type: "text", nullable: true })
  declare pests: string | null;

  @Column({ type: "decimal", precision: 6, scale: 2, nullable: true })
  declare varroaCount: number | null;

  @Column({ type: "text", nullable: true })
  declare treatment: string | null;

  @Column({ type: "text", nullable: true })
  declare notes: string | null;

  @Column({ type: "uuid", nullable: true })
  declare inspectedBy: string | null;

  @Column({ type: "timestamptz" })
  declare inspectedAt: Date;

  @CreateDateColumn({ type: "timestamptz" })
  declare createdAt: Date;

  @ManyToOne(() => Organization, { onDelete: "CASCADE" })
  @JoinColumn({ name: "organization_id" })
  declare organization: Organization;

  @ManyToOne(() => Hive, (hive) => hive.inspections, { onDelete: "CASCADE" })
  @JoinColumn({ name: "hive_id" })
  declare hive: Hive;

  @ManyToOne(() => Profile, { onDelete: "SET NULL" })
  @JoinColumn({ name: "inspected_by" })
  declare inspector: Profile;
}

@Entity("forage_logs")
@Index(["organizationId"])
@Index(["apiaryId"])
@Index(["recordedAt"])
export class ForageLog {
  @PrimaryGeneratedColumn("uuid")
  declare id: string;

  @Column({ type: "uuid" })
  declare organizationId: string;

  @Column({ type: "uuid" })
  declare apiaryId: string;

  @Column({ type: "text" })
  declare flora: string;

  @Column({ type: "enum", enum: ForageSeason, default: ForageSeason.MID })
  declare season: ForageSeason;

  @Column({ type: "boolean", default: false })
  declare swarmAlert: boolean;

  @Column({ type: "text", nullable: true })
  declare treatment: string | null;

  @Column({ type: "text", nullable: true })
  declare notes: string | null;

  @Column({ type: "date" })
  declare recordedAt: Date;

  @CreateDateColumn({ type: "timestamptz" })
  declare createdAt: Date;

  @ManyToOne(() => Organization, { onDelete: "CASCADE" })
  @JoinColumn({ name: "organization_id" })
  declare organization: Organization;

  @ManyToOne(() => Apiary, (apiary) => apiary.forageLogs, { onDelete: "CASCADE" })
  @JoinColumn({ name: "apiary_id" })
  declare apiary: Apiary;
}

@Entity("honey_extractions")
@Index(["organizationId"])
@Index(["apiaryId"])
@Index(["extractedAt"])
export class HoneyExtraction {
  @PrimaryGeneratedColumn("uuid")
  declare id: string;

  @Column({ type: "uuid" })
  declare organizationId: string;

  @Column({ type: "uuid" })
  declare apiaryId: string;

  @Column({ type: "text" })
  declare batchCode: string;

  @Column({ type: "decimal", precision: 10, scale: 2, default: 0 })
  declare honeyKg: number;

  @Column({ type: "decimal", precision: 10, scale: 2, default: 0 })
  declare beeswaxKg: number;

  @Column({ type: "decimal", precision: 10, scale: 2, default: 0 })
  declare propolisGrams: number;

  @Column({ type: "decimal", precision: 10, scale: 2, default: 0 })
  declare royalJellyGrams: number;

  /** Where the batch went next — bottling line, processing, storage. */
  @Column({ type: "text", nullable: true })
  declare routedTo: string | null;

  @Column({ type: "uuid", nullable: true })
  declare recordedBy: string | null;

  @Column({ type: "date" })
  declare extractedAt: Date;

  @CreateDateColumn({ type: "timestamptz" })
  declare createdAt: Date;

  @ManyToOne(() => Organization, { onDelete: "CASCADE" })
  @JoinColumn({ name: "organization_id" })
  declare organization: Organization;

  @ManyToOne(() => Apiary, (apiary) => apiary.extractions, { onDelete: "CASCADE" })
  @JoinColumn({ name: "apiary_id" })
  declare apiary: Apiary;

  @ManyToOne(() => Profile, { onDelete: "SET NULL" })
  @JoinColumn({ name: "recorded_by" })
  declare recorder: Profile;
}
