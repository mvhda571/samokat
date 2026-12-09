import type { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialScootersMigration1796400000000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "scooters" (
        "id" integer PRIMARY KEY AUTOINCREMENT NOT NULL,
        "name" text NOT NULL,
        "serialNumber" text NOT NULL UNIQUE,
        "qrTokenHash" text NOT NULL UNIQUE,
        "createdAt" datetime NOT NULL DEFAULT (datetime('now'))
      )
    `);
    await queryRunner.query(`
      CREATE TABLE "unlock_codes" (
        "id" integer PRIMARY KEY AUTOINCREMENT NOT NULL,
        "scooterId" integer NOT NULL,
        "codeHash" text NOT NULL,
        "expiresAt" datetime NOT NULL,
        "consumedAt" datetime,
        "createdAt" datetime NOT NULL DEFAULT (datetime('now')),
        CONSTRAINT "FK_unlock_codes_scooter"
          FOREIGN KEY ("scooterId") REFERENCES "scooters" ("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(
      'CREATE INDEX "IDX_unlock_codes_scooter_code" ON "unlock_codes" ("scooterId", "codeHash")',
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP INDEX "IDX_unlock_codes_scooter_code"');
    await queryRunner.query('DROP TABLE "unlock_codes"');
    await queryRunner.query('DROP TABLE "scooters"');
  }
}
