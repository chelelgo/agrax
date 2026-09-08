import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Unique,
  Index,
} from "typeorm";
import { Organization } from "./Organization.js";
import { OrgRole } from "./enums.js";

@Entity("organization_members")
@Unique("uq_org_members_org_user", ["organizationId", "userId"])
@Index(["userId"])
export class OrganizationMember {
  @PrimaryGeneratedColumn("uuid")
  declare id: string;

  @Column({ type: "uuid", name: "organization_id" })
  declare organizationId: string;

  @Column({ type: "uuid", name: "user_id" })
  declare userId: string;

  @Column({
    type: "enum",
    enum: OrgRole,
    enumName: "org_role",
    default: OrgRole.WORKER,
  })
  declare role: OrgRole;

  @Column({ type: "uuid", nullable: true, name: "invited_by" })
  declare invitedBy: string | null;

  @CreateDateColumn({ type: "timestamptz", name: "created_at" })
  declare createdAt: Date;

  @ManyToOne(() => Organization, (org) => org.members, { onDelete: "CASCADE" })
  @JoinColumn({ name: "organization_id" })
  declare organization: Organization;
}
