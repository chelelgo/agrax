import { MigrationInterface, QueryRunner } from "typeorm";

export class AddEmailToProfiles1725100000000 implements MigrationInterface {
    name = 'AddEmailToProfiles1725100000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "profiles" ADD "email" text NOT NULL`);
        await queryRunner.query(`ALTER TABLE "profiles" ADD CONSTRAINT "UQ_5b49bd22c967ce2829ca8f17720" UNIQUE ("email")`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "profiles" DROP CONSTRAINT "UQ_5b49bd22c967ce2829ca8f17720"`);
        await queryRunner.query(`ALTER TABLE "profiles" DROP COLUMN "email"`);
    }

}
