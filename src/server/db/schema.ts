import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

export const users = pgTable(
  'users',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    email: text('email').notNull(),
    passwordHash: text('password_hash').notNull(),
    username: text('username'),
    displayName: text('display_name'),
    country: text('country'),
    payoutEmail: text('payout_email'),
    referralCode: text('referral_code').notNull(),
    referredByUserId: uuid('referred_by_user_id'),
    isEmailVerified: boolean('is_email_verified').notNull().default(false),
    isAdmin: boolean('is_admin').notNull().default(false),
    isBanned: boolean('is_banned').notNull().default(false),
    banReason: text('ban_reason'),
    kycStatus: text('kyc_status').notNull().default('not_required'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    lastLoginAt: timestamp('last_login_at', { withTimezone: true }),
  },
  (table) => [
    uniqueIndex('users_email_unique').on(table.email),
    uniqueIndex('users_username_unique').on(table.username),
    uniqueIndex('users_referral_code_unique').on(table.referralCode),
    index('users_is_admin_idx').on(table.isAdmin),
    index('users_is_banned_idx').on(table.isBanned),
    check(
      'users_kyc_status_check',
      sql`${table.kycStatus} in ('not_required', 'pending', 'verified', 'rejected')`,
    ),
  ],
);

export const sessions = pgTable(
  'sessions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    sessionTokenHash: text('session_token_hash').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    ipAddress: text('ip_address'),
    userAgent: text('user_agent'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex('sessions_token_hash_unique').on(table.sessionTokenHash),
    index('sessions_user_id_idx').on(table.userId),
    index('sessions_expires_at_idx').on(table.expiresAt),
  ],
);

export const rateLimits = pgTable(
  'rate_limits',
  {
    key: text('key').primaryKey(),
    count: integer('count').notNull().default(1),
    resetsAt: timestamp('resets_at', { withTimezone: true }).notNull(),
  },
  (table) => [index('rate_limits_resets_at_idx').on(table.resetsAt)],
);

export const rewardAccounts = pgTable(
  'reward_accounts',
  {
    userId: uuid('user_id')
      .primaryKey()
      .references(() => users.id, { onDelete: 'cascade' }),
    availablePoints: integer('available_points').notNull().default(0),
    pendingPoints: integer('pending_points').notNull().default(0),
    lifetimePoints: integer('lifetime_points').notNull().default(0),
    lockedPoints: integer('locked_points').notNull().default(0),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check(
      'reward_accounts_nonnegative_check',
      sql`${table.pendingPoints} >= 0 and ${table.lifetimePoints} >= 0 and ${table.lockedPoints} >= 0`,
    ),
  ],
);

export const providerEvents = pgTable(
  'provider_events',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    provider: text('provider').notNull(),
    providerEventId: text('provider_event_id'),
    providerTxId: text('provider_tx_id'),
    userId: uuid('user_id').references(() => users.id, {
      onDelete: 'set null',
    }),
    eventType: text('event_type'),
    status: text('status').notNull(),
    signatureValid: boolean('signature_valid').notNull().default(false),
    ipAllowed: boolean('ip_allowed').notNull().default(false),
    processed: boolean('processed').notNull().default(false),
    processingError: text('processing_error'),
    rawUrl: text('raw_url'),
    rawPayload: jsonb('raw_payload'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    processedAt: timestamp('processed_at', { withTimezone: true }),
  },
  (table) => [
    uniqueIndex('provider_events_event_unique')
      .on(table.provider, table.providerEventId)
      .where(sql`${table.providerEventId} is not null`),
    index('provider_events_tx_idx').on(table.provider, table.providerTxId),
    index('provider_events_user_idx').on(table.userId),
    index('provider_events_status_idx').on(table.status),
    check(
      'provider_events_provider_check',
      sql`${table.provider} in ('adgem', 'bitlabs')`,
    ),
    check(
      'provider_events_event_type_check',
      sql`${table.eventType} is null or ${table.eventType} in ('offer', 'survey', 'chargeback', 'ban', 'unknown')`,
    ),
    check(
      'provider_events_status_check',
      sql`${table.status} in ('received', 'rejected', 'failed', 'processed', 'duplicate')`,
    ),
  ],
);

export const rewardTransactions = pgTable(
  'reward_transactions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    provider: text('provider').notNull(),
    providerTxId: text('provider_tx_id').notNull(),
    providerEventId: uuid('provider_event_id').references(
      () => providerEvents.id,
      { onDelete: 'set null' },
    ),
    type: text('type').notNull(),
    status: text('status').notNull(),
    points: integer('points').notNull(),
    payoutUsd: numeric('payout_usd', { precision: 12, scale: 4 }),
    offerId: text('offer_id'),
    offerName: text('offer_name'),
    taskId: text('task_id'),
    taskName: text('task_name'),
    rawPayload: jsonb('raw_payload'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    confirmedAt: timestamp('confirmed_at', { withTimezone: true }),
    rejectedAt: timestamp('rejected_at', { withTimezone: true }),
  },
  (table) => [
    uniqueIndex('reward_transactions_provider_tx_unique').on(
      table.provider,
      table.providerTxId,
    ),
    index('reward_transactions_user_idx').on(table.userId),
    index('reward_transactions_status_idx').on(table.status),
    index('reward_transactions_created_at_idx').on(table.createdAt),
    check(
      'reward_transactions_provider_check',
      sql`${table.provider} in ('adgem', 'bitlabs', 'internal', 'admin')`,
    ),
    check(
      'reward_transactions_type_check',
      sql`${table.type} in ('offer', 'survey', 'bonus', 'chargeback', 'payout_lock', 'payout_release', 'adjustment')`,
    ),
    check(
      'reward_transactions_status_check',
      sql`${table.status} in ('pending', 'confirmed', 'rejected', 'chargeback')`,
    ),
    check(
      'reward_transactions_points_check',
      sql`(
        ${table.type} in ('offer', 'survey', 'bonus', 'payout_release') and ${table.points} > 0
      ) or (
        ${table.type} in ('chargeback', 'payout_lock') and ${table.points} < 0
      ) or (
        ${table.type} = 'adjustment' and ${table.points} <> 0
      )`,
    ),
  ],
);

export const payoutRequests = pgTable(
  'payout_requests',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    amountPoints: integer('amount_points').notNull(),
    amountUsd: numeric('amount_usd', { precision: 12, scale: 2 }).notNull(),
    method: text('method').notNull(),
    destination: text('destination').notNull(),
    status: text('status').notNull(),
    adminNote: text('admin_note'),
    requestedIp: text('requested_ip'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    approvedAt: timestamp('approved_at', { withTimezone: true }),
    rejectedAt: timestamp('rejected_at', { withTimezone: true }),
    paidAt: timestamp('paid_at', { withTimezone: true }),
    processedByUserId: uuid('processed_by_user_id').references(() => users.id),
  },
  (table) => [
    index('payout_requests_user_idx').on(table.userId),
    index('payout_requests_status_idx').on(table.status),
    check(
      'payout_requests_method_check',
      sql`${table.method} in ('paypal', 'gift_card_manual')`,
    ),
    check(
      'payout_requests_status_check',
      sql`${table.status} in ('pending', 'manual_review', 'approved', 'rejected', 'paid')`,
    ),
    check(
      'payout_requests_amount_check',
      sql`${table.amountPoints} > 0 and ${table.amountUsd} > 0`,
    ),
  ],
);

export const adminAuditLogs = pgTable(
  'admin_audit_logs',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    adminUserId: uuid('admin_user_id')
      .notNull()
      .references(() => users.id),
    action: text('action').notNull(),
    targetType: text('target_type').notNull(),
    targetId: text('target_id').notNull(),
    before: jsonb('before'),
    after: jsonb('after'),
    note: text('note'),
    ipAddress: text('ip_address'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index('admin_audit_logs_admin_idx').on(table.adminUserId)],
);

export const userRiskFlags = pgTable(
  'user_risk_flags',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    flag: text('flag').notNull(),
    severity: text('severity').notNull(),
    reason: text('reason'),
    rawPayload: jsonb('raw_payload'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    resolvedAt: timestamp('resolved_at', { withTimezone: true }),
  },
  (table) => [
    index('user_risk_flags_user_idx').on(table.userId),
    check(
      'user_risk_flags_flag_check',
      sql`${table.flag} in ('provider_ban', 'chargeback_exceeds_balance', 'negative_balance', 'payout_manual_review')`,
    ),
    check(
      'user_risk_flags_severity_check',
      sql`${table.severity} in ('low', 'medium', 'high')`,
    ),
  ],
);

export const offerwallLaunches = pgTable(
  'offerwall_launches',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    provider: text('provider').notNull(),
    surface: text('surface').notNull(),
    ipAddress: text('ip_address'),
    userAgent: text('user_agent'),
    country: text('country'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index('offerwall_launches_user_idx').on(table.userId),
    index('offerwall_launches_created_at_idx').on(table.createdAt),
  ],
);
