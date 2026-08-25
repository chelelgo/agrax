import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
  JoinColumn,
  Unique,
  Index,
} from "typeorm";
import { OrganizationMember } from "./OrganizationMember.js";
import { OrgRole } from "./enums.js";

@Entity("organizations")
@Index(["slug"], { unique: true })
export class Organization {
  @PrimaryGeneratedColumn("uuid")
  declare id: string;

  @Column({ type: "text" })
  declare name: string;

  @Column({ type: "text", unique: true })
  declare slug: string;

  @Column({ type: "text", nullable: true })
  declare country: string | null;

  @Column({ type: "text", default: "USD" })
  declare currency: string;

  @Column({ type: "text", default: "UTC" })
  declare timezone: string;

  @Column({ type: "text", nullable: true })
  declare logoUrl: string | null;

  @Column({ type: "uuid", nullable: true })
  declare createdBy: string | null;

  @CreateDateColumn({ type: "timestamptz" })
  declare createdAt: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  declare updatedAt: Date;

  @OneToMany(() => OrganizationMember, (member) => member.organization)
  declare members: OrganizationMember[];
}
