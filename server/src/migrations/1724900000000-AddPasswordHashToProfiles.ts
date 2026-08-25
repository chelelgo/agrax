import { MigrationInterface, QueryRunner, TableColumn } from "typeorm";

export class AddPasswordHashToProfiles1724900000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.addColumn(
      "profiles",
      new TableColumn({
        name: "password_hash",
        type: "text",
        isNullable: true,
      }),
    );

    await queryRunner.addColumn(
      "profiles",
      new TableColumn({
        name: "email_verified",
        type: "boolean",
        default: false,
        isNullable: false,
      }),
    );

    await queryRunner.addColumn(
      "profiles",
      new TableColumn({
        name: "email_verification_token",
        type: "text",
        isNullable: true,
      }),
    );

    await queryRunner.addColumn(
      "profiles",
      new TableColumn({
        name: "password_reset_token",
        type: "text",
        isNullable: true,
      }),
    );

    await queryRunner.addColumn(
      "profiles",
      new TableColumn({
        name: "password_reset_expires",
        type: "timestamptz",
        isNullable: true,
      }),
    );

    await queryRunner.addColumn(
      "profiles",
      new TableColumn({
        name: "refresh_token",
        type: "text",
        isNullable: true,
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropColumn("profiles", "password_hash");
    await queryRunner.dropColumn("profiles", "email_verified");
    await queryRunner.dropColumn("profiles", "email_verification_token");
    await queryRunner.dropColumn("profiles", "password_reset_token");
    await queryRunner.dropColumn("profiles", "password_reset_expires");
    await queryRunner.dropColumn("profiles", "refresh_token");
  }
}
