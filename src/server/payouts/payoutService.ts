import { randomUUID } from 'node:crypto';

import { eq, sql } from 'drizzle-orm';

import { rewardsConfig } from '../../config/rewards.config.ts';
import { getDb } from '../db/client.ts';
import {
  adminAuditLogs,
  payoutRequests,
  userRiskFlags,
  users,
} from '../db/schema.ts';
import { evaluateUserForPayout } from '../fraud/riskRules.ts';
import {
  completeLockedPayout,
  lockPointsForPayout,
  releaseLockedPayout,
  type LedgerTransaction,
} from '../rewards/ledger.ts';

export const validatePayoutAmount = (
  amount: number,
  available: number,
  minimum: number,
) => {
  if (!Number.isInteger(amount))
    return 'Amount must be a whole number of points';
  if (amount < minimum) {
    return `Minimum cashout is ${minimum.toLocaleString('en-US')} points`;
  }
  if (amount > available) return 'Insufficient available points';
  return null;
};

export const getPayoutRequestErrorCode = (error: unknown) => {
  if (!(error instanceof Error)) return 'request_failed';
  if (error.message === 'Insufficient available points') {
    return 'insufficient_points';
  }
  if (error.message.includes('Payout blocked')) return 'account_review';
  if (
    error.message.includes('whole number') ||
    error.message.includes('Minimum cashout')
  ) {
    return 'invalid_amount';
  }
  return 'request_failed';
};

export async function requestPayout(input: {
  userId: string;
  amountPoints: number;
  method: 'paypal' | 'gift_card_manual';
  destination: string;
  requestedIp?: string;
}) {
  if (!Number.isInteger(input.amountPoints)) {
    throw new Error('Amount must be a whole number of points');
  }
  if (input.amountPoints < rewardsConfig.minimumCashoutPoints) {
    throw new Error(
      `Minimum cashout is ${rewardsConfig.minimumCashoutPoints.toLocaleString('en-US')} points`,
    );
  }

  const risk = await evaluateUserForPayout(input.userId, input.destination);
  if (risk.block) throw new Error('Payout blocked pending account review');

  const payoutId = randomUUID();
  return getDb().transaction(async (tx) => {
    const [payout] = await tx
      .insert(payoutRequests)
      .values({
        id: payoutId,
        userId: input.userId,
        amountPoints: input.amountPoints,
        amountUsd: (input.amountPoints / rewardsConfig.pointsPerUsd).toFixed(2),
        method: input.method,
        destination: input.destination,
        status: risk.manualReview ? 'manual_review' : 'pending',
        requestedIp: input.requestedIp,
      })
      .returning();
    if (!payout) throw new Error('Could not create payout request');

    if (risk.manualReview) {
      await tx.insert(userRiskFlags).values(
        risk.reasons.map((reason) => ({
          userId: input.userId,
          flag: 'payout_manual_review',
          severity: 'medium',
          reason,
          rawPayload: { payoutId },
        })),
      );
    }

    await lockPointsForPayout(
      { userId: input.userId, payoutId, points: input.amountPoints },
      tx,
    );
    return payout;
  });
}

async function getLockedPayout(tx: LedgerTransaction, payoutId: string) {
  await tx.execute(
    sql`select ${payoutRequests.id} from ${payoutRequests} where ${payoutRequests.id} = ${payoutId} for update`,
  );
  const [payout] = await tx
    .select()
    .from(payoutRequests)
    .where(eq(payoutRequests.id, payoutId))
    .limit(1);
  if (!payout) throw new Error('Payout request not found');
  return payout;
}

const writeAuditLog = (
  tx: LedgerTransaction,
  input: {
    adminUserId: string;
    action: string;
    payoutId: string;
    before: unknown;
    after: unknown;
    note?: string;
  },
) =>
  tx.insert(adminAuditLogs).values({
    adminUserId: input.adminUserId,
    action: input.action,
    targetType: 'payout_request',
    targetId: input.payoutId,
    before: input.before,
    after: input.after,
    note: input.note,
  });

export const approvePayout = (payoutId: string, adminUserId: string) =>
  getDb().transaction(async (tx) => {
    const payout = await getLockedPayout(tx, payoutId);
    if (!['pending', 'manual_review'].includes(payout.status)) {
      throw new Error('Payout is not pending review');
    }
    const after = { ...payout, status: 'approved', approvedAt: new Date() };
    await tx
      .update(payoutRequests)
      .set({
        status: 'approved',
        approvedAt: after.approvedAt,
        processedByUserId: adminUserId,
      })
      .where(eq(payoutRequests.id, payoutId));
    await tx
      .update(users)
      .set({ payoutEmail: payout.destination, updatedAt: new Date() })
      .where(eq(users.id, payout.userId));
    await writeAuditLog(tx, {
      adminUserId,
      action: 'payout.approve',
      payoutId,
      before: payout,
      after,
    });
  });

export const rejectPayout = (
  payoutId: string,
  adminUserId: string,
  note: string,
) =>
  getDb().transaction(async (tx) => {
    const payout = await getLockedPayout(tx, payoutId);
    if (!['pending', 'manual_review', 'approved'].includes(payout.status))
      throw new Error('Payout cannot be rejected');
    await releaseLockedPayout(
      { userId: payout.userId, payoutId, points: payout.amountPoints },
      tx,
    );
    const after = {
      ...payout,
      status: 'rejected',
      rejectedAt: new Date(),
      adminNote: note,
    };
    await tx
      .update(payoutRequests)
      .set({
        status: 'rejected',
        rejectedAt: after.rejectedAt,
        adminNote: note,
        processedByUserId: adminUserId,
      })
      .where(eq(payoutRequests.id, payoutId));
    await writeAuditLog(tx, {
      adminUserId,
      action: 'payout.reject',
      payoutId,
      before: payout,
      after,
      note,
    });
  });

export const markPayoutPaid = (payoutId: string, adminUserId: string) =>
  getDb().transaction(async (tx) => {
    const payout = await getLockedPayout(tx, payoutId);
    if (payout.status !== 'approved')
      throw new Error('Payout must be approved first');
    await completeLockedPayout(
      { userId: payout.userId, payoutId, points: payout.amountPoints },
      tx,
    );
    const after = { ...payout, status: 'paid', paidAt: new Date() };
    await tx
      .update(payoutRequests)
      .set({
        status: 'paid',
        paidAt: after.paidAt,
        processedByUserId: adminUserId,
      })
      .where(eq(payoutRequests.id, payoutId));
    await writeAuditLog(tx, {
      adminUserId,
      action: 'payout.paid',
      payoutId,
      before: payout,
      after,
    });
  });
