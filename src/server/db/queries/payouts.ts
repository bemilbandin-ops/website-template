import { and, desc, eq, sql } from 'drizzle-orm';

import { getDb } from '../client.ts';
import { payoutRequests, userRiskFlags, users } from '../schema.ts';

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
      riskReasons: sql<
        string[]
      >`coalesce(jsonb_agg(${userRiskFlags.reason}) filter (where ${userRiskFlags.id} is not null), '[]'::jsonb)`.as(
        'risk_reasons',
      ),
    })
    .from(payoutRequests)
    .innerJoin(users, eq(payoutRequests.userId, users.id))
    .leftJoin(
      userRiskFlags,
      and(
        eq(userRiskFlags.userId, payoutRequests.userId),
        eq(userRiskFlags.flag, 'payout_manual_review'),
        sql`${userRiskFlags.rawPayload}->>'payoutId' = ${payoutRequests.id}::text`,
      ),
    )
    .groupBy(
      payoutRequests.id,
      users.email,
      payoutRequests.amountPoints,
      payoutRequests.amountUsd,
      payoutRequests.method,
      payoutRequests.destination,
      payoutRequests.status,
      payoutRequests.createdAt,
    )
    .orderBy(desc(payoutRequests.createdAt));
