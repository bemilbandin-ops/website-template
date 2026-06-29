import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';

import { and, eq, inArray } from 'drizzle-orm';

import { adminAdjustBalance } from './rewards/ledger.ts';
import { getDb } from './db/client.ts';
import {
  adminAuditLogs,
  payoutRequests,
  providerEvents,
  rewardAccounts,
  rewardTransactions,
  userRiskFlags,
  users,
} from './db/schema.ts';
import { rejectPayout, requestPayout } from './payouts/payoutService.ts';
import { processProviderCallback } from './providers/callbackProcessor.ts';
import type { NormalizedProviderEvent } from './providers/provider.types.ts';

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

      await t.test('payout lock and rejection release points', async () => {
        await db
          .update(rewardAccounts)
          .set({ availablePoints: 10_000 })
          .where(eq(rewardAccounts.userId, userId));

        const payout = await requestPayout({
          userId,
          amountPoints: 5_000,
          method: 'paypal',
          destination: 'payout@example.test',
        });
        let [account] = await db
          .select()
          .from(rewardAccounts)
          .where(eq(rewardAccounts.userId, userId));
        assert.equal(account?.availablePoints, 5_000);
        assert.equal(account?.lockedPoints, 5_000);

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
      await db.delete(userRiskFlags).where(eq(userRiskFlags.userId, userId));
      await db.delete(rewardAccounts).where(eq(rewardAccounts.userId, userId));
      await db.delete(users).where(inArray(users.id, [userId, adminUserId]));
      await db.$client.end();
    }
  },
);
