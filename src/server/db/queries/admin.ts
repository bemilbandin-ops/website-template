import { count, desc, eq, gte, ilike, sum } from 'drizzle-orm';

import { getDb } from '../client';
import {
  adminAuditLogs,
  payoutRequests,
  providerEvents,
  rewardAccounts,
  rewardTransactions,
  userRiskFlags,
  users,
} from '../schema';

export async function getAdminStats() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const [
    totalUsers,
    newUsers,
    pendingPayouts,
    eventsToday,
    failedEvents,
    rewardsToday,
  ] = await Promise.all([
    getDb().select({ value: count() }).from(users),
    getDb()
      .select({ value: count() })
      .from(users)
      .where(gte(users.createdAt, today)),
    getDb()
      .select({ count: count(), value: sum(payoutRequests.amountUsd) })
      .from(payoutRequests)
      .where(eq(payoutRequests.status, 'pending')),
    getDb()
      .select({ value: count() })
      .from(providerEvents)
      .where(gte(providerEvents.createdAt, today)),
    getDb()
      .select({ value: count() })
      .from(providerEvents)
      .where(eq(providerEvents.status, 'failed')),
    getDb()
      .select({ value: sum(rewardTransactions.points) })
      .from(rewardTransactions)
      .where(gte(rewardTransactions.confirmedAt, today)),
  ]);
  return {
    totalUsers: totalUsers[0]?.value ?? 0,
    newUsersToday: newUsers[0]?.value ?? 0,
    pendingPayouts: pendingPayouts[0]?.count ?? 0,
    pendingPayoutUsd: pendingPayouts[0]?.value ?? '0',
    providerEventsToday: eventsToday[0]?.value ?? 0,
    failedEvents: failedEvents[0]?.value ?? 0,
    rewardsToday: Number(rewardsToday[0]?.value ?? 0),
  };
}

export const getAdminUsers = (search = '') => {
  const query = getDb()
    .select({
      id: users.id,
      email: users.email,
      username: users.username,
      country: users.country,
      isBanned: users.isBanned,
      createdAt: users.createdAt,
      availablePoints: rewardAccounts.availablePoints,
      pendingPoints: rewardAccounts.pendingPoints,
      lifetimePoints: rewardAccounts.lifetimePoints,
    })
    .from(users)
    .innerJoin(rewardAccounts, eq(users.id, rewardAccounts.userId));
  return (search ? query.where(ilike(users.email, `%${search}%`)) : query)
    .orderBy(desc(users.createdAt))
    .limit(100);
};

export async function getAdminUserDetail(userId: string) {
  const [userRows, transactions, payouts, events, risks] = await Promise.all([
    getDb()
      .select()
      .from(users)
      .innerJoin(rewardAccounts, eq(users.id, rewardAccounts.userId))
      .where(eq(users.id, userId))
      .limit(1),
    getDb()
      .select()
      .from(rewardTransactions)
      .where(eq(rewardTransactions.userId, userId))
      .orderBy(desc(rewardTransactions.createdAt))
      .limit(20),
    getDb()
      .select()
      .from(payoutRequests)
      .where(eq(payoutRequests.userId, userId))
      .orderBy(desc(payoutRequests.createdAt))
      .limit(20),
    getDb()
      .select()
      .from(providerEvents)
      .where(eq(providerEvents.userId, userId))
      .orderBy(desc(providerEvents.createdAt))
      .limit(20),
    getDb()
      .select()
      .from(userRiskFlags)
      .where(eq(userRiskFlags.userId, userId))
      .orderBy(desc(userRiskFlags.createdAt)),
  ]);
  return { user: userRows[0] ?? null, transactions, payouts, events, risks };
}

export const getAdminTransactions = () =>
  getDb()
    .select({
      id: rewardTransactions.id,
      email: users.email,
      provider: rewardTransactions.provider,
      type: rewardTransactions.type,
      status: rewardTransactions.status,
      points: rewardTransactions.points,
      createdAt: rewardTransactions.createdAt,
    })
    .from(rewardTransactions)
    .innerJoin(users, eq(rewardTransactions.userId, users.id))
    .orderBy(desc(rewardTransactions.createdAt))
    .limit(200);

export const getAuditLogs = () =>
  getDb()
    .select({
      id: adminAuditLogs.id,
      adminEmail: users.email,
      action: adminAuditLogs.action,
      targetType: adminAuditLogs.targetType,
      targetId: adminAuditLogs.targetId,
      note: adminAuditLogs.note,
      createdAt: adminAuditLogs.createdAt,
    })
    .from(adminAuditLogs)
    .innerJoin(users, eq(adminAuditLogs.adminUserId, users.id))
    .orderBy(desc(adminAuditLogs.createdAt))
    .limit(200);
