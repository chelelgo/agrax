import {
  MigrationInterface,
  QueryRunner,
  Table,
  TableForeignKey,
  TableIndex,
  TableUnique,
} from "typeorm";

export class InitialSchema1724800000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create enums
    await queryRunner.query(`
      CREATE TYPE "public"."app_role" AS ENUM ('admin', 'user');
      CREATE TYPE "public"."org_role" AS ENUM ('owner', 'manager', 'worker', 'accountant', 'vet', 'viewer');
    `);

    // Create organizations table
    await queryRunner.createTable(
      new Table({
        name: "organizations",
        columns: [
          {
            name: "id",
            type: "uuid",
            isPrimary: true,
            generationStrategy: "uuid",
            default: "gen_random_uuid()",
          },
          { name: "name", type: "text", isNullable: false },
          { name: "slug", type: "text", isNullable: false, isUnique: true },
          { name: "country", type: "text", isNullable: true },
          { name: "currency", type: "text", default: "'USD'" },
          { name: "timezone", type: "text", default: "'UTC'" },
          { name: "logo_url", type: "text", isNullable: true },
          { name: "created_by", type: "uuid", isNullable: true },
          { name: "created_at", type: "timestamptz", default: "now()", isNullable: false },
          { name: "updated_at", type: "timestamptz", default: "now()", isNullable: false },
        ],
      }),
      true,
    );

    // Create profiles table
    await queryRunner.createTable(
      new Table({
        name: "profiles",
        columns: [
          { name: "id", type: "uuid", isPrimary: true },
          { name: "full_name", type: "text", isNullable: true },
          { name: "phone", type: "text", isNullable: true },
          { name: "avatar_url", type: "text", isNullable: true },
          { name: "active_organization_id", type: "uuid", isNullable: true },
          { name: "created_at", type: "timestamptz", default: "now()", isNullable: false },
          { name: "updated_at", type: "timestamptz", default: "now()", isNullable: false },
        ],
      }),
      true,
    );

    // Create organization_members table
    await queryRunner.createTable(
      new Table({
        name: "organization_members",
        columns: [
          {
            name: "id",
            type: "uuid",
            isPrimary: true,
            generationStrategy: "uuid",
            default: "gen_random_uuid()",
          },
          { name: "organization_id", type: "uuid", isNullable: false },
          { name: "user_id", type: "uuid", isNullable: false },
          { name: "role", type: "org_role", default: "'worker'", isNullable: false },
          { name: "invited_by", type: "uuid", isNullable: true },
          { name: "created_at", type: "timestamptz", default: "now()", isNullable: false },
        ],
      }),
      true,
    );

    // Create user_roles table
    await queryRunner.createTable(
      new Table({
        name: "user_roles",
        columns: [
          {
            name: "id",
            type: "uuid",
            isPrimary: true,
            generationStrategy: "uuid",
            default: "gen_random_uuid()",
          },
          { name: "user_id", type: "uuid", isNullable: false },
          { name: "role", type: "app_role", isNullable: false },
          { name: "created_at", type: "timestamptz", default: "now()", isNullable: false },
        ],
      }),
      true,
    );

    // Add foreign keys
    await queryRunner.createForeignKey(
      "profiles",
      new TableForeignKey({
        columnNames: ["active_organization_id"],
        referencedColumnNames: ["id"],
        referencedTableName: "organizations",
        onDelete: "SET NULL",
      }),
    );

    await queryRunner.createForeignKey(
      "organization_members",
      new TableForeignKey({
        columnNames: ["organization_id"],
        referencedColumnNames: ["id"],
        referencedTableName: "organizations",
        onDelete: "CASCADE",
      }),
    );

    // Add unique constraints
    await queryRunner.createUniqueConstraint(
      "organization_members",
      new TableUnique({
        name: "uq_org_members_org_user",
        columnNames: ["organization_id", "user_id"],
      }),
    );
    await queryRunner.createUniqueConstraint(
      "user_roles",
      new TableUnique({
        name: "uq_user_roles_user_role",
        columnNames: ["user_id", "role"],
      }),
    );

    // Add indexes
    await queryRunner.createIndex(
      "organization_members",
      new TableIndex({ name: "idx_org_members_user_id", columnNames: ["user_id"] }),
    );

    // Create updated_at trigger function
    await queryRunner.query(`
      CREATE OR REPLACE FUNCTION public.set_updated_at()
      RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public
      AS $$ BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;
    `);

    // Create triggers
    await queryRunner.query(`
      CREATE TRIGGER trg_profiles_updated_at BEFORE UPDATE ON public.profiles
      FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
      CREATE TRIGGER trg_organizations_updated_at BEFORE UPDATE ON public.organizations
      FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP TRIGGER IF EXISTS trg_organizations_updated_at ON public.organizations;`,
    );
    await queryRunner.query(`DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;`);
    await queryRunner.query(`DROP FUNCTION IF EXISTS public.set_updated_at();`);

    await queryRunner.dropTable("user_roles");
    await queryRunner.dropTable("organization_members");
    await queryRunner.dropTable("profiles");
    await queryRunner.dropTable("organizations");

    await queryRunner.query(`
      DROP TYPE IF EXISTS "public"."org_role";
      DROP TYPE IF EXISTS "public"."app_role";
    `);
  }
}
