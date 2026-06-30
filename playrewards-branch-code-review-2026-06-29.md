# PlayRewards branch code review

**Branch reviewed:** `feat/playrewards-mvp`  
**Repository:** `bemilbandin-ops/playrewards`  
**Date:** 2026-06-29  
**Scope:** Whole changed branch at a code-review level, with deeper focus on auth, rewards ledger, payouts, provider callbacks, admin operations, config, and production readiness.  
**Known exclusion:** DB setup was not treated as a blocker, per request.

## Executive summary

The branch has a solid MVP foundation: transactional reward-account mutations exist, sessions are server-side, provider callbacks are signature-checked, callback payload secrets are redacted, and admin actions write audit logs.

The main down-line risks are not UI polish issues. They are production correctness and abuse-resistance issues:

1. Provider callback processing can fail or behave inconsistently under duplicate/retried/concurrent callbacks.
2. State-changing form POSTs have no CSRF defense.
3. Rate limits are process-local and will not work correctly across multiple instances or restarts.
4. Admin/API authorization mixes redirects and API responses.
5. DB schema uses broad `text` status/type fields with weak domain constraints.
6. Payout/account flows lack email verification, payout-destination verification, and KYC/risk gating depth.
7. Production config/docs are still starter-level in places.

## What is already good

- `src/server/rewards/ledger.ts` centralizes reward-account mutations through explicit balance transitions.
- Balance updates use transactions and row locks before mutation (`changeBalance` uses `FOR UPDATE`).
- Provider secrets are redacted before persistence in callback payloads.
- Session cookies are `httpOnly`, have `sameSite: 'lax'`, and become secure in production.
- Admin balance/user/payout operations write audit logs.
- Integration tests cover some important ledger and callback paths when `DATABASE_URL` exists.

## High-priority findings

### 1. Provider callback idempotency is not strong enough

**Severity:** High  
**Area:** Provider callbacks / rewards ledger  
**Files:**  
- `src/server/providers/callbackProcessor.ts`
- `src/server/db/schema.ts`
- `src/pages/api/providers/adgem/callback.ts`
- `src/pages/api/providers/bitlabs/callback.ts`

**Problem**

`processProviderCallback` checks for existing processed provider events, inserts a provider event, checks for an existing reward transaction, then performs a ledger action. This is mostly fine for normal retries, but it is fragile under simultaneous callbacks.

Specific risk points:

- Duplicate check only checks processed provider events when `providerEventId` exists.
- New provider event rows are first inserted with `providerEventId: null` and `providerTxId: null`.
- The actual reward uniqueness is enforced later by `reward_transactions(provider, provider_tx_id)`.
- If two callbacks for the same provider transaction arrive at nearly the same time, both can pass the pre-check. One can succeed while the other hits a unique constraint or returns a failed/500 path.
- Provider endpoints return `500` for `status !== rejected`, which can cause providers to retry an already-accounted event.

**Why it matters**

Offerwalls retry callbacks. Duplicate and out-of-order callbacks are normal. A rewards system should treat replayed valid callbacks as idempotent success unless there is a real integrity failure.

**Suggested fix**

- Process callbacks inside one transaction where possible.
- Insert provider event with `providerEventId` and `providerTxId` immediately after signature validation.
- Use DB-level idempotency with `ON CONFLICT DO NOTHING` / `ON CONFLICT DO UPDATE`.
- Treat known duplicate provider events or reward transactions as `200 OK`, not `500`.
- Add a lock key around `(provider, providerTxId)`, either via a row lock on a callback ledger table or PostgreSQL advisory lock.
- Add tests for concurrent duplicate callbacks and out-of-order state changes.

A safer callback flow:

```text
verify signature
normalize event
begin transaction
  acquire idempotency lock for provider + providerTxId
  insert provider event with providerEventId/providerTxId, or load existing
  load reward transaction for provider + providerTxId for update
  decide state transition
  apply ledger mutation once
  mark provider event processed/duplicate
commit
return 200 for processed or duplicate
```

### 2. State-changing POST routes have no CSRF protection

**Severity:** High  
**Area:** Auth/admin/payout security  
**Files:**  
- `src/components/rewards/PayoutRequestForm.astro`
- `src/pages/admin/users/[id].astro`
- `src/layouts/AppLayout.astro`
- `src/pages/api/payouts/request.ts`
- `src/pages/api/admin/*`
- `src/pages/api/auth/logout.ts`

**Problem**

Forms submit directly to state-changing endpoints using cookie auth, but there is no CSRF token or origin verification.

Affected actions include:

- Request payout.
- Admin balance adjustment.
- Ban/unban users.
- Approve/reject/mark payout paid.
- Logout.

`SameSite=Lax` helps, but it is not a complete state-changing route policy. Admin routes are especially sensitive.

**Suggested fix**

- Generate a per-session CSRF token.
- Store token server-side or use signed double-submit cookie.
- Add hidden `<input name="csrfToken">` to all forms.
- Validate token on all state-changing POST routes.
- Also validate `Origin` / `Referer` for browser form POSTs.
- Consider `sameSite: 'strict'` for the session cookie unless third-party login/redirect flows require Lax.

### 3. API authorization behavior mixes redirects with API responses

**Severity:** High  
**Area:** Auth middleware / API behavior  
**Files:**  
- `src/middleware.ts`
- `src/server/auth/guards.ts`
- `src/pages/api/admin/*`
- `src/pages/api/payouts/request.ts`

**Problem**

Middleware redirects unauthenticated users to login for protected paths and redirects non-admin users to `/dashboard`. This works for pages but is wrong for API routes.

Examples:

- `/api/admin/*` can redirect instead of returning `401`/`403`.
- `/api/payouts/request` assumes `locals.user!.id`; this depends on middleware behavior and can become brittle if route matching changes.

**Suggested fix**

Split page and API auth behavior:

- For `/api/*`, return `401 Unauthorized` or `403 Forbidden`.
- For pages, keep redirects.
- Replace `locals.user!` in API handlers with explicit auth guards.
- Use a typed helper like `requireApiUser()` / `requireApiAdmin()` returning structured responses.

### 4. Rate limiting is process-local

**Severity:** High  
**Area:** Abuse prevention  
**File:** `src/server/fraud/rateLimit.ts`

**Problem**

The rate limiter is a module-level `Map`. It resets on deploy/restart and does not coordinate across multiple Node instances, serverless workers, or regions.

Current protected flows:

- Login.
- Registration.
- Admin actions.
- Payout requests.
- Provider callbacks.

**Why it matters**

The system is rewards/payment-adjacent. Attackers can bypass process-local limits by hitting different instances or waiting for restarts.

**Suggested fix**

Use shared storage:

- Redis/Upstash-compatible fixed window or sliding window.
- PostgreSQL table with unique bucket keys and expiry.
- Provider callback limits should be per provider plus signature status, not only IP.

Also add cleanup/expiry semantics if using DB-backed limits.

### 5. Provider verification is fragile around URL canonicalization and IP policy

**Severity:** High  
**Area:** Provider callback security  
**Files:**  
- `src/server/providers/adgem.ts`
- `src/server/providers/bitlabs.ts`
- `src/config/providers.config.ts`

**Problem**

Signature verification uses the full incoming `request.url`. Behind proxies/CDNs, scheme, host, port, and query order can differ from what the provider signed. That can cause false rejects.

Also:

- AdGem IP allowlisting is optional; if `ADGEM_WHITELIST_IP` is empty, all IPs are allowed.
- BitLabs always sets `ipAllowed: true`.
- Provider configs are `enabled: true` even when credentials are missing.

**Suggested fix**

- Implement provider-specific canonicalization exactly per each provider’s postback docs.
- Enforce required secrets in production startup.
- Make IP allowlist explicit in production for providers that support it.
- Return generic external errors; store detailed internal errors in `provider_events.processingError`.
- Add tests for reordered query params, forwarded hosts, missing secrets, and bad IPs.

### 6. DB schema lacks domain constraints

**Severity:** Medium-high  
**Area:** Data integrity  
**File:** `src/server/db/schema.ts`

**Problem**

Many important fields are unconstrained `text`:

- user `kyc_status`
- provider event `provider`, `event_type`, `status`
- reward transaction `provider`, `type`, `status`
- payout request `method`, `status`
- risk flag `flag`, `severity`

There are also few DB-level checks for nonnegative balances, valid point signs by transaction type, payout amount bounds, or valid status transitions.

**Why it matters**

Application code currently enforces most of this. Over time, admin scripts, migrations, failed deploys, or manual DB edits can create impossible states.

**Suggested fix**

- Use Postgres enums or Drizzle enum columns for finite domains.
- Add check constraints:
  - account balances should be nonnegative unless negative balances are intentionally enabled.
  - payout amount must be positive.
  - reward transaction points sign must match transaction type.
  - payout status must be one of known values.
- Add migration tests that try invalid inserts and assert failure.

### 7. Payout manual-review state is not explicit

**Severity:** Medium-high  
**Area:** Payout workflow  
**File:** `src/server/payouts/payoutService.ts`

**Problem**

`requestPayout` detects manual-review risk and inserts risk flags, but the payout itself is still created with `status: 'pending'`.

That means the admin queue cannot cleanly distinguish:

- ordinary pending payout
- pending but risk-flagged/manual-review payout
- blocked payout

**Suggested fix**

Add either:

- `status: 'manual_review'`, or
- `riskStatus: 'clear' | 'manual_review' | 'blocked'`

Then surface risk reasons in the payout queue.

### 8. Payout destination and email verification are missing

**Severity:** Medium-high  
**Area:** Fraud / account safety  
**Files:**  
- `src/server/db/schema.ts`
- `src/pages/api/payouts/request.ts`
- `src/server/payouts/payoutService.ts`

**Problem**

The schema has `isEmailVerified`, `kycStatus`, and `payoutEmail`, but payout requests accept any submitted destination string and do not require verified email or verified payout destination.

**Suggested fix**

Before allowing payout:

- Require `users.isEmailVerified = true`.
- Require payout destination to be verified or locked after first successful payout.
- Add cooldown/reconfirmation for destination changes.
- Block or manual-review users with suspicious country/IP/provider mismatch.
- Enforce KYC state if required for cashout amount or jurisdiction.

### 9. External error messages leak too much detail

**Severity:** Medium  
**Area:** Security / operational hygiene  
**Files:**  
- `src/pages/api/providers/adgem/callback.ts`
- `src/pages/api/providers/bitlabs/callback.ts`
- `src/pages/api/payouts/request.ts`
- `src/pages/api/admin/payouts/update.ts`

**Problem**

Some routes return raw `error.message` to external callers or users. Provider callbacks expose parse/processing details. Payout request errors are redirected into the URL query string.

**Suggested fix**

- Return generic messages externally.
- Log details internally with event IDs.
- For UI redirects, use stable error codes like `?error=insufficient_points`, not raw messages.
- For provider callbacks, store the detailed reason in DB but return provider-compatible simple responses.

### 10. Admin audit logs omit IP address even though schema supports it

**Severity:** Medium  
**Area:** Admin accountability  
**Files:**  
- `src/server/db/schema.ts`
- `src/server/admin/adminService.ts`
- `src/server/payouts/payoutService.ts`
- `src/server/rewards/ledger.ts`
- `src/pages/api/admin/*`

**Problem**

`admin_audit_logs` has `ipAddress`, but admin write paths do not pass request IP into audit records.

**Suggested fix**

- Extract request IP once in admin routes.
- Pass it into service calls.
- Store IP/user-agent in audit logs for sensitive operations.
- Consider logging old/new values consistently for payout and account actions.

## Medium-priority findings

### 11. Session management lacks rotation/revocation depth

**Severity:** Medium  
**Area:** Auth  
**File:** `src/server/auth/sessions.ts`

**Problem**

Sessions are 30 days, server-side, and HMAC-hashed, which is good. Missing pieces:

- No rotation on login-sensitive events.
- No cleanup job for expired sessions.
- No session list/revoke-all for banned or compromised accounts.
- Session cookie name has no `__Host-` prefix.

**Suggested fix**

- Use `__Host-playrewards_session` in production.
- Add periodic deletion of expired sessions.
- On ban/password change, revoke all user sessions.
- Add session `revokedAt` if you want auditability instead of deleting immediately.

### 12. Admin routes have no second-factor or step-up control

**Severity:** Medium  
**Area:** Admin safety  
**Files:**  
- `src/server/auth/guards.ts`
- `src/pages/api/admin/*`

**Problem**

Admin status is a DB boolean. Any stolen admin session can perform payout and balance operations.

**Suggested fix**

- Require 2FA or step-up verification for admin operations.
- Re-authenticate before payout paid/reject/large adjustment.
- Add a maximum adjustment threshold requiring dual approval.

### 13. Hard-coded `site: 'https://example.com'`

**Severity:** Medium  
**Area:** SEO / production config  
**File:** `astro.config.ts`

**Problem**

The Astro site URL is still `https://example.com`. This can affect sitemap, canonical URLs, and SEO metadata.

**Suggested fix**

Use `PUBLIC_SITE_URL` or equivalent environment variable:

```ts
site: process.env.PUBLIC_SITE_URL ?? 'http://localhost:4321'
```

Make production fail fast if the value is still localhost/example.

### 14. Keystatic is enabled unconditionally

**Severity:** Medium  
**Area:** Admin/content surface  
**Files:**  
- `astro.config.ts`
- `keystatic.config.ts`

**Problem**

The Keystatic integration is enabled in the main Astro config, with local storage config. Verify the generated editing route is not reachable in production or without intended controls.

**Suggested fix**

- Gate Keystatic by environment.
- Disable it in production unless actively needed.
- If needed, put it behind admin auth and deployment-level access controls.

### 15. README is stale and conflicts with the branch

**Severity:** Medium  
**Area:** Maintainability  
**File:** `README.md`

**Problem**

README still describes “Astro Business Starter,” says React is not installed, and says tests are “lightweight contact-validation test.” The branch now has React dependencies, auth, DB, rewards, payouts, admin routes, and provider callbacks.

**Suggested fix**

Replace README with branch-specific setup:

- Required env vars.
- DB migration/seed steps.
- Provider callback setup.
- Security notes.
- Test/build commands.
- Production deployment checklist.

### 16. CI coverage is not obvious from the branch

**Severity:** Medium  
**Area:** Quality gates  
**Files:** `package.json`, branch file list

**Problem**

Scripts exist for build, lint, format check, and tests, but no workflow was visible in the changed branch. Without CI, regressions in route auth, ledger logic, and callback idempotency can slip in.

**Suggested fix**

Add CI with:

- install
- format check
- lint
- typecheck/build
- unit tests
- optional DB integration tests with Postgres service

### 17. Integration test closes singleton DB client

**Severity:** Low-medium  
**Area:** Test reliability  
**File:** `src/server/database.integration.test.ts`

**Problem**

The integration test calls `db.$client.end()` while `getDb()` keeps a singleton reference. If later DB-using tests are added in the same process, they can hit a closed client.

**Suggested fix**

Expose a test-only `closeDb()` that closes and clears the singleton, or avoid closing inside one test file if the test runner process still needs the DB client.

### 18. Offerwall launch logging happens on every page render

**Severity:** Low-medium  
**Area:** Analytics/fraud signal quality  
**Files:**  
- `src/pages/earn.astro`
- `src/pages/surveys.astro`
- `src/server/db/queries/providers.ts`

**Problem**

Every SSR render with a configured frame logs an offerwall launch. Refreshes, bots, previewing, or provider tab switching can inflate launch counts.

**Suggested fix**

- Log on explicit user click / frame open, not passive render.
- Add short de-dupe window per user/provider/surface.
- Store a launch session ID and pass it to provider metadata if supported.

### 19. Account settings are read-only and support-dependent

**Severity:** Low-medium  
**Area:** Product operations  
**File:** `src/pages/account/settings.astro`

**Problem**

Users cannot update payout email, username, country, or security settings. This pushes normal account maintenance to support, which will not scale.

**Suggested fix**

Add controlled self-service flows:

- username update
- payout email update with verification
- country change with risk review
- password change
- active sessions/revoke

### 20. Feature flags are static and not environment-aware

**Severity:** Low-medium  
**Area:** Release safety  
**File:** `src/config/features.ts`

**Problem**

Auth, rewards, offerwalls, payouts, admin, analytics, and cookie banner are hard-enabled in source.

**Suggested fix**

Read risky feature flags from environment in production. This gives you an emergency kill switch for payouts, providers, and admin operations.

## Suggested implementation order

1. Add CSRF/origin protection to all state-changing POST routes.
2. Rewrite provider callback processing for DB-backed idempotency and duplicate-safe `200 OK` behavior.
3. Replace process-local rate limiting with shared storage.
4. Split API auth responses from page redirects.
5. Add DB enums/check constraints for status/type/balance domains.
6. Add payout manual-review state and verified payout destination flow.
7. Add production config validation and update README.
8. Add CI and callback concurrency tests.

## Minimal acceptance checklist before production

- [ ] Invalid provider signatures never credit rewards.
- [ ] Duplicate valid callbacks return `200 OK` and credit exactly once.
- [ ] Concurrent duplicate callbacks credit exactly once.
- [ ] Admin POST without CSRF token fails.
- [ ] Non-admin API calls return `403`, not redirect HTML.
- [ ] Rate limits survive process restart and work across instances.
- [ ] Payout cannot be requested by unverified/unreviewed users.
- [ ] Payout destination is verified or manually approved.
- [ ] Admin audit log records admin ID, IP, action, target, before/after, and note.
- [ ] Production build fails if `SESSION_SECRET`, `DATABASE_URL`, site URL, or enabled provider secrets are missing.
- [ ] README contains real PlayRewards setup, not starter text.

## Notes on limitations

I reviewed the branch through GitHub file inspection and branch comparison. I did not run a local build/test because direct cloning from `github.com` was unavailable in the execution environment, and DB setup was intentionally excluded from blockers.
