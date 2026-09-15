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
  Unique,
} from "typeorm";
import { Organization } from "./Organization.js";
import { Profile } from "./Profile.js";
import { Farm } from "./Farm.js";
import { LivestockSpecies, AnimalSex, AnimalStatus } from "./enums.js";

@Entity("animals")
@Unique("uq_animals_org_tag", ["organizationId", "tagNumber"])
@Index(["organizationId"])
@Index(["groupId"])
@Index(["tagNumber"])
@Index(["species"])
@Index(["status"])
export class Animal {
  @PrimaryGeneratedColumn("uuid")
  declare id: string;

  @Column({ type: "uuid" })
  declare organizationId: string;

  @Column({ type: "uuid", nullable: true })
  declare groupId: string | null;

  @Column({ type: "uuid" })
  declare farmId: string;

  // Unique within the organization, not globally: two farms may each run a
  // tag "CW-104".
  @Column({ type: "text" })
  declare tagNumber: string;

  @Column({ type: "text", nullable: true })
  declare rfidTag: string | null;

  @Column({ type: "text" })
  declare name: string;

  @Column({
    type: "enum",
    enum: LivestockSpecies,
  })
  declare species: LivestockSpecies;

  @Column({ type: "uuid", nullable: true })
  declare breedId: string | null;

  @Column({
    type: "enum",
    enum: AnimalSex,
  })
  declare sex: AnimalSex;

  @Column({ type: "date", nullable: true })
  declare dateOfBirth: Date | null;

  @Column({ type: "int", nullable: true })
  declare ageDays: number | null;

  @Column({ type: "decimal", precision: 8, scale: 2, nullable: true })
  declare currentWeightKg: number | null;

  @Column({
    type: "enum",
    enum: AnimalStatus,
    default: AnimalStatus.ACTIVE,
  })
  declare status: AnimalStatus;

  @Column({ type: "uuid", nullable: true })
  declare motherId: string | null;

  @Column({ type: "uuid", nullable: true })
  declare fatherId: string | null;

  @Column({ type: "jsonb", nullable: true })
  declare metadata: Record<string, any> | null;

  @CreateDateColumn({ type: "timestamptz" })
  declare createdAt: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  declare updatedAt: Date;

  @ManyToOne(() => Organization, { onDelete: "CASCADE" })
  @JoinColumn({ name: "organization_id" })
  declare organization: Organization;

  @ManyToOne(() => LivestockGroup, (group) => group.animals, { onDelete: "SET NULL" })
  @JoinColumn({ name: "group_id" })
  declare group: LivestockGroup;

  @ManyToOne(() => Farm, { onDelete: "CASCADE" })
  @JoinColumn({ name: "farm_id" })
  declare farm: Farm;

  @ManyToOne(() => LivestockBreed, { onDelete: "SET NULL" })
  @JoinColumn({ name: "breed_id" })
  declare breed: LivestockBreed;

  @OneToMany(() => AnimalHealthLog, (log) => log.animal)
  declare healthLogs: AnimalHealthLog[];

  @OneToMany(() => AnimalProduction, (production) => production.animal)
  declare productions: AnimalProduction[];

  @OneToOne(() => Animal, (animal) => animal.mother)
  @JoinColumn({ name: "mother_id" })
  declare mother: Animal;

  @OneToOne(() => Animal, (animal) => animal.father)
  @JoinColumn({ name: "father_id" })
  declare father: Animal;
}

@Entity("livestock_groups")
@Index(["organizationId"])
@Index(["farmId"])
@Index(["species"])
export class LivestockGroup {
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

  @Column({
    type: "enum",
    enum: LivestockSpecies,
  })
  declare species: LivestockSpecies;

  @Column({ type: "uuid", nullable: true })
  declare breedId: string | null;

  @Column({ type: "int", default: 0 })
  declare animalCount: number;

  @Column({ type: "decimal", precision: 10, scale: 2, nullable: true })
  declare avgWeightKg: number | null;

  @Column({ type: "boolean", default: true })
  declare isActive: boolean;

  @CreateDateColumn({ type: "timestamptz" })
  declare createdAt: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  declare updatedAt: Date;

  @ManyToOne(() => Organization, { onDelete: "CASCADE" })
  @JoinColumn({ name: "organization_id" })
  declare organization: Organization;

  @ManyToOne(() => Farm, (farm) => farm.livestockGroups, { onDelete: "CASCADE" })
  @JoinColumn({ name: "farm_id" })
  declare farm: Farm;

  @ManyToOne(() => LivestockBreed, { onDelete: "SET NULL" })
  @JoinColumn({ name: "breed_id" })
  declare breed: LivestockBreed;

  @OneToMany(() => Animal, (animal) => animal.group)
  declare animals: Animal[];
}

@Entity("livestock_breeds")
@Index(["organizationId"])
@Index(["species"])
export class LivestockBreed {
  @PrimaryGeneratedColumn("uuid")
  declare id: string;

  @Column({ type: "uuid" })
  declare organizationId: string;

  @Column({ type: "text" })
  declare name: string;

  @Column({
    type: "enum",
    enum: LivestockSpecies,
  })
  declare species: LivestockSpecies;

  @Column({ type: "text", nullable: true })
  declare description: string | null;

  @Column({ type: "decimal", precision: 8, scale: 2, nullable: true })
  declare avgAdultWeightKg: number | null;

  @Column({ type: "int", nullable: true })
  declare avgMilkYieldPerLactationKg: number | null;

  @Column({ type: "int", nullable: true })
  declare avgEggsPerYear: number | null;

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

  @OneToMany(() => LivestockGroup, (group) => group.breed)
  declare groups: LivestockGroup[];

  @OneToMany(() => Animal, (animal) => animal.breed)
  declare animals: Animal[];
}

@Entity("animal_health_logs")
@Index(["animalId"])
@Index(["logType"])
@Index(["loggedAt"])
export class AnimalHealthLog {
  @PrimaryGeneratedColumn("uuid")
  declare id: string;

  @Column({ type: "uuid" })
  declare animalId: string;

  @Column({ type: "uuid" })
  declare organizationId: string;

  @Column({ type: "text" })
  declare logType: string;

  @Column({ type: "text", nullable: true })
  declare diagnosis: string | null;

  @Column({ type: "text", nullable: true })
  declare treatment: string | null;

  @Column({ type: "jsonb", nullable: true })
  declare medications: Array<{
    name: string;
    dosage?: string;
    route?: string;
    frequency?: string;
    durationDays?: number;
  }> | null;

  @Column({ type: "text", nullable: true })
  declare veterinarian: string | null;

  @Column({ type: "decimal", precision: 10, scale: 2, default: 0 })
  declare cost: number;

  @Column({ type: "uuid", nullable: true })
  declare loggedBy: string | null;

  @Column({ type: "timestamptz" })
  declare loggedAt: Date;

  @Column({ type: "timestamptz", nullable: true })
  declare followUpAt: Date | null;

  @Column({ type: "text", nullable: true })
  declare notes: string | null;

  @CreateDateColumn({ type: "timestamptz" })
  declare createdAt: Date;

  @ManyToOne(() => Animal, (animal) => animal.healthLogs, { onDelete: "CASCADE" })
  @JoinColumn({ name: "animal_id" })
  declare animal: Animal;

  @ManyToOne(() => Organization, { onDelete: "CASCADE" })
  @JoinColumn({ name: "organization_id" })
  declare organization: Organization;

  @ManyToOne(() => Profile, { onDelete: "SET NULL" })
  @JoinColumn({ name: "logged_by" })
  declare logger: Profile;
}

@Entity("animal_production")
@Index(["animalId"])
@Index(["productionType"])
@Index(["recordedAt"])
export class AnimalProduction {
  @PrimaryGeneratedColumn("uuid")
  declare id: string;

  @Column({ type: "uuid" })
  declare animalId: string;

  @Column({ type: "uuid" })
  declare organizationId: string;

  @Column({ type: "text" })
  declare productionType: string;

  @Column({ type: "decimal", precision: 10, scale: 2 })
  declare quantity: number;

  @Column({ type: "text", nullable: true })
  declare unit: string | null;

  @Column({ type: "decimal", precision: 8, scale: 2, nullable: true })
  declare qualityScore: number | null;

  @Column({ type: "jsonb", nullable: true })
  declare metadata: Record<string, any> | null;

  @Column({ type: "uuid", nullable: true })
  declare recordedBy: string | null;

  @Column({ type: "timestamptz" })
  declare recordedAt: Date;

  @CreateDateColumn({ type: "timestamptz" })
  declare createdAt: Date;

  @ManyToOne(() => Animal, (animal) => animal.productions, { onDelete: "CASCADE" })
  @JoinColumn({ name: "animal_id" })
  declare animal: Animal;

  @ManyToOne(() => Organization, { onDelete: "CASCADE" })
  @JoinColumn({ name: "organization_id" })
  declare organization: Organization;

  @ManyToOne(() => Profile, { onDelete: "SET NULL" })
  @JoinColumn({ name: "recorded_by" })
  declare recorder: Profile;
}