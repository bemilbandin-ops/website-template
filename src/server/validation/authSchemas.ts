import { z } from 'zod';

export const registerSchema = z.object({
  email: z.email(),
  password: z.string().min(8).max(200),
  username: z
    .string()
    .trim()
    .regex(/^[a-z0-9_]{3,24}$/)
    .optional()
    .or(z.literal('')),
});

export const loginSchema = z.object({
  email: z.email(),
  password: z.string().min(1).max(200),
});
