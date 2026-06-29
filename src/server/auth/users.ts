import { eq } from 'drizzle-orm';
import { nanoid } from 'nanoid';

import { getDb } from '../db/client.ts';
import { rewardAccounts, users } from '../db/schema.ts';

export const normalizeEmail = (email: string) => email.trim().toLowerCase();

export async function findUserByEmail(email: string) {
  const [user] = await getDb()
    .select()
    .from(users)
    .where(eq(users.email, normalizeEmail(email)))
    .limit(1);
  return user ?? null;
}

export async function createUser(input: {
  email: string;
  passwordHash: string;
  username?: string;
}) {
  return getDb().transaction(async (tx) => {
    const [user] = await tx
      .insert(users)
      .values({
        email: normalizeEmail(input.email),
        passwordHash: input.passwordHash,
        username: input.username || null,
        referralCode: nanoid(10),
      })
      .returning();

    if (!user) throw new Error('Could not create user');
    await tx.insert(rewardAccounts).values({ userId: user.id });
    return user;
  });
}

export async function recordLogin(userId: string) {
  await getDb()
    .update(users)
    .set({ lastLoginAt: new Date(), updatedAt: new Date() })
    .where(eq(users.id, userId));
}
