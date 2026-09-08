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
import { CropCycle } from "./Crop.js";
import { Field } from "./Farm.js";

@Entity("harvests")
@Index(["organizationId"])
@Index(["cropCycleId"])
@Index(["fieldId"])
@Index(["harvestedAt"])
export class Harvest {
  @PrimaryGeneratedColumn("uuid")
  declare id: string;

  @Column({ type: "uuid" })
  declare organizationId: string;

  @Column({ type: "uuid" })
  declare cropCycleId: string;

  @Column({ type: "uuid" })
  declare fieldId: string;

  @Column({ type: "uuid" })
  declare recordedBy: string;

  @Column({ type: "decimal", precision: 10, scale: 2 })
  declare quantity: number;

  @Column({ type: "text", default: "kg" })
  declare unit: string;

  @Column({ type: "decimal", precision: 8, scale: 2, nullable: true })
  declare moistureContent: number | null;

  @Column({ type: "decimal", precision: 8, scale: 2, nullable: true })
  declare qualityGrade: number | null;

  @Column({ type: "decimal", precision: 10, scale: 2, nullable: true })
  declare areaHarvestedHectares: number | null;

  @Column({ type: "decimal", precision: 10, scale: 2, default: 0 })
  declare laborHours: number;

  @Column({ type: "decimal", precision: 12, scale: 2, default: 0 })
  declare totalCost: number;

  @Column({ type: "decimal", precision: 12, scale: 2, default: 0 })
  declare revenue: number;

  @Column({ type: "text", nullable: true })
  declare notes: string | null;

  @Column({ type: "timestamptz" })
  declare harvestedAt: Date;

  @CreateDateColumn({ type: "timestamptz" })
  declare createdAt: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  declare updatedAt: Date;

  @ManyToOne(() => Organization, { onDelete: "CASCADE" })
  @JoinColumn({ name: "organization_id" })
  declare organization: Organization;

  @ManyToOne(() => CropCycle, (cycle) => cycle.harvests, { onDelete: "CASCADE" })
  @JoinColumn({ name: "crop_cycle_id" })
  declare cropCycle: CropCycle;

  @ManyToOne(() => Field, { onDelete: "CASCADE" })
  @JoinColumn({ name: "field_id" })
  declare field: Field;

  @ManyToOne(() => Profile, { onDelete: "SET NULL" })
  @JoinColumn({ name: "recorded_by" })
  declare recorder: Profile;

  @OneToMany(() => HarvestSale, (sale) => sale.harvest)
  declare sales: HarvestSale[];
}

@Entity("harvest_sales")
@Index(["organizationId"])
@Index(["harvestId"])
@Index(["soldAt"])
export class HarvestSale {
  @PrimaryGeneratedColumn("uuid")
  declare id: string;

  @Column({ type: "uuid" })
  declare organizationId: string;

  @Column({ type: "uuid", nullable: true })
  declare harvestId: string | null;

  @Column({ type: "text" })
  declare buyer: string;

  @Column({ type: "decimal", precision: 10, scale: 2 })
  declare quantity: number;

  @Column({ type: "text" })
  declare unit: string;

  @Column({ type: "decimal", precision: 10, scale: 2 })
  declare pricePerUnit: number;

  @Column({ type: "decimal", precision: 12, scale: 2 })
  declare totalAmount: number;

  @Column({ type: "text", nullable: true })
  declare paymentTerms: string | null;

  @Column({ type: "text", nullable: true })
  declare contractReference: string | null;

  @Column({ type: "uuid", nullable: true })
  declare recordedBy: string | null;

  @Column({ type: "timestamptz" })
  declare soldAt: Date;

  @CreateDateColumn({ type: "timestamptz" })
  declare createdAt: Date;

  @ManyToOne(() => Organization, { onDelete: "CASCADE" })
  @JoinColumn({ name: "organization_id" })
  declare organization: Organization;

  @ManyToOne(() => Harvest, { onDelete: "SET NULL" })
  @JoinColumn({ name: "harvest_id" })
  declare harvest: Harvest;

  @ManyToOne(() => Profile, { onDelete: "SET NULL" })
  @JoinColumn({ name: "recorded_by" })
  declare recorder: Profile;
}