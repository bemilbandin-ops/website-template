import { and, eq, sql } from 'drizzle-orm';

import { getDb } from '../db/client.ts';
import {
  providerEvents,
  rewardTransactions,
  userRiskFlags,
  users,
} from '../db/schema.ts';
import {
  applyChargeback,
  confirmReward,
  creditPendingReward,
  rejectReward,
} from '../rewards/ledger.ts';
import type {
  NormalizedProviderEvent,
  ProviderCallbackVerification,
} from './provider.types.ts';

export type CallbackAction =
  | 'credit_pending'
  | 'credit_confirmed'
  | 'confirm'
  | 'reject'
  | 'chargeback'
  | 'duplicate';

const sensitiveCallbackKey =
  /hash|verifier|token|secret|key|signature|authorization|password/i;

export const redactCallbackPayload = (payload: Record<string, string>) =>
  Object.fromEntries(
    Object.entries(payload).map(([key, value]) => [
      key,
      sensitiveCallbackKey.test(key) ? '[REDACTED]' : value,
    ]),
  );

export const redactCallbackUrl = (rawUrl: string) => {
  const url = new URL(rawUrl);
  url.search = '';
  url.hash = '';
  return url.toString().replace(/\/$/, url.pathname === '/' ? '/' : '');
};

export const decideCallbackAction = (
  existingStatus: string | null,
  incomingStatus: string,
): CallbackAction => {
  if (!existingStatus) {
    if (incomingStatus === 'pending') return 'credit_pending';
    if (incomingStatus === 'confirmed') return 'credit_confirmed';
    if (incomingStatus === 'chargeback') return 'chargeback';
    return 'duplicate';
  }
  if (existingStatus === 'pending' && incomingStatus === 'confirmed')
    return 'confirm';
  if (existingStatus === 'pending' && incomingStatus === 'rejected')
    return 'reject';
  if (existingStatus === 'confirmed' && incomingStatus === 'chargeback')
    return 'chargeback';
  return 'duplicate';
};

export async function processProviderCallback(input: {
  request: Request;
  verification: ProviderCallbackVerification;
  event: NormalizedProviderEvent;
}) {
  const { event, verification } = input;
  const db = getDb();
  const userId =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      event.userId,
    )
      ? event.userId
      : null;
  const rawPayload = redactCallbackPayload(event.rawPayload);
  const storedEvent = {
    provider: event.provider,
    userId,
    eventType: event.eventType,
    signatureValid: verification.signatureValid,
    ipAllowed: verification.ipAllowed,
    rawUrl: redactCallbackUrl(input.request.url),
    rawPayload,
  };

  if (!verification.signatureValid || !verification.ipAllowed) {
    await db.insert(providerEvents).values({
      ...storedEvent,
      providerEventId: null,
      providerTxId: null,
      status: 'rejected',
      processingError: verification.rejectionReason,
    });
    return {
      ok: false as const,
      status: 'rejected' as const,
      reason: verification.rejectionReason ?? 'Invalid callback',
    };
  }

  try {
    return await db.transaction(async (tx) => {
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`${event.provider}:${event.providerTxId}`}, 0))`,
      );

      let providerEvent;
      if (event.providerEventId) {
        [providerEvent] = await tx
          .select()
          .from(providerEvents)
          .where(
            and(
              eq(providerEvents.provider, event.provider),
              eq(providerEvents.providerEventId, event.providerEventId),
              eq(providerEvents.signatureValid, true),
              eq(providerEvents.ipAllowed, true),
            ),
          )
          .limit(1);
        if (providerEvent?.processed) {
          return { ok: true as const, status: 'duplicate' as const };
        }
      }

      if (providerEvent) {
        [providerEvent] = await tx
          .update(providerEvents)
          .set({
            ...storedEvent,
            providerEventId: event.providerEventId,
            providerTxId: event.providerTxId,
            status: 'received',
            processed: false,
            processedAt: null,
            processingError: null,
          })
          .where(eq(providerEvents.id, providerEvent.id))
          .returning();
      } else {
        [providerEvent] = await tx
          .insert(providerEvents)
          .values({
            ...storedEvent,
            providerEventId: event.providerEventId,
            providerTxId: event.providerTxId,
            status: 'received',
          })
          .onConflictDoNothing()
          .returning();
      }
      if (!providerEvent) {
        return { ok: true as const, status: 'duplicate' as const };
      }

      if (!userId) {
        await tx
          .update(providerEvents)
          .set({ status: 'failed', processingError: 'Invalid user ID' })
          .where(eq(providerEvents.id, providerEvent.id));
        return {
          ok: false as const,
          status: 'failed' as const,
          reason: 'Invalid user ID',
        };
      }

      const [user] = await tx
        .select()
        .from(users)
        .where(eq(users.id, userId))
        .limit(1);
      if (!user || user.isBanned) {
        const reason = user?.isBanned ? 'User is banned' : 'User not found';
        await tx
          .update(providerEvents)
          .set({
            status: user ? 'rejected' : 'failed',
            processingError: reason,
            processed: Boolean(user),
            processedAt: user ? new Date() : null,
          })
          .where(eq(providerEvents.id, providerEvent.id));
        return {
          ok: false as const,
          status: user ? ('rejected' as const) : ('failed' as const),
          reason,
        };
      }

      if (event.eventType === 'ban') {
        await tx
          .update(users)
          .set({
            isBanned: true,
            banReason: 'Provider fraud ban',
            updatedAt: new Date(),
          })
          .where(eq(users.id, userId));
        await tx.insert(userRiskFlags).values({
          userId,
          flag: 'provider_ban',
          severity: 'high',
          reason: `${event.provider} reported a user ban`,
          rawPayload,
        });
        await tx
          .update(providerEvents)
          .set({
            status: 'processed',
            processed: true,
            processedAt: new Date(),
          })
          .where(eq(providerEvents.id, providerEvent.id));
        return { ok: true as const, status: 'processed' as const };
      }

      const [existing] = await tx
        .select({
          id: rewardTransactions.id,
          status: rewardTransactions.status,
        })
        .from(rewardTransactions)
        .where(
          and(
            eq(rewardTransactions.provider, event.provider),
            eq(rewardTransactions.providerTxId, event.providerTxId),
          ),
        )
        .limit(1);
      const action = decideCallbackAction(
        existing?.status ?? null,
        event.status,
      );

      if (action === 'credit_pending' || action === 'credit_confirmed') {
        const transaction = await creditPendingReward(
          {
            userId,
            provider: event.provider,
            providerTxId: event.providerTxId,
            providerEventId: providerEvent.id,
            type: event.eventType === 'survey' ? 'survey' : 'offer',
            points: event.points,
            payoutUsd: event.payoutUsd ?? undefined,
            offerId: event.offerId ?? undefined,
            offerName: event.offerName ?? undefined,
            taskId: event.taskId ?? undefined,
            taskName: event.taskName ?? undefined,
            rawPayload,
          },
          tx,
        );
        if (action === 'credit_confirmed') {
          await confirmReward(transaction.id, tx);
        }
      } else if (action === 'confirm' && existing) {
        await confirmReward(existing.id, tx);
      } else if (action === 'reject' && existing) {
        await rejectReward(
          existing.id,
          `${event.provider} rejected reward ${event.providerTxId}`,
          tx,
        );
      } else if (action === 'chargeback') {
        await applyChargeback(
          {
            userId,
            provider: event.provider,
            providerTxId: `${event.providerTxId}:chargeback`,
            points: event.points,
            rawPayload,
          },
          tx,
        );
      }

      await tx
        .update(providerEvents)
        .set({
          status: action === 'duplicate' ? 'duplicate' : 'processed',
          processed: true,
          processedAt: new Date(),
        })
        .where(eq(providerEvents.id, providerEvent.id));
      return {
        ok: true as const,
        status:
          action === 'duplicate'
            ? ('duplicate' as const)
            : ('processed' as const),
      };
    });
  } catch (error) {
    const reason =
      error instanceof Error ? error.message : 'Callback processing failed';
    await db.insert(providerEvents).values({
      ...storedEvent,
      providerEventId: null,
      providerTxId: null,
      status: 'failed',
      processingError: reason,
    });
    return { ok: false as const, status: 'failed' as const, reason };
  }
}
