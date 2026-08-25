import {
  Entity,
  PrimaryColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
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

  @Column({ type: "text", nullable: true, name: "password_hash" })
  declare passwordHash: string | null;

  @Column({ type: "boolean", default: false, name: "email_verified" })
  declare emailVerified: boolean;

  @Column({ type: "text", nullable: true, name: "email_verification_token" })
  declare emailVerificationToken: string | null;

  @Column({ type: "text", nullable: true, name: "password_reset_token" })
  declare passwordResetToken: string | null;

  @Column({ type: "timestamptz", nullable: true, name: "password_reset_expires" })
  declare passwordResetExpires: Date | null;

  @Column({ type: "text", nullable: true, name: "refresh_token" })
  declare refreshToken: string | null;

  @CreateDateColumn({ type: "timestamptz" })
  declare createdAt: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  declare updatedAt: Date;

  @ManyToOne(() => Organization, { nullable: true })
  @JoinColumn({ name: "active_organization_id" })
  declare activeOrganization: Organization | null;
}
