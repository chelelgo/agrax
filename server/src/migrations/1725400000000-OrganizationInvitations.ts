import { MigrationInterface, QueryRunner } from "typeorm";

export class OrganizationInvitations1725400000000 implements MigrationInterface {
    name = 'OrganizationInvitations1725400000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TYPE "public"."organization_invitations_status_enum" AS ENUM('pending', 'accepted', 'revoked', 'expired')`);
        await queryRunner.query(`CREATE TABLE "organization_invitations" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "organization_id" uuid NOT NULL, "email" text NOT NULL, "role" "public"."org_role" NOT NULL DEFAULT 'worker', "token" text NOT NULL, "status" "public"."organization_invitations_status_enum" NOT NULL DEFAULT 'pending', "invited_by" uuid, "expires_at" TIMESTAMP WITH TIME ZONE NOT NULL, "accepted_at" TIMESTAMP WITH TIME ZONE, "accepted_by" uuid, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_f172f12b8a9ee6584b661f57e24" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_eab898ec3be5f2ac29e3e58301" ON "organization_invitations" ("status") `);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_7dfa5b36a9305efc5b7e9f369a" ON "organization_invitations" ("token") `);
        await queryRunner.query(`CREATE INDEX "IDX_c1d63ed5127c053e50abcdbce5" ON "organization_invitations" ("email") `);
        await queryRunner.query(`CREATE INDEX "IDX_7f88954e8d667a76ae3ced6f44" ON "organization_invitations" ("organization_id") `);
        await queryRunner.query(`ALTER TABLE "organization_invitations" ADD CONSTRAINT "FK_7f88954e8d667a76ae3ced6f446" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "organization_invitations" ADD CONSTRAINT "FK_8ab435d962010401bc62c8d9e38" FOREIGN KEY ("invited_by") REFERENCES "profiles"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "organization_invitations" DROP CONSTRAINT "FK_8ab435d962010401bc62c8d9e38"`);
        await queryRunner.query(`ALTER TABLE "organization_invitations" DROP CONSTRAINT "FK_7f88954e8d667a76ae3ced6f446"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_7f88954e8d667a76ae3ced6f44"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_c1d63ed5127c053e50abcdbce5"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_7dfa5b36a9305efc5b7e9f369a"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_eab898ec3be5f2ac29e3e58301"`);
        await queryRunner.query(`DROP TABLE "organization_invitations"`);
        await queryRunner.query(`DROP TYPE "public"."organization_invitations_status_enum"`);
    }

}
