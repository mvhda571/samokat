import { createHash } from 'node:crypto';
import type { MigrationInterface, QueryRunner } from 'typeorm';

const HUBS = [
  { area: 'Yakkasaray', lat: 41.2813, lng: 69.2501 },
  { area: 'Mirzo Ulugbek', lat: 41.3392, lng: 69.3341 },
  { area: 'Yashnobod', lat: 41.2814, lng: 69.3293 },
  { area: 'Sergeli', lat: 41.2258, lng: 69.2219 },
  { area: 'Bektemir', lat: 41.209, lng: 69.3345 },
  { area: 'Olmazor', lat: 41.3515, lng: 69.207 },
  { area: 'Shayxontohur', lat: 41.3268, lng: 69.2491 },
  { area: 'Uchtepa', lat: 41.2984, lng: 69.1813 },
  { area: 'Yangihayot', lat: 41.2212, lng: 69.1773 },
  { area: 'Mirobod', lat: 41.2865, lng: 69.273 },
  { area: 'Yunusobod', lat: 41.3654, lng: 69.2898 },
  { area: 'Chilonzor', lat: 41.2751, lng: 69.207 },
  { area: 'Oqtepa', lat: 41.2866, lng: 69.2007 },
  { area: 'Bunyodkor', lat: 41.2787, lng: 69.2195 },
  { area: 'Chigatoy', lat: 41.3407, lng: 69.231 },
  { area: 'Buyuk Ipak Yoli', lat: 41.3268, lng: 69.3274 },
  { area: 'Gafur Gulom', lat: 41.3259, lng: 69.225 },
  { area: 'Tashkent Airport', lat: 41.2579, lng: 69.2813 },
  { area: 'North Station', lat: 41.2967, lng: 69.2873 },
  { area: 'Parkent Market', lat: 41.324, lng: 69.334 },
] as const;

const MODELS = [
  'Ninebot Max G2',
  'Xiaomi Scooter 4 Pro',
  'Segway F65',
  'Jet Pro X2',
  'Wind Prime S4',
] as const;

export class SeedCityScootersMigration1796400000004
  implements MigrationInterface
{
  async up(queryRunner: QueryRunner): Promise<void> {
    let serial = 1145;

    for (const [hubIndex, hub] of HUBS.entries()) {
      for (let i = 0; i < 5; i++, serial++) {
        const serialNumber = `SC-${serial}`;
        const angle = ((serial * 137.5) % 360) * (Math.PI / 180);
        const radius = 0.0007 + ((serial * 7) % 7) * 0.00035;
        const latitude = Number((hub.lat + Math.sin(angle) * radius).toFixed(6));
        const longitude = Number(
          (hub.lng + Math.cos(angle) * radius * 1.25).toFixed(6),
        );
        const batteryPercent = 20 + ((serial * 19 + i * 11) % 81);
        const qrTokenHash = createHash('sha256')
          .update(`seed-qr-token-${serialNumber}`)
          .digest('hex');

        await queryRunner.query(
          `INSERT OR IGNORE INTO "scooters" ("name", "serialNumber", "model", "latitude", "longitude", "batteryPercent", "status", "unlockFee", "pricePerMinute", "qrTokenHash")
           VALUES (?, ?, ?, ?, ?, ?, 'available', ?, ?, ?)`,
          [
            `${hub.area} #${i + 1}`,
            serialNumber,
            MODELS[(serial + hubIndex) % MODELS.length],
            latitude,
            longitude,
            batteryPercent,
            [1500, 2000, 2500][serial % 3],
            [600, 650, 700, 750][serial % 4],
            qrTokenHash,
          ],
        );
      }
    }
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DELETE FROM "scooters" WHERE "serialNumber" BETWEEN 'SC-1145' AND 'SC-1244'`,
    );
  }
}
