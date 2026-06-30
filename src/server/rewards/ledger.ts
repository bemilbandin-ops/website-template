import { eq, sql } from 'drizzle-orm';

import { rewardsConfig } from '../../config/rewards.config.ts';
import { getDb, type Database } from '../db/client.ts';
import {
  adminAuditLogs,
  rewardAccounts,
  rewardTransactions,
  userRiskFlags,
} from '../db/schema.ts';
import type {
  AdminAdjustmentInput,
  ChargebackInput,
  CreditRewardInput,
  LockPayoutInput,
} from './rewards.types.ts';

export type Balance = {
  available: number;
  pending: number;
  lifetime: number;
  locked: number;
};

export type BalanceTransition =
  | {
      type:
        | 'pending_credit'
        | 'confirm'
        | 'reject'
        | 'payout_lock'
        | 'payout_release'
        | 'payout_paid';
      points: number;
    }
  | { type: 'chargeback'; points: number; allowNegative: boolean }
  | { type: 'adjust'; points: number };

export const transitionBalance = (
  balance: Balance,
  transition: BalanceTransition,
): Balance => {
  if (
    !Number.isInteger(transition.points) ||
    (transition.type === 'adjust'
      ? transition.points === 0
      : transition.points <= 0)
  ) {
    throw new Error('Points must be a nonzero integer');
  }

  switch (transition.type) {
    case 'pending_credit':
      return { ...balance, pending: balance.pending + transition.points };
    case 'confirm':
      if (balance.pending < transition.points) {
        throw new Error('Insufficient pending points');
      }
      return {
        ...balance,
        pending: balance.pending - transition.points,
        available: balance.available + transition.points,
        lifetime: balance.lifetime + transition.points,
      };
    case 'reject':
      if (balance.pending < transition.points) {
        throw new Error('Insufficient pending points');
      }
      return { ...balance, pending: balance.pending - transition.points };
    case 'chargeback': {
      const available = balance.available - transition.points;
      if (available < 0 && !transition.allowNegative) {
        throw new Error('Negative balances are disabled');
      }
      return { ...balance, available };
    }
    case 'payout_lock':
      if (balance.available < transition.points) {
        throw new Error('Insufficient available points');
      }
      return {
        ...balance,
        available: balance.available - transition.points,
        locked: balance.locked + transition.points,
      };
    case 'payout_release':
      if (balance.locked < transition.points) {
        throw new Error('Insufficient locked points');
      }
      return {
        ...balance,
        available: balance.available + transition.points,
        locked: balance.locked - transition.points,
      };
    case 'payout_paid':
      if (balance.locked < transition.points) {
        throw new Error('Insufficient locked points');
      }
      return { ...balance, locked: balance.locked - transition.points };
    case 'adjust':
      return { ...balance, available: balance.available + transition.points };
  }
};

export type LedgerTransaction = Parameters<
  Parameters<Database['transaction']>[0]
>[0];

async function changeBalance(
  tx: LedgerTransaction,
  userId: string,
  transition: BalanceTransition,
) {
  await tx.execute(
    sql`select ${rewardAccounts.userId} from ${rewardAccounts} where ${rewardAccounts.userId} = ${userId} for update`,
  );
  const [account] = await tx
    .select()
    .from(rewardAccounts)
    .where(eq(rewardAccounts.userId, userId))
    .limit(1);
  if (!account) throw new Error('Reward account not found');

  const next = transitionBalance(
    {
      available: account.availablePoints,
      pending: account.pendingPoints,
      lifetime: account.lifetimePoints,
      locked: account.lockedPoints,
    },
    transition,
  );

  await tx
    .update(rewardAccounts)
    .set({
      availablePoints: next.available,
      pendingPoints: next.pending,
      lifetimePoints: next.lifetime,
      lockedPoints: next.locked,
      updatedAt: new Date(),
    })
    .where(eq(rewardAccounts.userId, userId));

  return next;
}

const creditPending = async (
  tx: LedgerTransaction,
  input: CreditRewardInput,
) => {
  const [transaction] = await tx
    .insert(rewardTransactions)
    .values({
      userId: input.userId,
      provider: input.provider,
      providerTxId: input.providerTxId,
      providerEventId: input.providerEventId,
      type: input.type,
      status: 'pending',
      points: input.points,
      payoutUsd: input.payoutUsd,
      offerId: input.offerId,
      offerName: input.offerName,
      taskId: input.taskId,
      taskName: input.taskName,
      rawPayload: input.rawPayload,
    })
    .returning();
  if (!transaction) throw new Error('Could not create reward transaction');

  await changeBalance(tx, input.userId, {
    type: 'pending_credit',
    points: input.points,
  });
  return transaction;
};

export const creditPendingReward = (
  input: CreditRewardInput,
  tx?: LedgerTransaction,
) =>
  tx
    ? creditPending(tx, input)
    : getDb().transaction((dbTx) => creditPending(dbTx, input));

const confirm = async (tx: LedgerTransaction, transactionId: string) => {
  await tx.execute(
    sql`select ${rewardTransactions.id} from ${rewardTransactions} where ${rewardTransactions.id} = ${transactionId} for update`,
  );
  const [transaction] = await tx
    .select()
    .from(rewardTransactions)
    .where(eq(rewardTransactions.id, transactionId))
    .limit(1);
  if (!transaction) throw new Error('Reward transaction not found');
  if (transaction.status === 'confirmed') return;
  if (transaction.status !== 'pending')
    throw new Error('Reward is not pending');

  await changeBalance(tx, transaction.userId, {
    type: 'confirm',
    points: transaction.points,
  });
  await tx
    .update(rewardTransactions)
    .set({ status: 'confirmed', confirmedAt: new Date() })
    .where(eq(rewardTransactions.id, transactionId));
};

export const confirmReward = (transactionId: string, tx?: LedgerTransaction) =>
  tx
    ? confirm(tx, transactionId)
    : getDb().transaction((dbTx) => confirm(dbTx, transactionId));

export function rejectReward(
  transactionId: string,
  reason: string,
  tx: LedgerTransaction | undefined = undefined,
) {
  if (!reason.trim()) throw new Error('Rejection reason is required');
  const reject = async (dbTx: LedgerTransaction) => {
    await dbTx.execute(
      sql`select ${rewardTransactions.id} from ${rewardTransactions} where ${rewardTransactions.id} = ${transactionId} for update`,
    );
    const [transaction] = await dbTx
      .select()
      .from(rewardTransactions)
      .where(eq(rewardTransactions.id, transactionId))
      .limit(1);
    if (!transaction) throw new Error('Reward transaction not found');
    if (transaction.status === 'rejected') return;
    if (transaction.status !== 'pending')
      throw new Error('Reward is not pending');

    await changeBalance(dbTx, transaction.userId, {
      type: 'reject',
      points: transaction.points,
    });
    const rawPayload =
      transaction.rawPayload &&
      typeof transaction.rawPayload === 'object' &&
      !Array.isArray(transaction.rawPayload)
        ? transaction.rawPayload
        : {};
    await dbTx
      .update(rewardTransactions)
      .set({
        status: 'rejected',
        rejectedAt: new Date(),
        rawPayload: { ...rawPayload, rejectionReason: reason },
      })
      .where(eq(rewardTransactions.id, transactionId));
  };
  return tx ? reject(tx) : getDb().transaction(reject);
}

export async function applyChargeback(
  input: ChargebackInput,
  tx?: LedgerTransaction,
) {
  const apply = async (dbTx: LedgerTransaction) => {
    let balance: Balance;
    try {
      balance = await changeBalance(dbTx, input.userId, {
        type: 'chargeback',
        points: input.points,
        allowNegative: rewardsConfig.allowNegativeBalances,
      });
    } catch (error) {
      if (
        error instanceof Error &&
        error.message === 'Negative balances are disabled'
      ) {
        await dbTx.insert(userRiskFlags).values({
          userId: input.userId,
          flag: 'chargeback_exceeds_balance',
          severity: 'high',
          reason: `Chargeback of ${input.points} points exceeds the available balance`,
          rawPayload: input.rawPayload,
        });
        return null;
      }
      throw error;
    }

    const [transaction] = await dbTx
      .insert(rewardTransactions)
      .values({
        userId: input.userId,
        provider: input.provider,
        providerTxId: input.providerTxId,
        type: 'chargeback',
        status: 'chargeback',
        points: -input.points,
        rawPayload: input.rawPayload,
      })
      .returning();
    if (!transaction) throw new Error('Could not create chargeback');
    if (balance.available < 0) {
      await dbTx.insert(userRiskFlags).values({
        userId: input.userId,
        flag: 'negative_balance',
        severity: 'high',
        reason: `Chargeback reduced balance to ${balance.available} points`,
      });
    }
    return transaction;
  };
  const transaction = tx
    ? await apply(tx)
    : await getDb().transaction((dbTx) => apply(dbTx));
  if (!transaction) {
    throw new Error(
      'Chargeback exceeds available balance and requires manual review',
    );
  }
  return transaction;
}

const lockPoints = async (tx: LedgerTransaction, input: LockPayoutInput) => {
  await changeBalance(tx, input.userId, {
    type: 'payout_lock',
    points: input.points,
  });
  await tx.insert(rewardTransactions).values({
    userId: input.userId,
    provider: 'internal',
    providerTxId: `payout-lock:${input.payoutId}`,
    type: 'payout_lock',
    status: 'confirmed',
    points: -input.points,
    confirmedAt: new Date(),
  });
};

export const lockPointsForPayout = (
  input: LockPayoutInput,
  tx?: LedgerTransaction,
) =>
  tx
    ? lockPoints(tx, input)
    : getDb().transaction((dbTx) => lockPoints(dbTx, input));

const releasePoints = async (tx: LedgerTransaction, input: LockPayoutInput) => {
  await changeBalance(tx, input.userId, {
    type: 'payout_release',
    points: input.points,
  });
  await tx.insert(rewardTransactions).values({
    userId: input.userId,
    provider: 'internal',
    providerTxId: `payout-release:${input.payoutId}`,
    type: 'payout_release',
    status: 'confirmed',
    points: input.points,
    confirmedAt: new Date(),
  });
};

export const releaseLockedPayout = (
  input: LockPayoutInput,
  tx?: LedgerTransaction,
) =>
  tx
    ? releasePoints(tx, input)
    : getDb().transaction((dbTx) => releasePoints(dbTx, input));

export const completeLockedPayout = (
  input: LockPayoutInput,
  tx?: LedgerTransaction,
) => {
  const complete = (dbTx: LedgerTransaction) =>
    changeBalance(dbTx, input.userId, {
      type: 'payout_paid',
      points: input.points,
    });
  return tx ? complete(tx) : getDb().transaction(complete);
};

export async function adminAdjustBalance(input: AdminAdjustmentInput) {
  return getDb().transaction(async (tx) => {
    const afterBalance = await changeBalance(tx, input.userId, {
      type: 'adjust',
      points: input.points,
    });
    await tx.insert(rewardTransactions).values({
      userId: input.userId,
      provider: 'admin',
      providerTxId: `adjustment:${input.adjustmentId}`,
      type: 'adjustment',
      status: 'confirmed',
      points: input.points,
      rawPayload: { note: input.note },
      confirmedAt: new Date(),
    });
    await tx.insert(adminAuditLogs).values({
      adminUserId: input.adminUserId,
      action: 'balance.adjust',
      targetType: 'user',
      targetId: input.userId,
      before: { availablePoints: afterBalance.available - input.points },
      after: { availablePoints: afterBalance.available },
      note: input.note,
    });
  });
}
