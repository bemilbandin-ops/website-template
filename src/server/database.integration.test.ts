import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';

import { and, eq, inArray, sql } from 'drizzle-orm';

import { adminAdjustBalance } from './rewards/ledger.ts';
import { getDb } from './db/client.ts';
import {
  adminAuditLogs,
  payoutRequests,
  providerEvents,
  rateLimits,
  rewardAccounts,
  rewardTransactions,
  userRiskFlags,
  users,
} from './db/schema.ts';
import {
  approvePayout,
  rejectPayout,
  requestPayout,
} from './payouts/payoutService.ts';
import { processProviderCallback } from './providers/callbackProcessor.ts';
import type { NormalizedProviderEvent } from './providers/provider.types.ts';
import { getPayoutQueue } from './db/queries/payouts.ts';

const databaseUrl = process.env.DATABASE_URL;

test(
  'PostgreSQL accounting and audit integration',
  { skip: databaseUrl ? false : 'DATABASE_URL is not set' },
  async (t) => {
    const db = getDb();
    const userId = randomUUID();
    const adminUserId = randomUUID();
    const missingAdminId = randomUUID();
    const runId = randomUUID();
    const rateLimitKey = `integration:${runId}`;
    const providerTxId = `integration:${runId}`;
    const providerEventId = `event:${runId}`;

    await db.insert(users).values([
      {
        id: userId,
        email: `${runId}@user.test`,
        passwordHash: 'not-used',
        referralCode: `user-${runId}`,
        createdAt: new Date(0),
      },
      {
        id: adminUserId,
        email: `${runId}@admin.test`,
        passwordHash: 'not-used',
        referralCode: `admin-${runId}`,
        isAdmin: true,
      },
    ]);
    await db.insert(rewardAccounts).values({ userId });

    const event: NormalizedProviderEvent = {
      provider: 'bitlabs',
      providerEventId,
      providerTxId,
      userId,
      eventType: 'offer',
      status: 'confirmed',
      points: 500,
      payoutUsd: '0.5000',
      offerId: null,
      offerName: null,
      taskId: null,
      taskName: null,
      rawPayload: {
        transaction_id: providerTxId,
        hash: 'must-not-be-stored',
      },
    };
    const request = new Request(
      `https://example.test/callback?transaction_id=${providerTxId}&hash=must-not-be-stored`,
    );

    try {
      await t.test(
        'invalid callback cannot poison or credit a later valid callback',
        async () => {
          const invalid = await processProviderCallback({
            request,
            verification: {
              signatureValid: false,
              ipAllowed: true,
              rejectionReason: 'Invalid hash',
            },
            event,
          });
          assert.equal(invalid.ok, false);

          const valid = await processProviderCallback({
            request,
            verification: { signatureValid: true, ipAllowed: true },
            event,
          });
          assert.equal(valid.ok, true);

          const storedEvents = await db
            .select()
            .from(providerEvents)
            .where(eq(providerEvents.userId, userId));
          const rejected = storedEvents.find(
            (stored) => stored.status === 'rejected',
          );
          assert.equal(rejected?.providerEventId, null);
          assert.equal(rejected?.providerTxId, null);
          assert.equal(rejected?.rawUrl, 'https://example.test/callback');
          assert.deepEqual(rejected?.rawPayload, {
            transaction_id: providerTxId,
            hash: '[REDACTED]',
          });

          const [account] = await db
            .select()
            .from(rewardAccounts)
            .where(eq(rewardAccounts.userId, userId));
          assert.equal(account?.availablePoints, 500);
          assert.equal(account?.lifetimePoints, 500);
        },
      );

      await t.test('duplicate verified callbacks credit once', async () => {
        const duplicate = await processProviderCallback({
          request,
          verification: { signatureValid: true, ipAllowed: true },
          event,
        });
        assert.equal(duplicate.status, 'duplicate');

        const transactions = await db
          .select()
          .from(rewardTransactions)
          .where(
            and(
              eq(rewardTransactions.provider, 'bitlabs'),
              eq(rewardTransactions.providerTxId, providerTxId),
            ),
          );
        assert.equal(transactions.length, 1);
      });

      await t.test('concurrent duplicate callbacks credit once', async () => {
        const concurrentEvent = {
          ...event,
          providerEventId: null,
          providerTxId: `integration:concurrent:${runId}`,
          points: 700,
        };
        const concurrentRequest = new Request(
          `https://example.test/callback?transaction_id=${concurrentEvent.providerTxId}`,
        );
        await db.execute(sql`
          create or replace function playrewards_test_delay_reward_insert()
          returns trigger language plpgsql as $$
          begin
            if new.provider_tx_id like 'integration:concurrent:%' then
              perform pg_sleep(0.2);
            end if;
            return new;
          end
          $$
        `);
        await db.execute(sql`
          create trigger playrewards_test_delay_reward_insert
          before insert on reward_transactions
          for each row execute function playrewards_test_delay_reward_insert()
        `);

        const results = await (async () => {
          try {
            return await Promise.all(
              Array.from({ length: 8 }, () =>
                processProviderCallback({
                  request: concurrentRequest,
                  verification: { signatureValid: true, ipAllowed: true },
                  event: concurrentEvent,
                }),
              ),
            );
          } finally {
            await db.execute(
              sql`drop trigger if exists playrewards_test_delay_reward_insert on reward_transactions`,
            );
            await db.execute(
              sql`drop function if exists playrewards_test_delay_reward_insert()`,
            );
          }
        })();

        assert.ok(
          results.every((result) => result.ok),
          JSON.stringify(results),
        );
        const transactions = await db
          .select()
          .from(rewardTransactions)
          .where(
            and(
              eq(rewardTransactions.provider, concurrentEvent.provider),
              eq(rewardTransactions.providerTxId, concurrentEvent.providerTxId),
            ),
          );
        assert.equal(transactions.length, 1);

        const [account] = await db
          .select()
          .from(rewardAccounts)
          .where(eq(rewardAccounts.userId, userId));
        assert.equal(account?.availablePoints, 1_200);
      });

      await t.test(
        'rate limits are shared across module instances',
        async () => {
          const first = await import(`./fraud/rateLimit.ts?first=${runId}`);
          const second = await import(`./fraud/rateLimit.ts?second=${runId}`);

          assert.equal(
            await first.checkRateLimit(rateLimitKey, 1, 60_000),
            true,
          );
          assert.equal(
            await second.checkRateLimit(rateLimitKey, 1, 60_000),
            false,
          );
        },
      );

      await t.test(
        'database constraints reject invalid reward domains',
        async () => {
          await assert.rejects(
            db.insert(payoutRequests).values({
              userId,
              amountPoints: 0,
              amountUsd: '0.00',
              method: 'paypal',
              destination: 'invalid@example.test',
              status: 'pending',
            }),
          );
          await assert.rejects(
            db.insert(providerEvents).values({
              provider: 'unknown',
              userId,
              eventType: 'offer',
              status: 'received',
            }),
          );
          await assert.rejects(
            db
              .update(rewardAccounts)
              .set({ pendingPoints: -1 })
              .where(eq(rewardAccounts.userId, userId)),
          );
        },
      );

      await t.test('payout lock and rejection release points', async () => {
        await db
          .update(rewardAccounts)
          .set({ availablePoints: 10_000 })
          .where(eq(rewardAccounts.userId, userId));

        await assert.rejects(
          requestPayout({
            userId,
            amountPoints: 5_000,
            method: 'paypal',
            destination: 'payout@example.test',
          }),
          /Payout blocked/,
        );
        await db
          .update(users)
          .set({
            isEmailVerified: true,
            payoutEmail: 'old-payout@example.test',
          })
          .where(eq(users.id, userId));

        const payout = await requestPayout({
          userId,
          amountPoints: 5_000,
          method: 'paypal',
          destination: 'payout@example.test',
        });
        assert.equal(payout.status, 'manual_review');
        const queued = (await getPayoutQueue()).find(
          (item) => item.id === payout.id,
        );
        assert.deepEqual(queued?.riskReasons.sort(), [
          'no_offerwall_launches',
          'unverified_payout_destination',
        ]);
        let [account] = await db
          .select()
          .from(rewardAccounts)
          .where(eq(rewardAccounts.userId, userId));
        assert.equal(account?.availablePoints, 5_000);
        assert.equal(account?.lockedPoints, 5_000);

        await approvePayout(payout.id, adminUserId);
        const [approvedUser] = await db
          .select({ payoutEmail: users.payoutEmail })
          .from(users)
          .where(eq(users.id, userId));
        assert.equal(approvedUser?.payoutEmail, 'payout@example.test');

        await rejectPayout(
          payout.id,
          adminUserId,
          'Integration test rejection',
        );
        [account] = await db
          .select()
          .from(rewardAccounts)
          .where(eq(rewardAccounts.userId, userId));
        assert.equal(account?.availablePoints, 10_000);
        assert.equal(account?.lockedPoints, 0);
      });

      await t.test(
        'failed transaction rolls back balance and ledger writes',
        async () => {
          const adjustmentId = randomUUID();
          const [before] = await db
            .select()
            .from(rewardAccounts)
            .where(eq(rewardAccounts.userId, userId));

          await assert.rejects(
            adminAdjustBalance({
              userId,
              adminUserId: missingAdminId,
              adjustmentId,
              points: 25,
              note: 'Must roll back',
            }),
          );

          const [after] = await db
            .select()
            .from(rewardAccounts)
            .where(eq(rewardAccounts.userId, userId));
          const rolledBackTransactions = await db
            .select()
            .from(rewardTransactions)
            .where(
              eq(rewardTransactions.providerTxId, `adjustment:${adjustmentId}`),
            );
          assert.equal(after?.availablePoints, before?.availablePoints);
          assert.equal(rolledBackTransactions.length, 0);
        },
      );

      await t.test('admin balance mutation writes an audit log', async () => {
        const adjustmentId = randomUUID();
        await adminAdjustBalance({
          userId,
          adminUserId,
          adjustmentId,
          points: 25,
          note: 'Integration audit check',
        });

        const logs = await db
          .select()
          .from(adminAuditLogs)
          .where(
            and(
              eq(adminAuditLogs.adminUserId, adminUserId),
              eq(adminAuditLogs.targetId, userId),
            ),
          );
        assert.ok(logs.some((log) => log.action === 'balance.adjust'));
      });
    } finally {
      await db
        .delete(adminAuditLogs)
        .where(eq(adminAuditLogs.adminUserId, adminUserId));
      await db.delete(payoutRequests).where(eq(payoutRequests.userId, userId));
      await db
        .delete(rewardTransactions)
        .where(eq(rewardTransactions.userId, userId));
      await db.delete(providerEvents).where(eq(providerEvents.userId, userId));
      await db.delete(rateLimits).where(eq(rateLimits.key, rateLimitKey));
      await db.delete(userRiskFlags).where(eq(userRiskFlags.userId, userId));
      await db.delete(rewardAccounts).where(eq(rewardAccounts.userId, userId));
      await db.delete(users).where(inArray(users.id, [userId, adminUserId]));
      await db.$client.end();
    }
  },
);
