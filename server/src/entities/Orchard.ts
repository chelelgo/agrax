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
import { Farm, Field } from "./Farm.js";
import { OrchardStatus } from "./enums.js";

@Entity("orchard_blocks")
@Index(["organizationId"])
@Index(["farmId"])
@Index(["status"])
export class OrchardBlock {
  @PrimaryGeneratedColumn("uuid")
  declare id: string;

  @Column({ type: "uuid" })
  declare organizationId: string;

  @Column({ type: "uuid" })
  declare farmId: string;

  @Column({ type: "uuid", nullable: true })
  declare fieldId: string | null;

  @Column({ type: "text" })
  declare name: string;

  @Column({ type: "text" })
  declare variety: string;

  @Column({ type: "int", default: 0 })
  declare treeCount: number;

  @Column({ type: "date", nullable: true })
  declare plantedAt: Date | null;

  @Column({ type: "date", nullable: true })
  declare graftedAt: Date | null;

  @Column({ type: "date", nullable: true })
  declare lastPrunedAt: Date | null;

  /** Canopy cover, 0–100. */
  @Column({ type: "decimal", precision: 5, scale: 2, nullable: true })
  declare canopyPercent: number | null;

  @Column({ type: "decimal", precision: 5, scale: 2, nullable: true })
  declare yearsToBearing: number | null;

  @Column({ type: "enum", enum: OrchardStatus, default: OrchardStatus.ESTABLISHING })
  declare status: OrchardStatus;

  @Column({ type: "text", nullable: true })
  declare notes: string | null;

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

  @ManyToOne(() => Field, { onDelete: "SET NULL" })
  @JoinColumn({ name: "field_id" })
  declare field: Field;

  @OneToMany(() => FruitHarvest, (harvest) => harvest.orchardBlock)
  declare harvests: FruitHarvest[];
}

@Entity("nursery_stocks")
@Index(["organizationId"])
@Index(["farmId"])
export class NurseryStock {
  @PrimaryGeneratedColumn("uuid")
  declare id: string;

  @Column({ type: "uuid" })
  declare organizationId: string;

  @Column({ type: "uuid" })
  declare farmId: string;

  @Column({ type: "text" })
  declare species: string;

  @Column({ type: "text", nullable: true })
  declare rootstock: string | null;

  @Column({ type: "date", nullable: true })
  declare purchasedAt: Date | null;

  @Column({ type: "int", default: 0 })
  declare seedsSown: number;

  @Column({ type: "int", default: 0 })
  declare germinated: number;

  @Column({ type: "int", default: 0 })
  declare bagged: number;

  @Column({ type: "int", default: 0 })
  declare soldToDate: number;

  @Column({ type: "decimal", precision: 10, scale: 2, default: 0 })
  declare unitPrice: number;

  @Column({ type: "text", nullable: true })
  declare notes: string | null;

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
}

@Entity("fruit_harvests")
@Index(["organizationId"])
@Index(["orchardBlockId"])
@Index(["pickedAt"])
export class FruitHarvest {
  @PrimaryGeneratedColumn("uuid")
  declare id: string;

  @Column({ type: "uuid" })
  declare organizationId: string;

  @Column({ type: "uuid" })
  declare orchardBlockId: string;

  @Column({ type: "text" })
  declare batchCode: string;

  @Column({ type: "decimal", precision: 12, scale: 2, default: 0 })
  declare exportKg: number;

  @Column({ type: "decimal", precision: 12, scale: 2, default: 0 })
  declare localKg: number;

  @Column({ type: "decimal", precision: 12, scale: 2, default: 0 })
  declare blemishedKg: number;

  @Column({ type: "decimal", precision: 12, scale: 2, default: 0 })
  declare totalKg: number;

  @Column({ type: "uuid", nullable: true })
  declare recordedBy: string | null;

  @Column({ type: "date" })
  declare pickedAt: Date;

  @Column({ type: "text", nullable: true })
  declare notes: string | null;

  @CreateDateColumn({ type: "timestamptz" })
  declare createdAt: Date;

  @ManyToOne(() => Organization, { onDelete: "CASCADE" })
  @JoinColumn({ name: "organization_id" })
  declare organization: Organization;

  @ManyToOne(() => OrchardBlock, (block) => block.harvests, { onDelete: "CASCADE" })
  @JoinColumn({ name: "orchard_block_id" })
  declare orchardBlock: OrchardBlock;

  @ManyToOne(() => Profile, { onDelete: "SET NULL" })
  @JoinColumn({ name: "recorded_by" })
  declare recorder: Profile;
}
