import { and, count, eq } from 'drizzle-orm';

import { getDb } from '../db/client.ts';
import {
  offerwallLaunches,
  providerEvents,
  rewardAccounts,
  users,
} from '../db/schema.ts';
import type { NormalizedProviderEvent } from '../providers/provider.types.ts';

export const assessPayoutRisk = (input: {
  minutesSinceSignup: number;
  launchCount: number;
  failedCallbacks: number;
  availablePoints: number;
}) => {
  const reasons: string[] = [];
  if (input.minutesSinceSignup < 10) reasons.push('new_account');
  if (input.launchCount === 0) reasons.push('no_offerwall_launches');
  if (input.failedCallbacks > 3) reasons.push('failed_callbacks');
  if (input.availablePoints < 0) reasons.push('negative_balance');
  return {
    block: input.availablePoints < 0,
    manualReview: reasons.length > 0,
    reasons,
  };
};

export async function evaluateUserForPayout(userId: string) {
  const [userRows, launchRows, failedRows] = await Promise.all([
    getDb()
      .select({
        createdAt: users.createdAt,
        availablePoints: rewardAccounts.availablePoints,
      })
      .from(users)
      .innerJoin(rewardAccounts, eq(users.id, rewardAccounts.userId))
      .where(eq(users.id, userId))
      .limit(1),
    getDb()
      .select({ value: count() })
      .from(offerwallLaunches)
      .where(eq(offerwallLaunches.userId, userId)),
    getDb()
      .select({ value: count() })
      .from(providerEvents)
      .where(
        and(
          eq(providerEvents.userId, userId),
          eq(providerEvents.status, 'failed'),
        ),
      ),
  ]);
  const user = userRows[0];
  if (!user)
    return { block: true, manualReview: true, reasons: ['user_not_found'] };
  return assessPayoutRisk({
    minutesSinceSignup: (Date.now() - user.createdAt.getTime()) / 60_000,
    launchCount: launchRows[0]?.value ?? 0,
    failedCallbacks: failedRows[0]?.value ?? 0,
    availablePoints: user.availablePoints,
  });
}

export const evaluateProviderEvent = (event: NormalizedProviderEvent) => ({
  block: event.eventType === 'ban',
  manualReview: event.eventType === 'ban' || event.eventType === 'chargeback',
  reasons:
    event.eventType === 'ban'
      ? ['provider_ban']
      : event.eventType === 'chargeback'
        ? ['chargeback']
        : [],
});
