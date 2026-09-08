import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from "typeorm";
import { Organization } from "./Organization.js";
import { Profile } from "./Profile.js";
import { Harvest } from "./Harvest.js";
import { ListingStatus } from "./enums.js";

/**
 * A batch offered to wholesale buyers. Kept separate from `Harvest` so a batch
 * can be listed, withdrawn and relisted without touching the production record.
 */
@Entity("marketplace_listings")
@Index(["organizationId"])
@Index(["harvestId"])
@Index(["status"])
export class MarketplaceListing {
  @PrimaryGeneratedColumn("uuid")
  declare id: string;

  @Column({ type: "uuid" })
  declare organizationId: string;

  @Column({ type: "uuid", nullable: true })
  declare harvestId: string | null;

  @Column({ type: "text" })
  declare title: string;

  @Column({ type: "text", nullable: true })
  declare category: string | null;

  @Column({ type: "text", nullable: true })
  declare description: string | null;

  @Column({ type: "decimal", precision: 12, scale: 2 })
  declare quantity: number;

  @Column({ type: "text", default: "kg" })
  declare unit: string;

  @Column({ type: "decimal", precision: 12, scale: 2 })
  declare askPricePerUnit: number;

  @Column({ type: "text", default: "USD" })
  declare currency: string;

  @Column({ type: "enum", enum: ListingStatus, default: ListingStatus.DRAFT })
  declare status: ListingStatus;

  /** Incremented by the public marketplace when the listing is opened. */
  @Column({ type: "int", default: 0 })
  declare viewCount: number;

  @Column({ type: "text", nullable: true })
  declare location: string | null;

  @Column({ type: "timestamptz", nullable: true })
  declare listedAt: Date | null;

  @Column({ type: "uuid", nullable: true })
  declare createdBy: string | null;

  @CreateDateColumn({ type: "timestamptz" })
  declare createdAt: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  declare updatedAt: Date;

  @ManyToOne(() => Organization, { onDelete: "CASCADE" })
  @JoinColumn({ name: "organization_id" })
  declare organization: Organization;

  @ManyToOne(() => Harvest, { onDelete: "SET NULL" })
  @JoinColumn({ name: "harvest_id" })
  declare harvest: Harvest;

  @ManyToOne(() => Profile, { onDelete: "SET NULL" })
  @JoinColumn({ name: "created_by" })
  declare creator: Profile;
}
