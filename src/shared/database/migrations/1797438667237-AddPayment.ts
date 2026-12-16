import { MigrationInterface, QueryRunner } from "typeorm";

export class AddPayment1797438667237 implements MigrationInterface {
    name = 'AddPayment1797438667237'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE "payments" (
                "id" varchar PRIMARY KEY NOT NULL,
                "createdAt" datetime NOT NULL DEFAULT (datetime('now')),
                "updatedAt" datetime NOT NULL DEFAULT (datetime('now')),
                "deletedAt" datetime,
                "tenantId" varchar(36) NOT NULL,
                "appointmentId" varchar(36) NOT NULL,
                "status" varchar(20) NOT NULL DEFAULT ('pending'),
                "requestTime" integer NOT NULL DEFAULT (1)
            )
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_98a04cdcbac4f6a2c55c7d1935" ON "payments" ("tenantId")
        `);
        await queryRunner.query(`
            CREATE UNIQUE INDEX "IDX_55b59b27e0ce8d8cbf0f624f31" ON "payments" ("tenantId", "appointmentId")
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            DROP INDEX "IDX_55b59b27e0ce8d8cbf0f624f31"
        `);
        await queryRunner.query(`
            DROP INDEX "IDX_98a04cdcbac4f6a2c55c7d1935"
        `);
        await queryRunner.query(`
            DROP TABLE "payments"
        `);
    }

}
