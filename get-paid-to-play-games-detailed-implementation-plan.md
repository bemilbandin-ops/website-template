# Detailed implementation plan — get-paid-to-play-games MVP

## 0. Goal

Build a full first-iteration rewards website using the existing `website-template` repo as the base.

The MVP must support:

- user accounts
- login/logout/session handling
- rewards dashboard
- offerwall iframe integration
- survey integration
- provider callback/postback handling
- duplicate-safe rewards ledger
- pending and confirmed balances
- manual payout requests
- admin payout queue
- provider event logs
- basic fraud controls
- clean modular structure that AI agents can modify safely

The build should keep the template’s strengths:

- Astro + Tailwind
- TypeScript-first
- centralized config
- centralized content
- feature flags
- mostly server-rendered/static pages
- no React unless absolutely necessary

Official docs to keep open during implementation:

- Astro endpoints: https://docs.astro.build/en/guides/endpoints/
- Astro on-demand rendering: https://docs.astro.build/en/guides/on-demand-rendering/
- BitLabs iframe integration: https://developer.bitlabs.ai/docs/iframeweb-integration
- BitLabs callback parameters: https://developer.bitlabs.ai/docs/callback-parameters
- BitLabs callback hashing: https://developer.bitlabs.ai/docs/securing-callbacks-through-hashing
- AdGem web offerwall: https://docs.adgem.com/publisher-support/web-offer-wall-integration-guide/
- AdGem postbacks: https://docs.adgem.com/publisher-support/web-postback-setup/
- Drizzle PostgreSQL: https://orm.drizzle.team/docs/get-started-postgresql

---

## 1. Architecture decision

### Recommended MVP stack

Use:

- Astro server mode
- Tailwind from the existing template
- TypeScript
- Supabase free project for Postgres/Auth-compatible storage
- Drizzle ORM for schema and migrations
- Astro server endpoints for callbacks and form actions
- manual payouts for MVP
- provider iframes first, custom offer APIs later

Do not build a custom SPA. The product does not need heavy client-side state in version 1.

### Rendering split

Static pages:

- `/`
- `/earn`
- `/surveys`
- `/faq`
- `/terms`
- `/privacy`
- `/contact`

Server-rendered pages:

- `/dashboard`
- `/cashout`
- `/account/login`
- `/account/register`
- `/account/settings`
- `/admin`
- `/admin/users`
- `/admin/payouts`
- `/admin/provider-events`

Server endpoints:

- `/api/auth/register`
- `/api/auth/login`
- `/api/auth/logout`
- `/api/providers/bitlabs/callback`
- `/api/providers/adgem/callback`
- `/api/payouts/request`
- `/api/admin/payouts/update`
- `/api/admin/users/update`
- `/api/admin/transactions/adjust`

---

## 2. Required repo changes

### 2.1 Add server adapter

Add an Astro adapter matching deployment target.

Recommended first target:

- `@astrojs/node`

Reason:

- easiest local development
- straightforward runtime behavior
- works with normal Node hosting
- compatible with server callbacks

Later deployment can move to Vercel, Netlify, or Cloudflare adapter if needed.

### 2.2 Add dependencies

Use these dependency groups:

Runtime:

- `@astrojs/node`
- `drizzle-orm`
- `postgres`
- `bcryptjs`
- `zod`
- `nanoid`

Dev:

- `drizzle-kit`
- `tsx`

Optional later:

- `@supabase/supabase-js`
- `@supabase/ssr`

For MVP, avoid adding React.

### 2.3 Add scripts

Add these to `package.json`:

```json
{
  "scripts": {
    "db:generate": "drizzle-kit generate",
    "db:migrate": "drizzle-kit migrate",
    "db:studio": "drizzle-kit studio",
    "seed": "tsx scripts/seed.ts"
  }
}
```

Keep existing scripts:

- `pnpm dev`
- `pnpm build`
- `pnpm check`
- `pnpm lint`
- `pnpm test`

---

## 3. Target source structure

Create this structure:

```text
src/
  config/
    app.config.ts
    rewards.config.ts
    providers.config.ts
    features.ts
    navigation.ts
    site.config.ts

  content/site/
    home.ts
    earn.ts
    surveys.ts
    faq.ts
    legal.ts
    shared.ts

  layouts/
    MarketingLayout.astro
    AppLayout.astro
    AdminLayout.astro

  components/
    account/
      LoginForm.astro
      RegisterForm.astro
      AccountNav.astro
      UserMenu.astro

    rewards/
      BalanceCard.astro
      OfferwallFrame.astro
      TransactionList.astro
      PayoutRequestForm.astro
      PayoutStatusCard.astro

    admin/
      AdminStats.astro
      UserTable.astro
      UserDetailPanel.astro
      PayoutQueue.astro
      ProviderEventTable.astro
      TransactionTable.astro

    ui/
      Alert.astro
      Badge.astro
      Button.astro
      Card.astro
      EmptyState.astro
      FormField.astro
      Table.astro

  middleware.ts

  pages/
    index.astro
    earn.astro
    surveys.astro
    dashboard.astro
    cashout.astro
    faq.astro
    terms.astro
    privacy.astro

    account/
      login.astro
      register.astro
      settings.astro

    admin/
      index.astro
      users.astro
      users/[id].astro
      payouts.astro
      provider-events.astro
      transactions.astro

    api/
      auth/
        register.ts
        login.ts
        logout.ts

      providers/
        bitlabs/
          callback.ts
        adgem/
          callback.ts

      payouts/
        request.ts

      admin/
        payouts/
          update.ts
        users/
          update.ts
        transactions/
          adjust.ts

  server/
    auth/
      auth.types.ts
      passwords.ts
      sessions.ts
      users.ts
      guards.ts

    db/
      client.ts
      schema.ts
      queries/
        users.ts
        rewards.ts
        payouts.ts
        providers.ts
        admin.ts

    rewards/
      ledger.ts
      balances.ts
      transactions.ts
      rewards.types.ts

    providers/
      provider.types.ts
      providerRegistry.ts
      bitlabs.ts
      adgem.ts
      callbackProcessor.ts

    fraud/
      riskRules.ts
      rateLimit.ts
      ip.ts

    payouts/
      payoutService.ts
      payout.types.ts

    validation/
      authSchemas.ts
      payoutSchemas.ts
      providerSchemas.ts

scripts/
  seed.ts

drizzle/
  migrations/
```

---

## 4. Environment variables

Create `.env.example`:

```text
PUBLIC_SITE_URL=http://localhost:4321

DATABASE_URL=

SESSION_SECRET=

BITLABS_TOKEN=
BITLABS_APP_SECRET=
BITLABS_CALLBACK_URL=http://localhost:4321/api/providers/bitlabs/callback

ADGEM_APP_ID=
ADGEM_WALL_CODE=
ADGEM_POSTBACK_KEY=
ADGEM_WHITELIST_IP=
ADGEM_CALLBACK_URL=http://localhost:4321/api/providers/adgem/callback

REWARD_POINTS_PER_USD=1000
REWARD_MIN_CASHOUT_USD=5
REWARD_PENDING_HOLD_DAYS=1

ADMIN_EMAIL=
```

Rules:

- never commit `.env`
- never expose provider secrets to client code
- iframe tokens that are meant to be public can be used in rendered iframe URLs
- callback secrets must only exist server-side
- admin email seeds first admin account

---

## 5. Feature flags

Update `src/types/site.ts` so `FeatureFlags` includes app features:

```ts
export interface FeatureFlags {
  auth: boolean;
  dashboard: boolean;
  rewardsLedger: boolean;
  offerwalls: boolean;
  surveys: boolean;
  payouts: boolean;
  admin: boolean;
  referrals: boolean;
  leaderboard: boolean;

  blog: boolean;
  pricing: boolean;
  faq: boolean;
  caseStudies: boolean;
  servicePages: boolean;
  testimonials: boolean;
  newsletter: boolean;
  languageSwitcher: boolean;
  analytics: boolean;
  cookieBanner: boolean;
  transitions: boolean;
}
```

Update `src/config/features.ts`:

```ts
import type { FeatureFlags } from '../types/site';

export const features = {
  auth: true,
  dashboard: true,
  rewardsLedger: true,
  offerwalls: true,
  surveys: true,
  payouts: true,
  admin: true,
  referrals: false,
  leaderboard: false,

  blog: false,
  pricing: false,
  faq: true,
  caseStudies: false,
  servicePages: false,
  testimonials: false,
  newsletter: false,
  languageSwitcher: false,
  analytics: true,
  cookieBanner: true,
  transitions: false,
} satisfies FeatureFlags;
```

---

## 6. Config files

### 6.1 `src/config/app.config.ts`

```ts
export const appConfig = {
  name: 'PlayRewards',
  tagline: 'Get paid to play games and complete surveys.',
  defaultLocale: 'en-US',
  defaultCurrency: 'USD',
  supportEmail: 'support@example.com',
};
```

### 6.2 `src/config/rewards.config.ts`

```ts
const pointsPerUsd = Number(import.meta.env.REWARD_POINTS_PER_USD ?? 1000);
const minimumCashoutUsd = Number(import.meta.env.REWARD_MIN_CASHOUT_USD ?? 5);
const pendingHoldDays = Number(import.meta.env.REWARD_PENDING_HOLD_DAYS ?? 1);

export const rewardsConfig = {
  pointsPerUsd,
  minimumCashoutUsd,
  minimumCashoutPoints: pointsPerUsd * minimumCashoutUsd,
  pendingHoldDays,
  statuses: {
    pending: 'pending',
    confirmed: 'confirmed',
    rejected: 'rejected',
    chargeback: 'chargeback',
    manualReview: 'manual_review',
  },
} as const;
```

### 6.3 `src/config/providers.config.ts`

```ts
export const providersConfig = {
  bitlabs: {
    enabled: true,
    iframeBaseUrl: 'https://web.bitlabs.ai/',
    token: import.meta.env.BITLABS_TOKEN,
    appSecret: import.meta.env.BITLABS_APP_SECRET,
  },
  adgem: {
    enabled: true,
    iframeBaseUrl: 'https://api.adgem.com/v1/wall',
    appId: import.meta.env.ADGEM_APP_ID,
    wallCode: import.meta.env.ADGEM_WALL_CODE,
    postbackKey: import.meta.env.ADGEM_POSTBACK_KEY,
    whitelistIp: import.meta.env.ADGEM_WHITELIST_IP,
  },
} as const;
```

---

## 7. Database schema

Use UUID primary keys for internal records.

Use provider transaction IDs for idempotency.

Use integer points, not floats, for user balances.

Use decimal or text for USD payout values.

### 7.1 Core tables

Create Drizzle schema for:

```text
users
sessions
reward_accounts
reward_transactions
provider_events
payout_requests
admin_audit_logs
user_risk_flags
offerwall_launches
```

### 7.2 Table detail

#### `users`

Fields:

- `id uuid primary key`
- `email text unique not null`
- `password_hash text not null`
- `username text unique`
- `display_name text`
- `country text`
- `referral_code text unique`
- `referred_by_user_id uuid nullable`
- `is_email_verified boolean default false`
- `is_admin boolean default false`
- `is_banned boolean default false`
- `ban_reason text nullable`
- `kyc_status text default 'not_required'`
- `created_at timestamp`
- `updated_at timestamp`
- `last_login_at timestamp nullable`

Indexes:

- `email`
- `username`
- `referral_code`
- `is_admin`
- `is_banned`

#### `sessions`

Fields:

- `id uuid primary key`
- `user_id uuid references users(id)`
- `session_token_hash text unique not null`
- `expires_at timestamp not null`
- `ip_address text`
- `user_agent text`
- `created_at timestamp`

Indexes:

- `session_token_hash`
- `user_id`
- `expires_at`

#### `reward_accounts`

Fields:

- `user_id uuid primary key references users(id)`
- `available_points integer default 0`
- `pending_points integer default 0`
- `lifetime_points integer default 0`
- `locked_points integer default 0`
- `updated_at timestamp`

Rules:

- one row per user
- never update balances without also writing a transaction or payout record
- never allow negative available balance unless admin override explicitly allows it

#### `reward_transactions`

Fields:

- `id uuid primary key`
- `user_id uuid references users(id)`
- `provider text not null`
- `provider_tx_id text not null`
- `provider_event_id uuid nullable`
- `type text not null`
- `status text not null`
- `points integer not null`
- `payout_usd numeric(12, 4)`
- `offer_id text`
- `offer_name text`
- `task_id text`
- `task_name text`
- `raw_payload jsonb`
- `created_at timestamp`
- `confirmed_at timestamp nullable`
- `rejected_at timestamp nullable`

Unique constraints:

- unique `provider`, `provider_tx_id`

Indexes:

- `user_id`
- `provider`
- `status`
- `created_at`
- `provider_tx_id`

Transaction types:

- `offer`
- `survey`
- `bonus`
- `adjustment`
- `payout_lock`
- `payout_release`
- `chargeback`

#### `provider_events`

Fields:

- `id uuid primary key`
- `provider text not null`
- `provider_event_id text`
- `provider_tx_id text`
- `user_id uuid nullable`
- `event_type text`
- `status text not null`
- `signature_valid boolean default false`
- `ip_allowed boolean default false`
- `processed boolean default false`
- `processing_error text nullable`
- `raw_url text`
- `raw_payload jsonb`
- `created_at timestamp`
- `processed_at timestamp nullable`

Unique constraints:

- unique `provider`, `provider_event_id` when provider event ID exists
- unique `provider`, `provider_tx_id` only if event represents a creditable conversion

Statuses:

- `received`
- `verified`
- `processed`
- `duplicate`
- `rejected`
- `failed`

#### `payout_requests`

Fields:

- `id uuid primary key`
- `user_id uuid references users(id)`
- `amount_points integer not null`
- `amount_usd numeric(12, 2) not null`
- `method text not null`
- `destination text not null`
- `status text not null`
- `admin_note text`
- `requested_ip text`
- `created_at timestamp`
- `approved_at timestamp nullable`
- `rejected_at timestamp nullable`
- `paid_at timestamp nullable`
- `processed_by_user_id uuid nullable`

Statuses:

- `pending`
- `approved`
- `paid`
- `rejected`
- `cancelled`

Methods for MVP:

- `paypal`
- `gift_card_manual`

#### `admin_audit_logs`

Fields:

- `id uuid primary key`
- `admin_user_id uuid references users(id)`
- `action text not null`
- `target_type text not null`
- `target_id text not null`
- `before jsonb`
- `after jsonb`
- `note text`
- `ip_address text`
- `created_at timestamp`

#### `user_risk_flags`

Fields:

- `id uuid primary key`
- `user_id uuid references users(id)`
- `flag text not null`
- `severity text not null`
- `reason text`
- `raw_payload jsonb`
- `created_at timestamp`
- `resolved_at timestamp nullable`

#### `offerwall_launches`

Fields:

- `id uuid primary key`
- `user_id uuid references users(id)`
- `provider text not null`
- `surface text not null`
- `ip_address text`
- `user_agent text`
- `country text`
- `created_at timestamp`

Use this to connect user behavior to later provider events.

---

## 8. Auth implementation

### 8.1 Passwords

File:

```text
src/server/auth/passwords.ts
```

Functions:

```ts
export async function hashPassword(password: string): Promise<string>;
export async function verifyPassword(
  password: string,
  hash: string,
): Promise<boolean>;
```

Use `bcryptjs`.

Rules:

- minimum 8 chars
- normalize email to lowercase
- reject disposable-domain logic later, not MVP
- never store raw passwords

### 8.2 Sessions

File:

```text
src/server/auth/sessions.ts
```

Functions:

```ts
export async function createSession(
  userId: string,
  request: Request,
): Promise<string>;
export async function getSessionUser(
  request: Request,
): Promise<AuthUser | null>;
export async function destroySession(request: Request): Promise<void>;
export function getSessionCookieOptions(): CookieOptions;
```

Cookie:

- name: `playrewards_session`
- httpOnly
- sameSite=lax
- secure in production
- path `/`
- max age 30 days

Session token:

- generate random token
- store only hashed token in DB
- raw token exists only in cookie

### 8.3 Route guards

File:

```text
src/server/auth/guards.ts
```

Functions:

```ts
export async function requireUser(request: Request): Promise<AuthUser>;
export async function requireAdmin(request: Request): Promise<AuthUser>;
export async function redirectIfLoggedIn(
  request: Request,
): Promise<Response | null>;
```

Middleware should:

- read user if session exists
- attach user to `Astro.locals.user`
- block banned users from dashboard/cashout/offerwalls
- redirect unauthenticated app routes to `/account/login`

Protected route prefixes:

```text
/dashboard
/cashout
/account/settings
/admin
```

Admin route prefix:

```text
/admin
```

---

## 9. Rewards ledger implementation

### 9.1 Core rule

Every balance change must be represented by a ledger transaction.

Do not update `reward_accounts` directly from UI code.

Only update balances through:

```text
src/server/rewards/ledger.ts
```

### 9.2 Ledger functions

```ts
export async function creditPendingReward(
  input: CreditRewardInput,
): Promise<RewardTransaction>;
export async function confirmReward(transactionId: string): Promise<void>;
export async function rejectReward(
  transactionId: string,
  reason: string,
): Promise<void>;
export async function applyChargeback(input: ChargebackInput): Promise<void>;
export async function lockPointsForPayout(
  input: LockPayoutInput,
): Promise<void>;
export async function releaseLockedPayout(
  input: ReleasePayoutInput,
): Promise<void>;
export async function adminAdjustBalance(
  input: AdminAdjustmentInput,
): Promise<void>;
```

### 9.3 Balance behavior

On pending credit:

- insert `reward_transactions.status = pending`
- increment `reward_accounts.pending_points`

On confirmation:

- set transaction `confirmed`
- decrement `pending_points`
- increment `available_points`
- increment `lifetime_points`

On rejection:

- set transaction `rejected`
- decrement `pending_points`

On chargeback:

- create new negative transaction
- decrement available first
- if available is insufficient, set risk flag and allow negative only if explicitly configured

On payout request:

- decrement `available_points`
- increment `locked_points`
- create payout request

On payout rejected:

- decrement `locked_points`
- increment `available_points`

On payout paid:

- decrement `locked_points`
- keep payout record as paid

---

## 10. Provider abstraction

### 10.1 Provider types

File:

```text
src/server/providers/provider.types.ts
```

Types:

```ts
export type RewardProvider = 'bitlabs' | 'adgem';

export type NormalizedProviderEvent = {
  provider: RewardProvider;
  providerEventId: string | null;
  providerTxId: string;
  userId: string;
  eventType: 'offer' | 'survey' | 'chargeback' | 'ban' | 'unknown';
  status: 'pending' | 'confirmed' | 'rejected' | 'chargeback' | 'manual_review';
  points: number;
  payoutUsd: string | null;
  offerId: string | null;
  offerName: string | null;
  taskId: string | null;
  taskName: string | null;
  rawPayload: unknown;
};

export type ProviderCallbackVerification = {
  signatureValid: boolean;
  ipAllowed: boolean;
  rejectionReason?: string;
};

export interface ProviderAdapter {
  provider: RewardProvider;
  buildOfferwallUrl(input: BuildOfferwallUrlInput): string;
  verifyCallback(request: Request): Promise<ProviderCallbackVerification>;
  normalizeCallback(request: Request): Promise<NormalizedProviderEvent>;
}
```

### 10.2 Registry

File:

```text
src/server/providers/providerRegistry.ts
```

```ts
import { bitlabsProvider } from './bitlabs';
import { adgemProvider } from './adgem';

export const providerRegistry = {
  bitlabs: bitlabsProvider,
  adgem: adgemProvider,
};
```

This lets future providers be added without touching ledger logic.

---

## 11. BitLabs implementation

### 11.1 Offerwall iframe URL

File:

```text
src/server/providers/bitlabs.ts
```

Build URL:

```text
https://web.bitlabs.ai/?uid={USER_ID}&token={BITLABS_TOKEN}
```

For games/offers:

```text
https://web.bitlabs.ai/?uid={USER_ID}&token={BITLABS_TOKEN}&display_mode=offers
```

For surveys:

```text
https://web.bitlabs.ai/?uid={USER_ID}&token={BITLABS_TOKEN}&display_mode=surveys
```

Implementation function:

```ts
export function buildBitlabsOfferwallUrl(input: {
  userId: string;
  mode: 'offers' | 'surveys' | 'gaming';
}): string;
```

Also write an `offerwall_launches` row when rendering the iframe.

### 11.2 BitLabs callback endpoint

File:

```text
src/pages/api/providers/bitlabs/callback.ts
```

Callback processing:

1. receive request
2. reconstruct exact full request URL
3. validate `hash`
4. parse mandatory parameters
5. insert provider event
6. normalize event
7. process through central callback processor
8. return `200 OK`

Important BitLabs fields:

- user UID
- currency reward value
- USD payout
- transaction ID
- hash
- offer/task fields when provided

BitLabs transaction ID must be treated as the idempotency key.

### 11.3 BitLabs hash validation

Rule:

- split full URL at `&hash=`
- HMAC SHA1 the URL before hash
- compare hex digest to supplied hash
- do not decode/re-encode URL before hashing

Pseudocode:

```ts
function verifyBitlabsHash(fullUrl: string, secret: string): boolean {
  const [urlWithoutHash, suppliedHash] = fullUrl.split('&hash=');
  if (!urlWithoutHash || !suppliedHash) return false;

  const expected = crypto
    .createHmac('sha1', secret)
    .update(urlWithoutHash)
    .digest('hex');

  return timingSafeEqual(expected, suppliedHash);
}
```

---

## 12. AdGem implementation

### 12.1 Offerwall URL

Use AdGem iframe/direct link based on the current AdGem dashboard configuration.

The user identifier must be the internal stable `users.id`.

Store launch events before iframe display.

Function:

```ts
export function buildAdgemOfferwallUrl(input: {
  userId: string;
  ipAddress?: string;
  userAgent?: string;
}): string;
```

Use custom fields if supported:

- `player_id = user.id`
- `c1 = session/user launch ID`
- `c2 = country`
- `c3 = source surface`

### 12.2 AdGem callback endpoint

File:

```text
src/pages/api/providers/adgem/callback.ts
```

AdGem supports GET postbacks by default and POST if enabled. Implement GET first, but structure adapter so POST can be added.

GET flow:

1. receive request
2. check source IP if whitelist env is set
3. verify `verifier` if postback key is set
4. parse macros:
   - `player_id`
   - `transaction_id`
   - `amount`
   - `payout`
   - `offer_id`
   - `offer_name`
   - `goal_id`
   - `goal_name`
5. insert provider event
6. process through central callback processor
7. return `200 OK`

AdGem unique keys:

- use `request_id` as provider event ID when present
- use `transaction_id` or `conversion_id` as provider transaction ID
- never credit a postback without a unique conversion key

### 12.3 AdGem hash validation

Rule:

- remove `verifier` from the end of the full postback URL
- HMAC SHA256 remaining URL with postback key
- compare to supplied verifier
- use timing-safe comparison

---

## 13. Central callback processor

File:

```text
src/server/providers/callbackProcessor.ts
```

Function:

```ts
export async function processProviderCallback(input: {
  provider: RewardProvider;
  request: Request;
  verification: ProviderCallbackVerification;
  event: NormalizedProviderEvent;
}): Promise<CallbackProcessResult>;
```

Flow:

```text
Start DB transaction

Insert provider_events row
  provider
  provider_event_id
  provider_tx_id
  user_id
  event_type
  raw_url
  raw_payload
  signature_valid
  ip_allowed
  status

If signature invalid:
  mark provider_event rejected
  return rejected

If user not found:
  mark provider_event failed
  return failed

If user banned:
  mark provider_event rejected
  return rejected

If duplicate provider_tx_id:
  mark provider_event duplicate
  return duplicate

If event type is ban:
  create user_risk_flag
  mark user banned if severe
  return processed

If event type is chargeback:
  call ledger.applyChargeback
  mark provider_event processed
  return processed

If event status is pending:
  call ledger.creditPendingReward
  return processed

If event status is confirmed:
  either:
    - credit confirmed directly, or
    - credit pending then confirm in same transaction
  return processed

Commit transaction
```

Return statuses:

```ts
type CallbackProcessResult =
  | { ok: true; status: 'processed' | 'duplicate' }
  | { ok: false; status: 'rejected' | 'failed'; reason: string };
```

Endpoint response rules:

- invalid signature: `403`
- duplicate: `200`
- processed: `200`
- user not found: `404` or `200` depending provider retry behavior
- internal DB error: `500`

Prefer returning `200` for duplicate to stop provider retries.

---

## 14. App pages

### 14.1 Homepage `/`

Replace business copy with:

Sections:

1. Hero
   - headline: “Get rewarded for playing games.”
   - CTA: “Start earning”
   - secondary: “View offers”
2. How it works
   - Sign up
   - Pick an offer or survey
   - Complete task
   - Cash out
3. Reward options
   - games
   - surveys
   - app installs
4. Trust section
   - transparent tracking
   - manual review
   - secure payouts
5. CTA

Use existing template sections where possible.

### 14.2 Earn page `/earn`

Purpose:

- public SEO landing page
- logged-in users see offerwall iframe
- guests see CTA to register/login

Server behavior:

```text
if user:
  render AppLayout + OfferwallFrame for BitLabs/AdGem
else:
  render MarketingLayout + explanation + signup CTA
```

Components:

- `OfferwallFrame`
- `ProviderTabs`
- `EarningTips`

### 14.3 Surveys page `/surveys`

Same behavior as `/earn`.

Default provider:

- BitLabs survey iframe

### 14.4 Dashboard `/dashboard`

Protected.

Data required:

- user profile
- reward account
- latest 20 reward transactions
- latest payout request
- risk flags if any
- recommended earning links

Sections:

- balance card
- pending balance notice
- cashout progress
- recent activity
- quick links
- support note

### 14.5 Cashout `/cashout`

Protected.

Rules:

- show available balance
- show minimum threshold
- disable form if below threshold
- allow method:
  - PayPal email
  - manual gift card destination
- create payout request via endpoint
- lock points immediately

### 14.6 Account settings `/account/settings`

Protected.

Fields:

- display name
- country
- payout email
- password change later

MVP can be read-only except payout email/country.

---

## 15. Admin pages

### 15.1 Admin home `/admin`

Cards:

- total users
- users created today
- pending payout count
- pending payout value
- provider events today
- failed provider events
- rewards credited today

### 15.2 Users `/admin/users`

Table:

- email
- username
- country
- available points
- pending points
- lifetime points
- banned status
- created date

Actions:

- view detail
- ban/unban
- mark admin only through database seed, not UI in MVP

### 15.3 User detail `/admin/users/[id]`

Sections:

- profile
- balances
- latest transactions
- payout requests
- provider events
- risk flags
- manual adjustment form
- ban/unban form

Manual adjustment rules:

- require note
- write audit log
- write reward transaction type `adjustment`
- update account balance through ledger only

### 15.4 Payouts `/admin/payouts`

Table:

- request ID
- user
- amount USD
- amount points
- method
- destination
- status
- created date

Actions:

- approve
- mark paid
- reject

Rejecting payout:

- return locked points to available balance
- require admin note
- audit log

Marking paid:

- decrement locked points
- set paid timestamp
- audit log

### 15.5 Provider events `/admin/provider-events`

Table:

- provider
- tx ID
- user
- event type
- status
- signature valid
- IP allowed
- created date
- error

Detail view:

- raw payload
- raw URL
- processing error
- linked reward transaction

---

## 16. Form validation

Use `zod`.

Files:

```text
src/server/validation/authSchemas.ts
src/server/validation/payoutSchemas.ts
src/server/validation/providerSchemas.ts
```

Auth schemas:

```ts
registerSchema:
  email: valid email
  password: min 8
  username: optional, 3-24, lowercase letters/numbers/underscore

loginSchema:
  email
  password
```

Payout schema:

```ts
payoutRequestSchema:
  amountPoints: integer positive
  method: enum ['paypal', 'gift_card_manual']
  destination: string min 3 max 200
```

Admin adjustment schema:

```ts
adminAdjustmentSchema:
  userId uuid
  points integer nonzero
  note string min 10
```

---

## 17. UI implementation rules

Keep components server-first.

Use `.astro` components for:

- cards
- tables
- forms
- layouts
- static sections

Use small inline scripts only when required for:

- tabs
- mobile menu
- form enhancement
- iframe provider switch

Do not add client state library in MVP.

Use existing style language:

- clean
- neutral
- premium minimal
- strong spacing
- no noisy casino-style UI

Avoid claims like:

- guaranteed money
- instant cashout
- unlimited earnings

Use safer claims:

- earn rewards
- complete eligible offers
- payouts reviewed manually
- pending rewards depend on provider confirmation

---

## 18. Fraud and safety MVP

### 18.1 Fraud controls

Implement:

- duplicate provider transaction prevention
- provider signature verification
- optional AdGem IP whitelist
- session IP/user-agent storage
- offerwall launch logging
- banned user block
- payout manual review
- admin audit log
- risk flags

### 18.2 Risk rules

File:

```text
src/server/fraud/riskRules.ts
```

Rules:

```ts
export async function evaluateUserForPayout(
  userId: string,
): Promise<RiskDecision>;
export async function evaluateProviderEvent(
  event: NormalizedProviderEvent,
): Promise<RiskDecision>;
```

Initial rules:

- payout request within 10 minutes of signup → manual review
- payout request with no offerwall launches → manual review
- more than 3 failed callback events for user → manual review
- chargeback received → risk flag
- provider ban callback → ban user
- negative balance → block payout

### 18.3 Rate limits

File:

```text
src/server/fraud/rateLimit.ts
```

MVP implementation:

- in-memory rate limit for local/dev
- table-backed rate limit for production later

Protect:

- login endpoint
- register endpoint
- payout request endpoint
- admin mutation endpoints

---

## 19. Testing plan

### 19.1 Unit tests

Add tests for:

- password hash/verify
- session token hashing
- BitLabs hash verification
- AdGem verifier verification
- points conversion
- ledger credit/confirm/reject
- payout lock/release
- duplicate transaction handling

### 19.2 Integration tests

Add tests for:

- register → login → dashboard
- callback creates pending transaction
- duplicate callback does not double credit
- invalid callback hash rejected
- payout request locks points
- payout rejection releases points
- admin adjustment writes audit log

### 19.3 Manual provider test checklist

BitLabs:

- iframe loads for signed-in user
- UID equals internal user ID
- callback reaches endpoint
- hash valid callback credits user
- invalid hash rejected
- duplicate TX ignored

AdGem:

- iframe/direct link contains player ID
- postback reaches endpoint
- verifier valid callback credits user
- invalid verifier rejected
- duplicate transaction ignored
- IP whitelist behavior works when env var is set

---

## 20. Implementation phases

## Phase 1 — Server app foundation

Goal:

- convert template from static marketing starter to server-capable app

Tasks:

1. add Astro Node adapter
2. set output/server mode
3. add app config files
4. add feature flags
5. update navigation
6. add `AppLayout`
7. add `AdminLayout`
8. add middleware skeleton
9. add `.env.example`
10. confirm existing marketing pages still build

Acceptance criteria:

- `pnpm build` passes
- home page renders
- dashboard route exists
- admin route exists
- protected routes redirect until auth is implemented
- no React added

## Phase 2 — Database and auth

Goal:

- user accounts and sessions

Tasks:

1. add Drizzle config
2. add database schema
3. add migrations
4. add DB client
5. add password utilities
6. add session utilities
7. add auth endpoints
8. add login/register pages
9. add middleware session loading
10. seed admin user from env

Acceptance criteria:

- user can register
- user gets reward account row on registration
- user can login
- session cookie works
- user can logout
- banned user cannot access dashboard
- admin user can access `/admin`

## Phase 3 — Rewards ledger

Goal:

- safe balance accounting

Tasks:

1. implement ledger functions
2. implement reward account queries
3. implement transaction queries
4. add balance dashboard components
5. add transaction list component
6. add test fixtures
7. test all state transitions

Acceptance criteria:

- pending reward changes pending balance
- confirmed reward moves pending to available
- rejected reward removes pending
- chargeback creates negative transaction
- payout lock moves available to locked
- ledger prevents double credit

## Phase 4 — Offerwall and survey UI

Goal:

- users can open earning surfaces

Tasks:

1. implement provider adapter interface
2. implement BitLabs iframe URL builder
3. implement AdGem URL builder
4. create `OfferwallFrame.astro`
5. create `/earn`
6. create `/surveys`
7. log offerwall launches
8. guest users see signup CTA

Acceptance criteria:

- logged-in user sees provider iframe
- guest user sees marketing CTA
- user ID passed to provider is internal `users.id`
- launch record is written
- provider can be switched without rewriting page logic

## Phase 5 — Provider callbacks

Goal:

- verified callbacks credit users

Tasks:

1. implement BitLabs hash verification
2. implement BitLabs callback normalization
3. implement AdGem IP/hash verification
4. implement AdGem callback normalization
5. implement central callback processor
6. insert provider events
7. connect callbacks to ledger
8. build provider event admin view
9. add duplicate callback tests

Acceptance criteria:

- invalid BitLabs hash rejected
- invalid AdGem verifier rejected
- valid callback creates provider event
- valid callback creates reward transaction
- duplicate callback returns OK without crediting twice
- raw callback payload is inspectable in admin

## Phase 6 — Cashout

Goal:

- user can request payout and admin can process manually

Tasks:

1. implement payout service
2. implement cashout page
3. implement payout request endpoint
4. implement admin payout queue
5. implement approve/reject/paid actions
6. write audit logs
7. add payout tests

Acceptance criteria:

- below-threshold user cannot request payout
- payout request locks available points
- rejected payout returns points
- paid payout removes locked points
- every admin action writes audit log

## Phase 7 — Admin and fraud controls

Goal:

- operate MVP safely

Tasks:

1. admin dashboard stats
2. user search/list
3. user detail page
4. ban/unban actions
5. manual adjustment
6. risk flag table
7. risk rules for payouts
8. provider event error visibility
9. audit log visibility

Acceptance criteria:

- admin can find users
- admin can inspect transactions
- admin can ban/unban
- admin can adjust balance with note
- risky payout gets visible warning
- all admin mutations are logged

## Phase 8 — Legal, launch, polish

Goal:

- MVP is launchable

Tasks:

1. replace terms page
2. replace privacy page
3. add cookie notice if analytics enabled
4. add support/contact copy
5. add honest reward disclaimers
6. add empty states
7. add loading/error states
8. run full checks
9. manual provider callback tests
10. deploy

Acceptance criteria:

- no placeholder business copy remains
- legal pages are visible
- payout/reward disclaimers are clear
- build/lint/tests pass
- callbacks work on deployed URL
- admin can process first real payout manually

---

## 21. Agent workflow

Use autonomous agents sequentially, not all at once.

Reason:

- schema changes affect everything
- provider callbacks depend on ledger
- admin depends on auth
- cashout depends on balances

Recommended flow:

```text
Agent 1: repo conversion + structure
Agent 2: database + auth
Agent 3: rewards ledger
Agent 4: offerwall/survey UI
Agent 5: callbacks
Agent 6: cashout
Agent 7: admin/fraud
Agent 8: tests/polish
```

Each agent should:

1. inspect current repo before editing
2. preserve existing style conventions
3. make the smallest complete implementation for its phase
4. avoid unrelated refactors
5. update types
6. add tests where practical
7. run checks
8. report files changed, decisions made, and remaining risks

Do not let agents randomly redesign the UI.

Do not let agents add React unless they can prove Astro/browser APIs are not enough.

Do not let agents skip callback verification.

Do not let agents update balances outside the ledger service.

---

## 22. Master autonomous agent prompt

Use this prompt with coding agents:

```text
You are implementing a get-paid-to-play-games rewards MVP inside the existing Astro + Tailwind TypeScript website-template repo. Work autonomously. Do not ask clarifying questions unless the repo is impossible to inspect or a required secret is missing. Preserve the existing template’s clean modular structure, centralized config, centralized content, feature flags, Astro components, and no-React baseline. Build server-first with Astro server endpoints and TypeScript.

Core product requirements: user accounts, login/logout/session handling, rewards dashboard, offerwall iframe integration, survey iframe integration, verified provider callbacks, duplicate-safe rewards ledger, pending/confirmed balances, manual payout requests, admin payout queue, provider event logs, audit logs, and basic fraud controls.

Implementation rules: all balance changes must go through src/server/rewards/ledger.ts; never update reward_accounts directly from pages or components. Provider callbacks must verify signatures/hashes before crediting rewards. Duplicate provider transaction IDs must never double-credit. Provider raw payloads must be stored in provider_events. User-facing pages should be clean, minimal, and honest; avoid casino-style UI and avoid claims like guaranteed earnings or instant payouts. Admin mutations must write audit logs. Keep provider-specific logic inside src/server/providers/. Keep database access inside src/server/db/. Keep validation schemas in src/server/validation/. Keep reusable UI in src/components/. Keep secrets server-only through environment variables.

Use this phase order unless the repo already contains later work: Phase 1 server app foundation, Phase 2 database/auth, Phase 3 rewards ledger, Phase 4 offerwall/survey UI, Phase 5 provider callbacks, Phase 6 cashout, Phase 7 admin/fraud, Phase 8 tests/polish. For every phase, inspect the repo first, implement only what belongs to the phase, update types and config, run the available checks, and summarize changed files, verification results, and remaining risks.

Use free/open-source dependencies only. Recommended additions are @astrojs/node, drizzle-orm, postgres, bcryptjs, zod, nanoid, drizzle-kit, and tsx. Do not add paid services, premium SDKs, or trial-only tooling. If using a hosted database, target a free Supabase Postgres project through DATABASE_URL.

Provider details: BitLabs iframe URL should use https://web.bitlabs.ai/?uid={USER_ID}&token={BITLABS_TOKEN}, with display_mode variations for offers/surveys when supported. BitLabs callbacks include user UID, reward value, USD value, transaction ID, and hash. Verify BitLabs hash by HMAC SHA1 over the exact callback URL before &hash= using BITLABS_APP_SECRET. Do not decode or re-encode the URL before hashing. AdGem callbacks should use the internal user ID as player_id. Verify AdGem postbacks with IP whitelist when ADGEM_WHITELIST_IP is set and HMAC SHA256 verifier when ADGEM_POSTBACK_KEY is set. Use request_id as provider event ID when present and transaction_id/conversion_id as provider transaction ID.

Acceptance criteria for the final MVP: a user can register, log in, open offerwalls/surveys with stable user ID tracking, receive verified callback rewards, see pending and confirmed balances, avoid duplicate credits, request cashout above threshold, and have an admin approve/reject/mark paid from an admin panel. Admin can inspect users, transactions, provider events, payout requests, risk flags, and audit logs. Build, lint, typecheck, and relevant tests pass.
```

---

## 23. First two local commands

Run these after cloning/checking out the branch.

```powershell
pnpm install
```

What it does:

- installs the existing project dependencies from `package.json`

```powershell
pnpm dev
```

What it does:

- starts the local Astro development server so the current template can be inspected before editing

---

## 24. Final MVP definition of done

The MVP is complete when:

- homepage has rewards-focused copy
- user can register
- user can login/logout
- dashboard is protected
- dashboard shows available/pending/lifetime points
- offerwall iframe renders for logged-in users
- survey iframe renders for logged-in users
- offerwall launches are logged
- BitLabs callback endpoint exists
- AdGem callback endpoint exists
- callback hashes/verifiers are checked
- duplicate callbacks do not double-credit
- all reward changes use ledger functions
- cashout threshold is enforced
- payout request locks points
- admin can review payouts
- admin can reject payout and return locked points
- admin can mark payout paid
- admin can inspect provider events
- admin can inspect user transactions
- admin can ban/unban users
- admin actions create audit logs
- terms/privacy pages are present
- secrets are environment-based
- no provider secret is exposed client-side
- `pnpm build` passes
- `pnpm check` passes
- `pnpm lint` passes
- relevant tests pass
