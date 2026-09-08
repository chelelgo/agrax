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
import { FlockType, FlockStage } from "./enums.js";

@Entity("flocks")
@Index(["organizationId"])
@Index(["farmId"])
@Index(["flockType"])
@Index(["stage"])
export class Flock {
  @PrimaryGeneratedColumn("uuid")
  declare id: string;

  @Column({ type: "uuid" })
  declare organizationId: string;

  @Column({ type: "uuid" })
  declare farmId: string;

  @Column({ type: "text" })
  declare code: string;

  @Column({ type: "enum", enum: FlockType, default: FlockType.BROILER })
  declare flockType: FlockType;

  @Column({ type: "enum", enum: FlockStage, default: FlockStage.BROODING })
  declare stage: FlockStage;

  @Column({ type: "text", nullable: true })
  declare breed: string | null;

  /** Birds placed at the start of the batch. */
  @Column({ type: "int", default: 0 })
  declare initialCount: number;

  /** Birds alive now; mortality is `initialCount - currentCount`. */
  @Column({ type: "int", default: 0 })
  declare currentCount: number;

  @Column({ type: "date", nullable: true })
  declare arrivedAt: Date | null;

  @Column({ type: "decimal", precision: 10, scale: 2, default: 0 })
  declare feedKgPerDay: number;

  @Column({ type: "text", nullable: true })
  declare notes: string | null;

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

  @OneToMany(() => EggCollection, (collection) => collection.flock)
  declare eggCollections: EggCollection[];
}

@Entity("egg_collections")
@Index(["organizationId"])
@Index(["flockId"])
@Index(["collectedAt"])
export class EggCollection {
  @PrimaryGeneratedColumn("uuid")
  declare id: string;

  @Column({ type: "uuid" })
  declare organizationId: string;

  @Column({ type: "uuid" })
  declare flockId: string;

  @Column({ type: "int", default: 0 })
  declare large: number;

  @Column({ type: "int", default: 0 })
  declare medium: number;

  @Column({ type: "int", default: 0 })
  declare small: number;

  @Column({ type: "int", default: 0 })
  declare broken: number;

  /** Saleable eggs: large + medium + small, excluding breakages. */
  @Column({ type: "int", default: 0 })
  declare totalEggs: number;

  @Column({ type: "decimal", precision: 10, scale: 2, default: 0 })
  declare feedKg: number;

  @Column({ type: "uuid", nullable: true })
  declare recordedBy: string | null;

  @Column({ type: "date" })
  declare collectedAt: Date;

  @CreateDateColumn({ type: "timestamptz" })
  declare createdAt: Date;

  @ManyToOne(() => Organization, { onDelete: "CASCADE" })
  @JoinColumn({ name: "organization_id" })
  declare organization: Organization;

  @ManyToOne(() => Flock, (flock) => flock.eggCollections, { onDelete: "CASCADE" })
  @JoinColumn({ name: "flock_id" })
  declare flock: Flock;

  @ManyToOne(() => Profile, { onDelete: "SET NULL" })
  @JoinColumn({ name: "recorded_by" })
  declare recorder: Profile;
}
