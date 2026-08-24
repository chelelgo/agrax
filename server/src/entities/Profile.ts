import {
  Entity,
  PrimaryColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  OneToOne,
} from "typeorm";
import { Organization } from "./Organization.js";

@Entity("profiles")
export class Profile {
  @PrimaryColumn("uuid")
  declare id: string;

  @Column({ type: "text", nullable: true })
  declare fullName: string | null;

  @Column({ type: "text", nullable: true })
  declare phone: string | null;

  @Column({ type: "text", nullable: true })
  declare avatarUrl: string | null;

  @Column({ type: "uuid", nullable: true })
  declare activeOrganizationId: string | null;

  @CreateDateColumn({ type: "timestamptz" })
  declare createdAt: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  declare updatedAt: Date;

  @ManyToOne(() => Organization, { nullable: true })
  @JoinColumn({ name: "active_organization_id" })
  declare activeOrganization: Organization | null;
}