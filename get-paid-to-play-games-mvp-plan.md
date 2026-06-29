## MVP direction

Use the repo as a **marketing + rewards app shell**, not just a landing page. The current template is Astro + Tailwind, TypeScript-first, no React, and content/config driven. That is good for a clean modular MVP, but it must be upgraded from mostly static marketing pages into a server-rendered app with auth, database, callbacks, and admin tools. fileciteturn2file0L3-L5 fileciteturn4file0L22-L27

## Core product

**Working name:** PlayRewards

**MVP promise:**  
Users create an account, complete game offers or surveys through integrated offerwalls, see pending/confirmed rewards, and request payout after reaching a minimum balance.

## Keep this template structure

The repo already expects most project content to live in `src/config/` and `src/content/site/`, and feature flags already exist for optional modules. Keep that pattern. fileciteturn2file0L14-L14 fileciteturn5file0L5-L16

### Proposed structure

```text id="1rin37"
src/
  config/
    app.config.ts
    rewards.config.ts
    providers.config.ts
    navigation.ts
    features.ts

  content/site/
    home.ts
    earn.ts
    faq.ts
    legal.ts

  layouts/
    MarketingLayout.astro
    AppLayout.astro
    AdminLayout.astro

  components/
    rewards/
      BalanceCard.astro
      OfferwallFrame.astro
      TransactionList.astro
      PayoutRequestForm.astro
    account/
      LoginForm.astro
      RegisterForm.astro
      UserMenu.astro
    admin/
      UserTable.astro
      PayoutQueue.astro
      ProviderEventTable.astro

  pages/
    index.astro
    earn.astro
    surveys.astro
    dashboard.astro
    cashout.astro
    account/login.astro
    account/register.astro
    admin/index.astro
    admin/payouts.astro
    api/
      auth/
      providers/
        bitlabs/callback.ts
        adgem/callback.ts
      payouts/request.ts

  server/
    auth/
    db/
    rewards/
    providers/
      bitlabs.ts
      adgem.ts
      provider.types.ts
    fraud/
    payouts/
```

## Tech plan

### 1. Convert Astro to dynamic app mode

Current `astro.config.ts` is static and only has sitemap + Tailwind. fileciteturn9file0L3-L10

Add an Astro server adapter and use server-rendered pages only where needed. Astro supports server endpoints/API routes, and on-demand rendering is specifically for logged-in account data and fresh dynamic data. ([docs.astro.build](https://docs.astro.build/en/guides/endpoints/)) ([docs.astro.build](https://docs.astro.build/en/guides/on-demand-rendering/))

**Keep static:**

- homepage
- earn landing page
- FAQ
- terms/privacy

**Server-rendered:**

- dashboard
- cashout
- admin
- provider callbacks
- user session pages

## MVP modules

### 2. User accounts

Build:

- email/password registration
- login/logout
- session cookie
- email verification optional for first build
- user profile: country, username, referral code, payout email
- `is_banned`, `is_admin`, `kyc_status`

Use a lightweight auth layer. Do not add React unless needed; the template explicitly avoids React and recommends adding it only for persistent client state that Astro/browser APIs cannot handle. fileciteturn2file0L46-L48

### 3. Rewards ledger

Do **not** store only one balance number. Use a ledger.

Tables:

```text id="w5ekeg"
users
  id
  email
  username
  country
  referral_code
  is_admin
  is_banned
  created_at

reward_accounts
  user_id
  available_points
  pending_points
  lifetime_points

reward_transactions
  id
  user_id
  provider
  provider_tx_id
  type
  status
  points
  payout_usd
  offer_id
  offer_name
  raw_payload
  created_at
  confirmed_at

provider_events
  id
  provider
  provider_event_id
  user_id
  status
  raw_payload
  signature_valid
  processed_at

payout_requests
  id
  user_id
  amount_points
  amount_usd
  method
  destination
  status
  admin_note
  created_at
  processed_at
```

Statuses:

```text id="6d795n"
pending
confirmed
rejected
chargeback
manual_review
```

This protects you from duplicate callbacks, reversals, and fraud.

### 4. Offerwall integration

Start with **BitLabs + AdGem** because both have web/iframe integration and callback/postback docs.

**BitLabs**

- Use iframe first: `uid={USERID}&token={TOKEN}`.
- Use separate display modes for:
  - `/earn` → games/offers
  - `/surveys` → surveys
- BitLabs supports web iframe integration, mandatory `uid` and `token`, and `display_mode` values including surveys/offers/gaming. ([developer.bitlabs.ai](https://developer.bitlabs.ai/docs/iframeweb-integration))
- BitLabs surveys are built into the product and can be enabled from the dashboard; callbacks send earnings to your URL. ([developer.bitlabs.ai](https://developer.bitlabs.ai/docs/surveys))

**AdGem**

- Use iframe or direct link first.
- Pass your internal stable player ID.
- AdGem’s web docs support Direct Link, iFrame, and WebView, and require replacing `{playerid}` with a stable internal player identifier. ([docs.adgem.com](https://docs.adgem.com/publisher-support/web-offer-wall-integration-guide/))

### 5. Callback/postback processing

This is the most important backend part.

Flow:

```text id="ui7ce4"
Provider callback received
→ verify signature/hash/IP when available
→ normalize payload
→ reject duplicate provider_tx_id
→ create provider_event
→ create/update reward_transaction
→ update pending/available balance
→ return 2xx only after safe processing
```

BitLabs callback parameters include user UID, reward value, transaction ID, and hash; transaction ID should be used to prevent double-booking. ([developer.bitlabs.ai](https://developer.bitlabs.ai/docs/callback-parameters)) BitLabs also says callbacks should not be used without validating the hash. ([developer.bitlabs.ai](https://developer.bitlabs.ai/docs/securing-callbacks-through-hashing))

AdGem recommends using payout for reward validation, includes transaction IDs/player IDs in postbacks, retries failed postbacks, and recommends IP whitelisting plus postback hashing. ([docs.adgem.com](https://docs.adgem.com/publisher-support/web-postback-setup/))

### 6. Surveys

For MVP, do not build a custom survey router. Use provider survey modes first.

Pages:

```text id="gk7q1n"
/surveys
  BitLabs iframe with display_mode=surveys

/dashboard
  recent survey completions
  pending/confirmed points
```

Later version:

```text id="rbhmyt"
src/server/providers/surveyAggregator.ts
```

But first iteration should avoid custom survey matching.

### 7. User dashboard

Must show:

- available balance
- pending balance
- lifetime earned
- recent activity
- payout threshold progress
- offerwall buttons
- survey button
- support/dispute link

Simple dashboard sections:

```text id="1ygabk"
Balance
Recommended earning options
Recent transactions
Cashout status
Account warnings
```

### 8. Cashout MVP

First version should be **manual payout queue**, not automated payouts.

User flow:

```text id="tzczgg"
User reaches threshold
→ submits payout request
→ balance locked
→ admin reviews
→ admin marks paid/rejected
→ transaction ledger updates
```

Recommended MVP rules:

```text id="fa90h8"
minimum_cashout_usd: 5
points_per_usd: 1000
manual_review_above_usd: 25
hold_pending_days: provider-dependent
```

### 9. Admin panel

Required for MVP:

- user search
- user detail page
- transaction history
- provider callback logs
- payout queue
- mark payout paid/rejected
- ban/unban user
- manually adjust balance with required admin note

Admin routes:

```text id="cm4l6p"
/admin
/admin/users
/admin/users/[id]
/admin/payouts
/admin/provider-events
```

### 10. Fraud controls

MVP-level controls:

- one account per email
- rate-limit auth and callback endpoints
- store IP/user-agent on login and offerwall launch
- block duplicate provider transaction IDs
- never credit unverified callbacks
- admin review for suspicious patterns
- provider ban callback support where available

BitLabs has ban callbacks for fraud-related user bans, so store those events and mark affected users internally. ([developer.bitlabs.ai](https://developer.bitlabs.ai/docs/general-reward-callbacks))

## Feature flags to add

Extend `src/config/features.ts`:

```ts id="j5pvl1"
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
  analytics: true,
  cookieBanner: true,
};
```

The template already filters navigation links by feature flag, so keep that system. fileciteturn16file0L3-L6

## Navigation

Replace current business nav with:

```text id="fqg4z3"
Earn
Surveys
Rewards
FAQ
Login
```

Logged-in nav:

```text id="3ckdwr"
Dashboard
Earn
Surveys
Cashout
Account
```

Admin nav:

```text id="qxh7ql"
Admin
Users
Payouts
Provider Events
```

Current navigation is centralized in `src/config/navigation.ts`, so this is a clean replacement. fileciteturn10file0L5-L19

## Build phases

### Phase 1 — Template conversion

- Replace brand/content
- Add app config
- Add `AppLayout`
- Add dashboard shell
- Add login/register UI
- Add database layer

### Phase 2 — Auth + ledger

- user accounts
- sessions
- protected routes
- rewards ledger
- transaction list

### Phase 3 — Provider integration

- BitLabs iframe
- AdGem iframe
- provider abstraction
- secure callbacks
- duplicate prevention
- raw callback logs

### Phase 4 — Surveys

- BitLabs survey mode
- survey callback handling
- dashboard survey history

### Phase 5 — Cashout

- payout request page
- admin payout queue
- balance locking
- manual payout status updates

### Phase 6 — Launch hardening

- privacy/terms/cookie pages
- rate limits
- fraud flags
- admin audit log
- provider test callbacks
- `pnpm build`, `pnpm lint`, `pnpm test`

## Definition of done

MVP is ready when:

- user can register/login
- user can open offerwall with stable user ID
- provider callback credits the correct account
- duplicate callback does not double-credit
- user sees pending/confirmed rewards
- user can request cashout
- admin can approve/reject payout
- admin can inspect callback logs
- terms/privacy/cookie pages are live
- all secrets are env-based
- build and lint pass

## Key decision

Use **iframe integrations first**, custom offer APIs later. BitLabs has a user-based offer API for fully custom offer display, but iframe gets the MVP live faster while still preserving a provider abstraction for later custom cards. ([developer.bitlabs.ai](https://developer.bitlabs.ai/docs/user-based-offer-api))
