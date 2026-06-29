import { z } from 'zod';

export const payoutRequestSchema = z.object({
  amountPoints: z.coerce.number().int().positive(),
  method: z.enum(['paypal', 'gift_card_manual']),
  destination: z.string().trim().min(3).max(200),
});

export const payoutUpdateSchema = z.object({
  payoutId: z.uuid(),
  action: z.enum(['approve', 'reject', 'paid']),
  note: z.string().trim().max(500).optional(),
});
