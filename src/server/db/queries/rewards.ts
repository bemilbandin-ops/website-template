import { desc, eq } from 'drizzle-orm';

import { getDb } from '../client';
import { rewardAccounts, rewardTransactions } from '../schema';

export async function getRewardAccount(userId: string) {
  const [account] = await getDb()
    .select()
    .from(rewardAccounts)
    .where(eq(rewardAccounts.userId, userId))
    .limit(1);
  return account ?? null;
}

export const getRecentRewardTransactions = (userId: string, limit = 20) =>
  getDb()
    .select()
    .from(rewardTransactions)
    .where(eq(rewardTransactions.userId, userId))
    .orderBy(desc(rewardTransactions.createdAt))
    .limit(limit);
