import { z } from 'zod';

export const startRideSchema = z.object({
  scooterId: z.number().int().positive(),
  mockCardNumber: z.string().max(64),
  mockCardPin: z.string().max(64),
  unlockCode: z
    .string()
    .regex(/^\d{6}$/)
    .optional(),
});

export const endRideSchema = z.object({
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
});

export const rideIdParamSchema = z.coerce.number().int().positive();

export type StartRide = z.infer<typeof startRideSchema>;
export type EndRide = z.infer<typeof endRideSchema>;
