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
import { OrgRole } from "./enums.js";

export enum InvitationStatus {
  PENDING = "pending",
  ACCEPTED = "accepted",
  REVOKED = "revoked",
  EXPIRED = "expired",
}

/**
 * An invitation to join an organization.
 *
 * Keyed by email rather than user id so someone without an Agrax account can be
 * invited: they register from the emailed link and the invitation is redeemed
 * on the way in.
 */
@Entity("organization_invitations")
@Index(["organizationId"])
@Index(["email"])
@Index(["token"], { unique: true })
@Index(["status"])
export class Invitation {
  @PrimaryGeneratedColumn("uuid")
  declare id: string;

  @Column({ type: "uuid" })
  declare organizationId: string;

  /** Stored lower-cased; addresses are matched case-insensitively. */
  @Column({ type: "text" })
  declare email: string;

  @Column({ type: "enum", enum: OrgRole, enumName: "org_role", default: OrgRole.WORKER })
  declare role: OrgRole;

  @Column({ type: "text" })
  declare token: string;

  @Column({ type: "enum", enum: InvitationStatus, default: InvitationStatus.PENDING })
  declare status: InvitationStatus;

  @Column({ type: "uuid", nullable: true })
  declare invitedBy: string | null;

  @Column({ type: "timestamptz" })
  declare expiresAt: Date;

  @Column({ type: "timestamptz", nullable: true })
  declare acceptedAt: Date | null;

  /** The profile that redeemed the invitation, once accepted. */
  @Column({ type: "uuid", nullable: true })
  declare acceptedBy: string | null;

  @CreateDateColumn({ type: "timestamptz" })
  declare createdAt: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  declare updatedAt: Date;

  @ManyToOne(() => Organization, { onDelete: "CASCADE" })
  @JoinColumn({ name: "organization_id" })
  declare organization: Organization;

  @ManyToOne(() => Profile, { onDelete: "SET NULL" })
  @JoinColumn({ name: "invited_by" })
  declare inviter: Profile;
}
