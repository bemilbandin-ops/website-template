import { desc, eq } from 'drizzle-orm';

import { getDb } from '../client';
import { payoutRequests, users } from '../schema';

export async function getLatestPayout(userId: string) {
  const [payout] = await getDb()
    .select()
    .from(payoutRequests)
    .where(eq(payoutRequests.userId, userId))
    .orderBy(desc(payoutRequests.createdAt))
    .limit(1);
  return payout ?? null;
}

export const getPayoutQueue = () =>
  getDb()
    .select({
      id: payoutRequests.id,
      userEmail: users.email,
      amountPoints: payoutRequests.amountPoints,
      amountUsd: payoutRequests.amountUsd,
      method: payoutRequests.method,
      destination: payoutRequests.destination,
      status: payoutRequests.status,
      createdAt: payoutRequests.createdAt,
    })
    .from(payoutRequests)
    .innerJoin(users, eq(payoutRequests.userId, users.id))
    .orderBy(desc(payoutRequests.createdAt));
