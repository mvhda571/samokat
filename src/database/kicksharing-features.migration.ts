import { createHash } from 'node:crypto';
import type { MigrationInterface, QueryRunner } from 'typeorm';

const SEED_SCOOTERS = [
  {
    name: 'Amir Temur #01',
    serialNumber: 'SC-1001',
    model: 'Ninebot Max G2',
    latitude: 41.3111,
    longitude: 69.2797,
    batteryPercent: 96,
    status: 'available',
    unlockFee: 2000,
    pricePerMinute: 700,
  },
  {
    name: 'Amir Temur #02',
    serialNumber: 'SC-1002',
    model: 'Xiaomi Scooter 4 Pro',
    latitude: 41.3118,
    longitude: 69.2809,
    batteryPercent: 88,
    status: 'available',
    unlockFee: 2000,
    pricePerMinute: 700,
  },
  {
    name: 'Broadway #03',
    serialNumber: 'SC-1003',
    model: 'Segway F65',
    latitude: 41.3125,
    longitude: 69.2775,
    batteryPercent: 79,
    status: 'available',
    unlockFee: 2000,
    pricePerMinute: 650,
  },
  {
    name: 'Mustaqillik #04',
    serialNumber: 'SC-1004',
    model: 'Jet Pro X2',
    latitude: 41.3152,
    longitude: 69.2698,
    batteryPercent: 64,
    status: 'available',
    unlockFee: 1500,
    pricePerMinute: 600,
  },
  {
    name: 'Tashkent City #05',
    serialNumber: 'SC-1005',
    model: 'Ninebot Max G2',
    latitude: 41.3144,
    longitude: 69.2485,
    batteryPercent: 93,
    status: 'available',
    unlockFee: 2500,
    pricePerMinute: 750,
  },
  {
    name: 'Tashkent City #06',
    serialNumber: 'SC-1006',
    model: 'Xiaomi Scooter 4 Pro',
    latitude: 41.3151,
    longitude: 69.2499,
    batteryPercent: 41,
    status: 'available',
    unlockFee: 2000,
    pricePerMinute: 650,
  },
  {
    name: 'Magic City #07',
    serialNumber: 'SC-1007',
    model: 'Segway F65',
    latitude: 41.3039,
    longitude: 69.2464,
    batteryPercent: 85,
    status: 'available',
    unlockFee: 2000,
    pricePerMinute: 700,
  },
  {
    name: 'Milliy Bog #08',
    serialNumber: 'SC-1008',
    model: 'Jet Pro X2',
    latitude: 41.3025,
    longitude: 69.2419,
    batteryPercent: 27,
    status: 'available',
    unlockFee: 1500,
    pricePerMinute: 550,
  },
  {
    name: 'Oybek #09',
    serialNumber: 'SC-1009',
    model: 'Ninebot Max G2',
    latitude: 41.2966,
    longitude: 69.2741,
    batteryPercent: 91,
    status: 'available',
    unlockFee: 2000,
    pricePerMinute: 700,
  },
  {
    name: 'Oybek #10',
    serialNumber: 'SC-1010',
    model: 'Xiaomi Scooter 4 Pro',
    latitude: 41.2974,
    longitude: 69.2756,
    batteryPercent: 54,
    status: 'available',
    unlockFee: 2000,
    pricePerMinute: 650,
  },
  {
    name: 'Kosmonavtlar #11',
    serialNumber: 'SC-1011',
    model: 'Segway F65',
    latitude: 41.3058,
    longitude: 69.2654,
    batteryPercent: 74,
    status: 'available',
    unlockFee: 2000,
    pricePerMinute: 700,
  },
  {
    name: 'Chorsu #12',
    serialNumber: 'SC-1012',
    model: 'Ninebot Max G2',
    latitude: 41.3266,
    longitude: 69.2348,
    batteryPercent: 82,
    status: 'available',
    unlockFee: 2000,
    pricePerMinute: 650,
  },
  {
    name: 'Minor #13',
    serialNumber: 'SC-1013',
    model: 'Jet Pro X2',
    latitude: 41.3292,
    longitude: 69.2842,
    batteryPercent: 95,
    status: 'available',
    unlockFee: 2000,
    pricePerMinute: 700,
  },
  {
    name: 'Bodomzor #14',
    serialNumber: 'SC-1014',
    model: 'Xiaomi Scooter 4 Pro',
    latitude: 41.3385,
    longitude: 69.2859,
    batteryPercent: 34,
    status: 'available',
    unlockFee: 1500,
    pricePerMinute: 600,
  },
  {
    name: 'Novza #15',
    serialNumber: 'SC-1015',
    model: 'Segway F65',
    latitude: 41.2918,
    longitude: 69.2241,
    batteryPercent: 87,
    status: 'available',
    unlockFee: 2000,
    pricePerMinute: 700,
  },
] as const;

export class KicksharingFeaturesMigration1796400000002
  implements MigrationInterface
{
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "users" ADD COLUMN "fullName" text`);
    await queryRunner.query(
      `ALTER TABLE "users" ADD COLUMN "walletBalance" integer NOT NULL DEFAULT 50000`,
    );

    await queryRunner.query(
      `ALTER TABLE "scooters" ADD COLUMN "model" text NOT NULL DEFAULT 'Ninebot Max G2'`,
    );
    await queryRunner.query(
      `ALTER TABLE "scooters" ADD COLUMN "latitude" real NOT NULL DEFAULT 41.3111`,
    );
    await queryRunner.query(
      `ALTER TABLE "scooters" ADD COLUMN "longitude" real NOT NULL DEFAULT 69.2797`,
    );
    await queryRunner.query(
      `ALTER TABLE "scooters" ADD COLUMN "batteryPercent" integer NOT NULL DEFAULT 85`,
    );
    await queryRunner.query(
      `ALTER TABLE "scooters" ADD COLUMN "status" text NOT NULL DEFAULT 'available'`,
    );
    await queryRunner.query(
      `ALTER TABLE "scooters" ADD COLUMN "unlockFee" integer NOT NULL DEFAULT 2000`,
    );
    await queryRunner.query(
      `ALTER TABLE "scooters" ADD COLUMN "pricePerMinute" integer NOT NULL DEFAULT 700`,
    );
    await queryRunner.query(
      `ALTER TABLE "scooters" ADD COLUMN "reservedByUserId" text`,
    );
    await queryRunner.query(
      `ALTER TABLE "scooters" ADD COLUMN "reservedUntil" datetime`,
    );

    await queryRunner.query(`
      CREATE TABLE "rides" (
        "id" integer PRIMARY KEY AUTOINCREMENT NOT NULL,
        "userId" text NOT NULL,
        "scooterId" integer NOT NULL,
        "status" text NOT NULL DEFAULT 'active',
        "startedAt" datetime NOT NULL,
        "endedAt" datetime,
        "startLat" real NOT NULL,
        "startLng" real NOT NULL,
        "endLat" real,
        "endLng" real,
        "distanceKm" real NOT NULL DEFAULT 0,
        "durationSeconds" integer NOT NULL DEFAULT 0,
        "unlockFee" integer NOT NULL,
        "pricePerMinute" integer NOT NULL,
        "totalCost" integer NOT NULL DEFAULT 0,
        CONSTRAINT "FK_rides_scooter"
          FOREIGN KEY ("scooterId") REFERENCES "scooters" ("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_rides_user_status" ON "rides" ("userId", "status")`,
    );

    for (const s of SEED_SCOOTERS) {
      const qrTokenHash = createHash('sha256')
        .update(`seed-qr-token-${s.serialNumber}`)
        .digest('hex');
      await queryRunner.query(
        `INSERT INTO "scooters" ("name", "serialNumber", "model", "latitude", "longitude", "batteryPercent", "status", "unlockFee", "pricePerMinute", "qrTokenHash")
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          s.name,
          s.serialNumber,
          s.model,
          s.latitude,
          s.longitude,
          s.batteryPercent,
          s.status,
          s.unlockFee,
          s.pricePerMinute,
          qrTokenHash,
        ],
      );
    }
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "IDX_rides_user_status"`);
    await queryRunner.query(`DROP TABLE "rides"`);
  }
}
