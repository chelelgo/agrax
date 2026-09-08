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
  Unique,
} from "typeorm";
import { Organization } from "./Organization.js";
import { Profile } from "./Profile.js";
import { LivestockGroup } from "./Livestock.js";

@Entity("farms")
@Index(["organizationId"])
@Index(["ownerId"])
export class Farm {
  @PrimaryGeneratedColumn("uuid")
  declare id: string;

  @Column({ type: "uuid" })
  declare organizationId: string;

  @Column({ type: "text" })
  declare name: string;

  @Column({ type: "text", nullable: true })
  declare description: string | null;

  @Column({ type: "uuid" })
  declare ownerId: string;

  @Column({ type: "text", nullable: true })
  declare address: string | null;

  @Column({ type: "decimal", precision: 10, scale: 6, nullable: true })
  declare latitude: number | null;

  @Column({ type: "decimal", precision: 10, scale: 6, nullable: true })
  declare longitude: number | null;

  @Column({ type: "decimal", precision: 10, scale: 2, default: 0 })
  declare totalAreaHectares: number;

  @Column({ type: "text", nullable: true })
  declare timezone: string | null;

  @CreateDateColumn({ type: "timestamptz" })
  declare createdAt: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  declare updatedAt: Date;

  @ManyToOne(() => Organization, { onDelete: "CASCADE" })
  @JoinColumn({ name: "organization_id" })
  declare organization: Organization;

  @ManyToOne(() => Profile, { onDelete: "SET NULL" })
  @JoinColumn({ name: "owner_id" })
  declare owner: Profile;

  @OneToMany(() => Field, (field) => field.farm)
  declare fields: Field[];

  @OneToMany(() => LivestockGroup, (group) => group.farm)
  declare livestockGroups: LivestockGroup[];
}

@Entity("fields")
@Index(["farmId"])
@Index(["organizationId"])
export class Field {
  @PrimaryGeneratedColumn("uuid")
  declare id: string;

  @Column({ type: "uuid" })
  declare farmId: string;

  @Column({ type: "uuid" })
  declare organizationId: string;

  @Column({ type: "text" })
  declare name: string;

  @Column({ type: "text", nullable: true })
  declare description: string | null;

  @Column({ type: "decimal", precision: 10, scale: 2, default: 0 })
  declare areaHectares: number;

  @Column({ type: "text", nullable: true })
  declare soilType: string | null;

  @Column({ type: "text", nullable: true })
  declare irrigationType: string | null;

  @Column({ type: "decimal", precision: 10, scale: 6, nullable: true })
  declare latitude: number | null;

  @Column({ type: "decimal", precision: 10, scale: 6, nullable: true })
  declare longitude: number | null;

  @Column({ type: "jsonb", nullable: true })
  declare boundaryGeoJson: Record<string, any> | null;

  @Column({ type: "boolean", default: true })
  declare isActive: boolean;

  @CreateDateColumn({ type: "timestamptz" })
  declare createdAt: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  declare updatedAt: Date;

  @ManyToOne(() => Farm, (farm) => farm.fields, { onDelete: "CASCADE" })
  @JoinColumn({ name: "farm_id" })
  declare farm: Farm;

  @ManyToOne(() => Organization, { onDelete: "CASCADE" })
  @JoinColumn({ name: "organization_id" })
  declare organization: Organization;
}