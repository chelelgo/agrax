import { MigrationInterface, QueryRunner } from "typeorm";

export class ScopeUniqueKeysToOrganization1725300000000 implements MigrationInterface {
    name = 'ScopeUniqueKeysToOrganization1725300000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "animals" DROP CONSTRAINT "UQ_5c30e68996dae48565b89a54327"`);
        await queryRunner.query(`ALTER TABLE "inventory_items" DROP CONSTRAINT "UQ_395ec8d9e0cad6e3890b989fc1c"`);
        await queryRunner.query(`ALTER TABLE "animals" ADD CONSTRAINT "uq_animals_org_tag" UNIQUE ("organization_id", "tag_number")`);
        await queryRunner.query(`ALTER TABLE "inventory_items" ADD CONSTRAINT "uq_inventory_items_org_sku" UNIQUE ("organization_id", "sku")`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "inventory_items" DROP CONSTRAINT "uq_inventory_items_org_sku"`);
        await queryRunner.query(`ALTER TABLE "animals" DROP CONSTRAINT "uq_animals_org_tag"`);
        await queryRunner.query(`ALTER TABLE "inventory_items" ADD CONSTRAINT "UQ_395ec8d9e0cad6e3890b989fc1c" UNIQUE ("sku")`);
        await queryRunner.query(`ALTER TABLE "animals" ADD CONSTRAINT "UQ_5c30e68996dae48565b89a54327" UNIQUE ("tag_number")`);
    }

}
