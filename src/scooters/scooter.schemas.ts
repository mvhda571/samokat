import { z } from 'zod';

export const createScooterSchema = z.object({
  name: z.string().trim().min(1).max(100),
  serialNumber: z.string().trim().min(1).max(100),
  model: z.string().trim().min(1).max(100).optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  batteryPercent: z.number().int().min(0).max(100).optional(),
  unlockFee: z.number().int().min(0).max(100_000).optional(),
  pricePerMinute: z.number().int().min(0).max(50_000).optional(),
});

export const mapQuerySchema = z.object({
  minBattery: z.coerce.number().int().min(0).max(100).optional(),
  status: z.enum(['available', 'reserved', 'in_use', 'maintenance']).optional(),
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
});

export const scooterIdParamSchema = z.coerce.number().int().positive();

export const scanQrSchema = z.object({
  qrToken: z.string().min(32).max(128),
});

export const scanByCodeSchema = z.object({
  code: z.string().trim().min(1).max(128),
});

export const unlockScooterSchema = z.object({
  scooterId: z.number().int().positive(),
  unlockCode: z.string().regex(/^\d{6}$/),
});

export type CreateScooter = z.infer<typeof createScooterSchema>;
export type MapQuery = z.infer<typeof mapQuerySchema>;
export type ScanQr = z.infer<typeof scanQrSchema>;
export type ScanByCode = z.infer<typeof scanByCodeSchema>;
export type UnlockScooter = z.infer<typeof unlockScooterSchema>;
