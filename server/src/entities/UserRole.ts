import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, Unique } from "typeorm";
import { AppRole } from "./enums.js";

@Entity("user_roles")
@Unique("uq_user_roles_user_role", ["userId", "role"])
export class UserRole {
  @PrimaryGeneratedColumn("uuid")
  declare id: string;

  @Column({ type: "uuid", name: "user_id" })
  declare userId: string;

  @Column({
    type: "enum",
    enum: AppRole,
    enumName: "app_role",
  })
  declare role: AppRole;

  @CreateDateColumn({ type: "timestamptz", name: "created_at" })
  declare createdAt: Date;
}
