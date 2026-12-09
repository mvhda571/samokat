import { createHash } from 'node:crypto';
import type { MigrationInterface, QueryRunner } from 'typeorm';

const HUBS = [
  { area: 'Amir Temur', lat: 41.3111, lng: 69.2797, count: 6 },
  { area: 'Broadway', lat: 41.3127, lng: 69.2748, count: 5 },
  { area: 'Tashkent City', lat: 41.3147, lng: 69.2489, count: 6 },
  { area: 'Magic City', lat: 41.3037, lng: 69.2462, count: 6 },
  { area: 'Chorsu', lat: 41.3266, lng: 69.2348, count: 6 },
  { area: 'Oybek', lat: 41.2966, lng: 69.2741, count: 6 },
  { area: 'Taras Shevchenko', lat: 41.3018, lng: 69.2795, count: 5 },
  { area: 'Minor', lat: 41.3292, lng: 69.2842, count: 5 },
  { area: 'Bodomzor', lat: 41.3385, lng: 69.2859, count: 5 },
  { area: 'Yunusobod', lat: 41.3662, lng: 69.2881, count: 6 },
  { area: 'Chilonzor', lat: 41.2748, lng: 69.2054, count: 6 },
  { area: 'Novza', lat: 41.2918, lng: 69.2241, count: 5 },
  { area: 'Hamid Olimjon', lat: 41.3195, lng: 69.2951, count: 5 },
  { area: 'Pushkin', lat: 41.3236, lng: 69.3105, count: 5 },
  { area: 'Buyuk Ipak Yoli', lat: 41.3268, lng: 69.3274, count: 5 },
  { area: 'Eco Park', lat: 41.3134, lng: 69.2994, count: 5 },
  { area: 'Next Mall', lat: 41.2977, lng: 69.2546, count: 5 },
  { area: 'Shota Rustaveli', lat: 41.2839, lng: 69.2587, count: 5 },
  { area: 'Riviera', lat: 41.3418, lng: 69.2462, count: 5 },
  { area: 'Beruniy', lat: 41.3446, lng: 69.2067, count: 5 },
  { area: 'Samarkand Darvoza', lat: 41.3164, lng: 69.2304, count: 5 },
  { area: 'Uchtepa', lat: 41.2974, lng: 69.1846, count: 4 },
  { area: 'Sergeli', lat: 41.2249, lng: 69.2216, count: 4 },
  { area: 'Dostlik', lat: 41.2932, lng: 69.3234, count: 5 },
] as const;

const MODELS = [
  'Ninebot Max G2',
  'Xiaomi Scooter 4 Pro',
  'Segway F65',
  'Jet Pro X2',
  'Wind Prime S4',
] as const;

const PRICING = [
  { unlockFee: 1500, pricePerMinute: 600 },
  { unlockFee: 2000, pricePerMinute: 650 },
  { unlockFee: 2000, pricePerMinute: 700 },
  { unlockFee: 2500, pricePerMinute: 750 },
] as const;

export class SeedMoreScootersMigration1796400000003
  implements MigrationInterface
{
  async up(queryRunner: QueryRunner): Promise<void> {
    let seq = 1016;

    for (let hIdx = 0; hIdx < HUBS.length; hIdx++) {
      const hub = HUBS[hIdx];
      for (let i = 0; i < hub.count; i++) {
        const serialNumber = `SC-${seq}`;
        const name = `${hub.area} #${seq - 1000}`;

        // Deterministic spread around each hub (~80m to ~550m)
        const angle = ((seq * 137.5) % 360) * (Math.PI / 180);
        const radius = 0.0008 + ((seq * 7) % 10) * 0.00045;
        const latitude = Number((hub.lat + Math.sin(angle) * radius).toFixed(6));
        const longitude = Number(
          (hub.lng + Math.cos(angle) * radius * 1.25).toFixed(6),
        );

        const batteryPercent = 18 + ((seq * 19 + i * 11) % 82);
        const model = MODELS[(seq + i) % MODELS.length];
        const price = PRICING[(seq + hIdx) % PRICING.length];
        const status = seq % 17 === 0 ? 'in_use' : 'available';

        const qrTokenHash = createHash('sha256')
          .update(`seed-qr-token-${serialNumber}`)
          .digest('hex');

        await queryRunner.query(
          `INSERT OR IGNORE INTO "scooters" ("name", "serialNumber", "model", "latitude", "longitude", "batteryPercent", "status", "unlockFee", "pricePerMinute", "qrTokenHash")
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            name,
            serialNumber,
            model,
            latitude,
            longitude,
            batteryPercent,
            status,
            price.unlockFee,
            price.pricePerMinute,
            qrTokenHash,
          ],
        );

        seq++;
      }
    }
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DELETE FROM "scooters" WHERE "serialNumber" >= 'SC-1016' AND "serialNumber" <= 'SC-1200'`,
    );
  }
}
