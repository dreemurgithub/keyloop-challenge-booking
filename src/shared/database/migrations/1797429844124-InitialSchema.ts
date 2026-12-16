import { MigrationInterface, QueryRunner } from "typeorm";

export class InitialSchema1797429844124 implements MigrationInterface {
    name = 'InitialSchema1797429844124'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE "customers" (
                "id" varchar PRIMARY KEY NOT NULL,
                "createdAt" datetime NOT NULL DEFAULT (datetime('now')),
                "updatedAt" datetime NOT NULL DEFAULT (datetime('now')),
                "deletedAt" datetime,
                "tenantId" varchar(36) NOT NULL,
                "fullName" varchar(200) NOT NULL,
                "email" varchar(320) NOT NULL,
                "phone" varchar(50)
            )
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_37c1a605468d156e6a8f78f1dc" ON "customers" ("tenantId")
        `);
        await queryRunner.query(`
            CREATE TABLE "dealerships" (
                "id" varchar PRIMARY KEY NOT NULL,
                "createdAt" datetime NOT NULL DEFAULT (datetime('now')),
                "updatedAt" datetime NOT NULL DEFAULT (datetime('now')),
                "deletedAt" datetime,
                "tenantId" varchar(36) NOT NULL,
                "name" varchar(200) NOT NULL,
                "address" varchar(500)
            )
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_330a30cec32a4ac2784c422e56" ON "dealerships" ("tenantId")
        `);
        await queryRunner.query(`
            CREATE TABLE "service_bays" (
                "id" varchar PRIMARY KEY NOT NULL,
                "createdAt" datetime NOT NULL DEFAULT (datetime('now')),
                "updatedAt" datetime NOT NULL DEFAULT (datetime('now')),
                "deletedAt" datetime,
                "tenantId" varchar(36) NOT NULL,
                "dealershipId" varchar(36) NOT NULL,
                "name" varchar(100) NOT NULL
            )
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_2feae1e3ca552b805515002839" ON "service_bays" ("tenantId")
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_ce5b5610cf5001537e007c3550" ON "service_bays" ("tenantId", "dealershipId")
        `);
        await queryRunner.query(`
            CREATE TABLE "service_types" (
                "id" varchar PRIMARY KEY NOT NULL,
                "createdAt" datetime NOT NULL DEFAULT (datetime('now')),
                "updatedAt" datetime NOT NULL DEFAULT (datetime('now')),
                "deletedAt" datetime,
                "tenantId" varchar(36) NOT NULL,
                "name" varchar(200) NOT NULL,
                "durationMinutes" integer NOT NULL
            )
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_0ff1e0fcb8a4fff3e2c7690261" ON "service_types" ("tenantId")
        `);
        await queryRunner.query(`
            CREATE TABLE "technician_qualifications" (
                "id" varchar PRIMARY KEY NOT NULL,
                "createdAt" datetime NOT NULL DEFAULT (datetime('now')),
                "updatedAt" datetime NOT NULL DEFAULT (datetime('now')),
                "deletedAt" datetime,
                "tenantId" varchar(36) NOT NULL,
                "technicianId" varchar(36) NOT NULL,
                "serviceTypeId" varchar(36) NOT NULL
            )
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_95c2d76663669dda82c9b9c8cc" ON "technician_qualifications" ("tenantId")
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_86ff34cc51a7d58d8ab16c2e1a" ON "technician_qualifications" ("tenantId", "serviceTypeId", "technicianId")
        `);
        await queryRunner.query(`
            CREATE TABLE "technicians" (
                "id" varchar PRIMARY KEY NOT NULL,
                "createdAt" datetime NOT NULL DEFAULT (datetime('now')),
                "updatedAt" datetime NOT NULL DEFAULT (datetime('now')),
                "deletedAt" datetime,
                "tenantId" varchar(36) NOT NULL,
                "dealershipId" varchar(36) NOT NULL,
                "name" varchar(200) NOT NULL
            )
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_466662ff5af63c27a2a5584551" ON "technicians" ("tenantId")
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_15fad751892cd3e24e9a298a16" ON "technicians" ("tenantId", "dealershipId")
        `);
        await queryRunner.query(`
            CREATE TABLE "vehicles" (
                "id" varchar PRIMARY KEY NOT NULL,
                "createdAt" datetime NOT NULL DEFAULT (datetime('now')),
                "updatedAt" datetime NOT NULL DEFAULT (datetime('now')),
                "deletedAt" datetime,
                "tenantId" varchar(36) NOT NULL,
                "customerId" varchar(36) NOT NULL,
                "vin" varchar(17) NOT NULL,
                "make" varchar(100) NOT NULL,
                "model" varchar(100) NOT NULL,
                "year" integer NOT NULL
            )
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_8ab940b0a05aed6c3d19d15ecb" ON "vehicles" ("tenantId")
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_853f8e914b2cb2c31319ff19c2" ON "vehicles" ("tenantId", "customerId")
        `);
        await queryRunner.query(`
            CREATE TABLE "appointments" (
                "id" varchar PRIMARY KEY NOT NULL,
                "createdAt" datetime NOT NULL DEFAULT (datetime('now')),
                "updatedAt" datetime NOT NULL DEFAULT (datetime('now')),
                "deletedAt" datetime,
                "tenantId" varchar(36) NOT NULL,
                "dealershipId" varchar(36) NOT NULL,
                "customerId" varchar(36) NOT NULL,
                "vehicleId" varchar(36) NOT NULL,
                "serviceTypeId" varchar(36) NOT NULL,
                "technicianId" varchar(36) NOT NULL,
                "serviceBayId" varchar(36) NOT NULL,
                "startTime" datetime NOT NULL,
                "endTime" datetime NOT NULL,
                "status" varchar(20) NOT NULL DEFAULT ('CONFIRMED'),
                "notes" varchar(1000)
            )
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_46e6a4182e96de9d4c1bba5060" ON "appointments" ("tenantId")
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_68d77c1aaa95cd7e123ea1a45d" ON "appointments" ("tenantId", "dealershipId", "startTime")
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_c23b011fe4684bb1d4b58724b9" ON "appointments" ("tenantId", "technicianId", "startTime")
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_22a4275096eeee676b28ee3cff" ON "appointments" ("tenantId", "serviceBayId", "startTime")
        `);
        await queryRunner.query(`
            CREATE TABLE "tenants" (
                "id" varchar PRIMARY KEY NOT NULL,
                "createdAt" datetime NOT NULL DEFAULT (datetime('now')),
                "updatedAt" datetime NOT NULL DEFAULT (datetime('now')),
                "deletedAt" datetime,
                "companyName" varchar(200) NOT NULL,
                "timezone" varchar(64) NOT NULL
            )
        `);
        await queryRunner.query(`
            DROP INDEX "IDX_2feae1e3ca552b805515002839"
        `);
        await queryRunner.query(`
            DROP INDEX "IDX_ce5b5610cf5001537e007c3550"
        `);
        await queryRunner.query(`
            CREATE TABLE "temporary_service_bays" (
                "id" varchar PRIMARY KEY NOT NULL,
                "createdAt" datetime NOT NULL DEFAULT (datetime('now')),
                "updatedAt" datetime NOT NULL DEFAULT (datetime('now')),
                "deletedAt" datetime,
                "tenantId" varchar(36) NOT NULL,
                "dealershipId" varchar(36) NOT NULL,
                "name" varchar(100) NOT NULL,
                CONSTRAINT "FK_7f5d667545624623912dbd8470a" FOREIGN KEY ("dealershipId") REFERENCES "dealerships" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION
            )
        `);
        await queryRunner.query(`
            INSERT INTO "temporary_service_bays"(
                    "id",
                    "createdAt",
                    "updatedAt",
                    "deletedAt",
                    "tenantId",
                    "dealershipId",
                    "name"
                )
            SELECT "id",
                "createdAt",
                "updatedAt",
                "deletedAt",
                "tenantId",
                "dealershipId",
                "name"
            FROM "service_bays"
        `);
        await queryRunner.query(`
            DROP TABLE "service_bays"
        `);
        await queryRunner.query(`
            ALTER TABLE "temporary_service_bays"
                RENAME TO "service_bays"
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_2feae1e3ca552b805515002839" ON "service_bays" ("tenantId")
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_ce5b5610cf5001537e007c3550" ON "service_bays" ("tenantId", "dealershipId")
        `);
        await queryRunner.query(`
            DROP INDEX "IDX_95c2d76663669dda82c9b9c8cc"
        `);
        await queryRunner.query(`
            DROP INDEX "IDX_86ff34cc51a7d58d8ab16c2e1a"
        `);
        await queryRunner.query(`
            CREATE TABLE "temporary_technician_qualifications" (
                "id" varchar PRIMARY KEY NOT NULL,
                "createdAt" datetime NOT NULL DEFAULT (datetime('now')),
                "updatedAt" datetime NOT NULL DEFAULT (datetime('now')),
                "deletedAt" datetime,
                "tenantId" varchar(36) NOT NULL,
                "technicianId" varchar(36) NOT NULL,
                "serviceTypeId" varchar(36) NOT NULL,
                CONSTRAINT "FK_8e583097466294d13bfe059c674" FOREIGN KEY ("technicianId") REFERENCES "technicians" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION,
                CONSTRAINT "FK_7b322646748f1c50cbbdb2ec058" FOREIGN KEY ("serviceTypeId") REFERENCES "service_types" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION
            )
        `);
        await queryRunner.query(`
            INSERT INTO "temporary_technician_qualifications"(
                    "id",
                    "createdAt",
                    "updatedAt",
                    "deletedAt",
                    "tenantId",
                    "technicianId",
                    "serviceTypeId"
                )
            SELECT "id",
                "createdAt",
                "updatedAt",
                "deletedAt",
                "tenantId",
                "technicianId",
                "serviceTypeId"
            FROM "technician_qualifications"
        `);
        await queryRunner.query(`
            DROP TABLE "technician_qualifications"
        `);
        await queryRunner.query(`
            ALTER TABLE "temporary_technician_qualifications"
                RENAME TO "technician_qualifications"
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_95c2d76663669dda82c9b9c8cc" ON "technician_qualifications" ("tenantId")
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_86ff34cc51a7d58d8ab16c2e1a" ON "technician_qualifications" ("tenantId", "serviceTypeId", "technicianId")
        `);
        await queryRunner.query(`
            DROP INDEX "IDX_466662ff5af63c27a2a5584551"
        `);
        await queryRunner.query(`
            DROP INDEX "IDX_15fad751892cd3e24e9a298a16"
        `);
        await queryRunner.query(`
            CREATE TABLE "temporary_technicians" (
                "id" varchar PRIMARY KEY NOT NULL,
                "createdAt" datetime NOT NULL DEFAULT (datetime('now')),
                "updatedAt" datetime NOT NULL DEFAULT (datetime('now')),
                "deletedAt" datetime,
                "tenantId" varchar(36) NOT NULL,
                "dealershipId" varchar(36) NOT NULL,
                "name" varchar(200) NOT NULL,
                CONSTRAINT "FK_abb9eb4f2cd7a2ab834fd16685e" FOREIGN KEY ("dealershipId") REFERENCES "dealerships" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION
            )
        `);
        await queryRunner.query(`
            INSERT INTO "temporary_technicians"(
                    "id",
                    "createdAt",
                    "updatedAt",
                    "deletedAt",
                    "tenantId",
                    "dealershipId",
                    "name"
                )
            SELECT "id",
                "createdAt",
                "updatedAt",
                "deletedAt",
                "tenantId",
                "dealershipId",
                "name"
            FROM "technicians"
        `);
        await queryRunner.query(`
            DROP TABLE "technicians"
        `);
        await queryRunner.query(`
            ALTER TABLE "temporary_technicians"
                RENAME TO "technicians"
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_466662ff5af63c27a2a5584551" ON "technicians" ("tenantId")
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_15fad751892cd3e24e9a298a16" ON "technicians" ("tenantId", "dealershipId")
        `);
        await queryRunner.query(`
            DROP INDEX "IDX_8ab940b0a05aed6c3d19d15ecb"
        `);
        await queryRunner.query(`
            DROP INDEX "IDX_853f8e914b2cb2c31319ff19c2"
        `);
        await queryRunner.query(`
            CREATE TABLE "temporary_vehicles" (
                "id" varchar PRIMARY KEY NOT NULL,
                "createdAt" datetime NOT NULL DEFAULT (datetime('now')),
                "updatedAt" datetime NOT NULL DEFAULT (datetime('now')),
                "deletedAt" datetime,
                "tenantId" varchar(36) NOT NULL,
                "customerId" varchar(36) NOT NULL,
                "vin" varchar(17) NOT NULL,
                "make" varchar(100) NOT NULL,
                "model" varchar(100) NOT NULL,
                "year" integer NOT NULL,
                CONSTRAINT "FK_ddb00709ac9788b3ded9296f2a8" FOREIGN KEY ("customerId") REFERENCES "customers" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION
            )
        `);
        await queryRunner.query(`
            INSERT INTO "temporary_vehicles"(
                    "id",
                    "createdAt",
                    "updatedAt",
                    "deletedAt",
                    "tenantId",
                    "customerId",
                    "vin",
                    "make",
                    "model",
                    "year"
                )
            SELECT "id",
                "createdAt",
                "updatedAt",
                "deletedAt",
                "tenantId",
                "customerId",
                "vin",
                "make",
                "model",
                "year"
            FROM "vehicles"
        `);
        await queryRunner.query(`
            DROP TABLE "vehicles"
        `);
        await queryRunner.query(`
            ALTER TABLE "temporary_vehicles"
                RENAME TO "vehicles"
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_8ab940b0a05aed6c3d19d15ecb" ON "vehicles" ("tenantId")
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_853f8e914b2cb2c31319ff19c2" ON "vehicles" ("tenantId", "customerId")
        `);
        await queryRunner.query(`
            DROP INDEX "IDX_46e6a4182e96de9d4c1bba5060"
        `);
        await queryRunner.query(`
            DROP INDEX "IDX_68d77c1aaa95cd7e123ea1a45d"
        `);
        await queryRunner.query(`
            DROP INDEX "IDX_c23b011fe4684bb1d4b58724b9"
        `);
        await queryRunner.query(`
            DROP INDEX "IDX_22a4275096eeee676b28ee3cff"
        `);
        await queryRunner.query(`
            CREATE TABLE "temporary_appointments" (
                "id" varchar PRIMARY KEY NOT NULL,
                "createdAt" datetime NOT NULL DEFAULT (datetime('now')),
                "updatedAt" datetime NOT NULL DEFAULT (datetime('now')),
                "deletedAt" datetime,
                "tenantId" varchar(36) NOT NULL,
                "dealershipId" varchar(36) NOT NULL,
                "customerId" varchar(36) NOT NULL,
                "vehicleId" varchar(36) NOT NULL,
                "serviceTypeId" varchar(36) NOT NULL,
                "technicianId" varchar(36) NOT NULL,
                "serviceBayId" varchar(36) NOT NULL,
                "startTime" datetime NOT NULL,
                "endTime" datetime NOT NULL,
                "status" varchar(20) NOT NULL DEFAULT ('CONFIRMED'),
                "notes" varchar(1000),
                CONSTRAINT "FK_850265c9f4e75b09c401b25e626" FOREIGN KEY ("dealershipId") REFERENCES "dealerships" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION,
                CONSTRAINT "FK_60dbcf20669c096d319e20fca8a" FOREIGN KEY ("customerId") REFERENCES "customers" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION,
                CONSTRAINT "FK_550d0e0c440b5a8a1701aa8efe7" FOREIGN KEY ("vehicleId") REFERENCES "vehicles" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION,
                CONSTRAINT "FK_746f877b36f6d4ffeba23d5e599" FOREIGN KEY ("serviceTypeId") REFERENCES "service_types" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION,
                CONSTRAINT "FK_53053b49389dd5925e06570c853" FOREIGN KEY ("technicianId") REFERENCES "technicians" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION,
                CONSTRAINT "FK_cfa50c98f91cd1432bcabfa1e7f" FOREIGN KEY ("serviceBayId") REFERENCES "service_bays" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION
            )
        `);
        await queryRunner.query(`
            INSERT INTO "temporary_appointments"(
                    "id",
                    "createdAt",
                    "updatedAt",
                    "deletedAt",
                    "tenantId",
                    "dealershipId",
                    "customerId",
                    "vehicleId",
                    "serviceTypeId",
                    "technicianId",
                    "serviceBayId",
                    "startTime",
                    "endTime",
                    "status",
                    "notes"
                )
            SELECT "id",
                "createdAt",
                "updatedAt",
                "deletedAt",
                "tenantId",
                "dealershipId",
                "customerId",
                "vehicleId",
                "serviceTypeId",
                "technicianId",
                "serviceBayId",
                "startTime",
                "endTime",
                "status",
                "notes"
            FROM "appointments"
        `);
        await queryRunner.query(`
            DROP TABLE "appointments"
        `);
        await queryRunner.query(`
            ALTER TABLE "temporary_appointments"
                RENAME TO "appointments"
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_46e6a4182e96de9d4c1bba5060" ON "appointments" ("tenantId")
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_68d77c1aaa95cd7e123ea1a45d" ON "appointments" ("tenantId", "dealershipId", "startTime")
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_c23b011fe4684bb1d4b58724b9" ON "appointments" ("tenantId", "technicianId", "startTime")
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_22a4275096eeee676b28ee3cff" ON "appointments" ("tenantId", "serviceBayId", "startTime")
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            DROP INDEX "IDX_22a4275096eeee676b28ee3cff"
        `);
        await queryRunner.query(`
            DROP INDEX "IDX_c23b011fe4684bb1d4b58724b9"
        `);
        await queryRunner.query(`
            DROP INDEX "IDX_68d77c1aaa95cd7e123ea1a45d"
        `);
        await queryRunner.query(`
            DROP INDEX "IDX_46e6a4182e96de9d4c1bba5060"
        `);
        await queryRunner.query(`
            ALTER TABLE "appointments"
                RENAME TO "temporary_appointments"
        `);
        await queryRunner.query(`
            CREATE TABLE "appointments" (
                "id" varchar PRIMARY KEY NOT NULL,
                "createdAt" datetime NOT NULL DEFAULT (datetime('now')),
                "updatedAt" datetime NOT NULL DEFAULT (datetime('now')),
                "deletedAt" datetime,
                "tenantId" varchar(36) NOT NULL,
                "dealershipId" varchar(36) NOT NULL,
                "customerId" varchar(36) NOT NULL,
                "vehicleId" varchar(36) NOT NULL,
                "serviceTypeId" varchar(36) NOT NULL,
                "technicianId" varchar(36) NOT NULL,
                "serviceBayId" varchar(36) NOT NULL,
                "startTime" datetime NOT NULL,
                "endTime" datetime NOT NULL,
                "status" varchar(20) NOT NULL DEFAULT ('CONFIRMED'),
                "notes" varchar(1000)
            )
        `);
        await queryRunner.query(`
            INSERT INTO "appointments"(
                    "id",
                    "createdAt",
                    "updatedAt",
                    "deletedAt",
                    "tenantId",
                    "dealershipId",
                    "customerId",
                    "vehicleId",
                    "serviceTypeId",
                    "technicianId",
                    "serviceBayId",
                    "startTime",
                    "endTime",
                    "status",
                    "notes"
                )
            SELECT "id",
                "createdAt",
                "updatedAt",
                "deletedAt",
                "tenantId",
                "dealershipId",
                "customerId",
                "vehicleId",
                "serviceTypeId",
                "technicianId",
                "serviceBayId",
                "startTime",
                "endTime",
                "status",
                "notes"
            FROM "temporary_appointments"
        `);
        await queryRunner.query(`
            DROP TABLE "temporary_appointments"
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_22a4275096eeee676b28ee3cff" ON "appointments" ("tenantId", "serviceBayId", "startTime")
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_c23b011fe4684bb1d4b58724b9" ON "appointments" ("tenantId", "technicianId", "startTime")
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_68d77c1aaa95cd7e123ea1a45d" ON "appointments" ("tenantId", "dealershipId", "startTime")
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_46e6a4182e96de9d4c1bba5060" ON "appointments" ("tenantId")
        `);
        await queryRunner.query(`
            DROP INDEX "IDX_853f8e914b2cb2c31319ff19c2"
        `);
        await queryRunner.query(`
            DROP INDEX "IDX_8ab940b0a05aed6c3d19d15ecb"
        `);
        await queryRunner.query(`
            ALTER TABLE "vehicles"
                RENAME TO "temporary_vehicles"
        `);
        await queryRunner.query(`
            CREATE TABLE "vehicles" (
                "id" varchar PRIMARY KEY NOT NULL,
                "createdAt" datetime NOT NULL DEFAULT (datetime('now')),
                "updatedAt" datetime NOT NULL DEFAULT (datetime('now')),
                "deletedAt" datetime,
                "tenantId" varchar(36) NOT NULL,
                "customerId" varchar(36) NOT NULL,
                "vin" varchar(17) NOT NULL,
                "make" varchar(100) NOT NULL,
                "model" varchar(100) NOT NULL,
                "year" integer NOT NULL
            )
        `);
        await queryRunner.query(`
            INSERT INTO "vehicles"(
                    "id",
                    "createdAt",
                    "updatedAt",
                    "deletedAt",
                    "tenantId",
                    "customerId",
                    "vin",
                    "make",
                    "model",
                    "year"
                )
            SELECT "id",
                "createdAt",
                "updatedAt",
                "deletedAt",
                "tenantId",
                "customerId",
                "vin",
                "make",
                "model",
                "year"
            FROM "temporary_vehicles"
        `);
        await queryRunner.query(`
            DROP TABLE "temporary_vehicles"
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_853f8e914b2cb2c31319ff19c2" ON "vehicles" ("tenantId", "customerId")
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_8ab940b0a05aed6c3d19d15ecb" ON "vehicles" ("tenantId")
        `);
        await queryRunner.query(`
            DROP INDEX "IDX_15fad751892cd3e24e9a298a16"
        `);
        await queryRunner.query(`
            DROP INDEX "IDX_466662ff5af63c27a2a5584551"
        `);
        await queryRunner.query(`
            ALTER TABLE "technicians"
                RENAME TO "temporary_technicians"
        `);
        await queryRunner.query(`
            CREATE TABLE "technicians" (
                "id" varchar PRIMARY KEY NOT NULL,
                "createdAt" datetime NOT NULL DEFAULT (datetime('now')),
                "updatedAt" datetime NOT NULL DEFAULT (datetime('now')),
                "deletedAt" datetime,
                "tenantId" varchar(36) NOT NULL,
                "dealershipId" varchar(36) NOT NULL,
                "name" varchar(200) NOT NULL
            )
        `);
        await queryRunner.query(`
            INSERT INTO "technicians"(
                    "id",
                    "createdAt",
                    "updatedAt",
                    "deletedAt",
                    "tenantId",
                    "dealershipId",
                    "name"
                )
            SELECT "id",
                "createdAt",
                "updatedAt",
                "deletedAt",
                "tenantId",
                "dealershipId",
                "name"
            FROM "temporary_technicians"
        `);
        await queryRunner.query(`
            DROP TABLE "temporary_technicians"
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_15fad751892cd3e24e9a298a16" ON "technicians" ("tenantId", "dealershipId")
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_466662ff5af63c27a2a5584551" ON "technicians" ("tenantId")
        `);
        await queryRunner.query(`
            DROP INDEX "IDX_86ff34cc51a7d58d8ab16c2e1a"
        `);
        await queryRunner.query(`
            DROP INDEX "IDX_95c2d76663669dda82c9b9c8cc"
        `);
        await queryRunner.query(`
            ALTER TABLE "technician_qualifications"
                RENAME TO "temporary_technician_qualifications"
        `);
        await queryRunner.query(`
            CREATE TABLE "technician_qualifications" (
                "id" varchar PRIMARY KEY NOT NULL,
                "createdAt" datetime NOT NULL DEFAULT (datetime('now')),
                "updatedAt" datetime NOT NULL DEFAULT (datetime('now')),
                "deletedAt" datetime,
                "tenantId" varchar(36) NOT NULL,
                "technicianId" varchar(36) NOT NULL,
                "serviceTypeId" varchar(36) NOT NULL
            )
        `);
        await queryRunner.query(`
            INSERT INTO "technician_qualifications"(
                    "id",
                    "createdAt",
                    "updatedAt",
                    "deletedAt",
                    "tenantId",
                    "technicianId",
                    "serviceTypeId"
                )
            SELECT "id",
                "createdAt",
                "updatedAt",
                "deletedAt",
                "tenantId",
                "technicianId",
                "serviceTypeId"
            FROM "temporary_technician_qualifications"
        `);
        await queryRunner.query(`
            DROP TABLE "temporary_technician_qualifications"
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_86ff34cc51a7d58d8ab16c2e1a" ON "technician_qualifications" ("tenantId", "serviceTypeId", "technicianId")
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_95c2d76663669dda82c9b9c8cc" ON "technician_qualifications" ("tenantId")
        `);
        await queryRunner.query(`
            DROP INDEX "IDX_ce5b5610cf5001537e007c3550"
        `);
        await queryRunner.query(`
            DROP INDEX "IDX_2feae1e3ca552b805515002839"
        `);
        await queryRunner.query(`
            ALTER TABLE "service_bays"
                RENAME TO "temporary_service_bays"
        `);
        await queryRunner.query(`
            CREATE TABLE "service_bays" (
                "id" varchar PRIMARY KEY NOT NULL,
                "createdAt" datetime NOT NULL DEFAULT (datetime('now')),
                "updatedAt" datetime NOT NULL DEFAULT (datetime('now')),
                "deletedAt" datetime,
                "tenantId" varchar(36) NOT NULL,
                "dealershipId" varchar(36) NOT NULL,
                "name" varchar(100) NOT NULL
            )
        `);
        await queryRunner.query(`
            INSERT INTO "service_bays"(
                    "id",
                    "createdAt",
                    "updatedAt",
                    "deletedAt",
                    "tenantId",
                    "dealershipId",
                    "name"
                )
            SELECT "id",
                "createdAt",
                "updatedAt",
                "deletedAt",
                "tenantId",
                "dealershipId",
                "name"
            FROM "temporary_service_bays"
        `);
        await queryRunner.query(`
            DROP TABLE "temporary_service_bays"
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_ce5b5610cf5001537e007c3550" ON "service_bays" ("tenantId", "dealershipId")
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_2feae1e3ca552b805515002839" ON "service_bays" ("tenantId")
        `);
        await queryRunner.query(`
            DROP TABLE "tenants"
        `);
        await queryRunner.query(`
            DROP INDEX "IDX_22a4275096eeee676b28ee3cff"
        `);
        await queryRunner.query(`
            DROP INDEX "IDX_c23b011fe4684bb1d4b58724b9"
        `);
        await queryRunner.query(`
            DROP INDEX "IDX_68d77c1aaa95cd7e123ea1a45d"
        `);
        await queryRunner.query(`
            DROP INDEX "IDX_46e6a4182e96de9d4c1bba5060"
        `);
        await queryRunner.query(`
            DROP TABLE "appointments"
        `);
        await queryRunner.query(`
            DROP INDEX "IDX_853f8e914b2cb2c31319ff19c2"
        `);
        await queryRunner.query(`
            DROP INDEX "IDX_8ab940b0a05aed6c3d19d15ecb"
        `);
        await queryRunner.query(`
            DROP TABLE "vehicles"
        `);
        await queryRunner.query(`
            DROP INDEX "IDX_15fad751892cd3e24e9a298a16"
        `);
        await queryRunner.query(`
            DROP INDEX "IDX_466662ff5af63c27a2a5584551"
        `);
        await queryRunner.query(`
            DROP TABLE "technicians"
        `);
        await queryRunner.query(`
            DROP INDEX "IDX_86ff34cc51a7d58d8ab16c2e1a"
        `);
        await queryRunner.query(`
            DROP INDEX "IDX_95c2d76663669dda82c9b9c8cc"
        `);
        await queryRunner.query(`
            DROP TABLE "technician_qualifications"
        `);
        await queryRunner.query(`
            DROP INDEX "IDX_0ff1e0fcb8a4fff3e2c7690261"
        `);
        await queryRunner.query(`
            DROP TABLE "service_types"
        `);
        await queryRunner.query(`
            DROP INDEX "IDX_ce5b5610cf5001537e007c3550"
        `);
        await queryRunner.query(`
            DROP INDEX "IDX_2feae1e3ca552b805515002839"
        `);
        await queryRunner.query(`
            DROP TABLE "service_bays"
        `);
        await queryRunner.query(`
            DROP INDEX "IDX_330a30cec32a4ac2784c422e56"
        `);
        await queryRunner.query(`
            DROP TABLE "dealerships"
        `);
        await queryRunner.query(`
            DROP INDEX "IDX_37c1a605468d156e6a8f78f1dc"
        `);
        await queryRunner.query(`
            DROP TABLE "customers"
        `);
    }

}
