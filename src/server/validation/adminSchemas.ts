import { z } from 'zod';

export const userBanSchema = z.object({
  userId: z.uuid(),
  action: z.enum(['ban', 'unban']),
  note: z.string().trim().min(10).max(500),
});

export const adminAdjustmentSchema = z.object({
  userId: z.uuid(),
  points: z.coerce
    .number()
    .int()
    .refine((value) => value !== 0),
  note: z.string().trim().min(10).max(500),
});
