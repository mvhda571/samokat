import { z } from 'zod';

export const signInSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(4096),
});

export const registerSchema = z.object({
  email: z.string().trim().email().max(254).toLowerCase(),
  password: z.string().min(12).max(4096),
  fullName: z.string().trim().min(1).max(100).optional(),
});

export const topUpWalletSchema = z.object({
  amount: z.number().int().min(1000).max(5_000_000),
  mockCardNumber: z.string().max(64),
  mockCardPin: z.string().max(64),
});

export type SignIn = z.infer<typeof signInSchema>;
export type Register = z.infer<typeof registerSchema>;
export type TopUpWallet = z.infer<typeof topUpWalletSchema>;
