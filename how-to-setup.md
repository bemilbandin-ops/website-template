# PlayRewards setup guide

This guide explains how to turn this repository into a working PlayRewards installation. It is written for someone who has not set up a database, user system, or payout operation before.

Offerwall/provider setup is intentionally excluded. Leave the offerwall-related variables in `.env.example` empty until you handle that separately.

## Read this first: what the application does and does not do

PlayRewards is a server-rendered Astro application. It needs:

1. A Node.js server that stays running.
2. A PostgreSQL database.
3. A permanent session secret.
4. An administrator account.
5. A real-world process for sending approved payouts.

The repository already contains:

- User registration and login.
- Password hashing with bcrypt.
- Database-backed login sessions.
- User reward balances and a transaction ledger.
- Manual payout requests.
- An administrator area for users, balance adjustments, payouts, and audit logs.
- User banning and basic payout-risk flags.
- Database migrations.
- Validation and basic request rate limiting.

The repository does **not** currently contain:

- Automated PayPal transfers or gift-card delivery.
- Any Stripe integration. Stripe is not required for the current product because users are not buying anything.
- Email verification.
- Password-reset emails or a forgot-password page.
- Multi-factor authentication.
- A user profile editor.
- KYC/identity-verification workflows, despite the database containing a `kyc_status` field.
- A shared production rate limiter for multiple server instances.
- Automated cleanup of expired sessions.
- Transactional email delivery.
- An analytics provider. The cookie component stores a choice, but no analytics service is connected.
- A database health-check endpoint or an error-monitoring service.
- Automatic database backups controlled by this application.
- A stored PayPal transaction ID or gift-card delivery ID on payout records.
- Automated user data export/deletion.

Those missing items are explained later so you know which are launch blockers and which can wait.

## How the pieces fit together

```text
Visitor's browser
      |
      | HTTPS
      v
Astro/Node application
      |
      | DATABASE_URL
      v
PostgreSQL database
      |
      +-- users and sessions
      +-- reward balances and ledger entries
      +-- payout requests
      +-- admin audit logs and risk flags

Administrator
      |
      +-- reviews a payout in /admin/payouts
      +-- sends money outside PlayRewards
      +-- records the result in PlayRewards
```

PlayRewards records who should be paid and protects the points during review. It does not itself move money.

## 1. Install the required software

### Required

- Git.
- Node.js 22. The repository enforces Node 22 through `.nvmrc`, `.npmrc`, and `package.json`.
- pnpm 10.33.0.
- Access to a PostgreSQL database.

Confirm your tools in PowerShell:

```powershell
node --version
pnpm --version
git --version
```

The Node result must begin with `v22.`. If this computer uses nvm-windows, run:

```powershell
nvm use 22
```

Install the project dependencies from the project root:

```powershell
pnpm install --frozen-lockfile
```

If `--frozen-lockfile` reports that the lockfile is out of date during active development, use `pnpm install`, review the resulting `pnpm-lock.yaml` change, and commit it intentionally.

## 2. Create the PostgreSQL database

PostgreSQL is where every user, session, reward balance, payout, and admin action is stored. The app will not support login or payouts without it.

### Recommended beginner option: managed PostgreSQL with Neon

A managed database avoids maintaining a PostgreSQL server yourself. Neon is one compatible option; another managed PostgreSQL provider is also fine.

1. Create a Neon account and project using the [Neon getting-started guide](https://neon.com/docs/get-started/signing-up).
2. Name the project something obvious, such as `playrewards`.
3. Keep separate `production` and `development` branches/databases. Never use real customer data for routine development.
4. Open the project dashboard and select **Connect**.
5. Select the application role and database.
6. Enable **Connection pooling** for the application connection. Neon documents pooled connection strings [here](https://neon.com/docs/connect/connection-pooling).
7. Copy the complete connection string. It will resemble:

```text
postgresql://USERNAME:PASSWORD@HOST-pooler.REGION.aws.neon.tech/DATABASE?sslmode=require
```

Do not copy the example above literally. Use the value generated for your project.

Treat this connection string like a password. Anyone with it may be able to read or change your customer and payment records.

### Alternative: local PostgreSQL for development

Use this only for local development. A database on your computer is not a production database unless you also manage networking, TLS, updates, backups, monitoring, and failover.

1. Install PostgreSQL from [postgresql.org](https://www.postgresql.org/download/windows/).
2. During installation, save the password chosen for the `postgres` administrator.
3. Open `psql` or the Query Tool in pgAdmin.
4. Create a dedicated application role and database:

```sql
CREATE USER playrewards_app WITH PASSWORD 'replace-with-a-strong-password';
CREATE DATABASE playrewards OWNER playrewards_app;
```

5. Your local connection string is then similar to:

```text
postgresql://playrewards_app:YOUR_PASSWORD@localhost:5432/playrewards
```

If the password contains characters such as `@`, `:`, `/`, `?`, or `#`, they must be URL-encoded. Using a password manager-generated alphanumeric password for local development avoids that beginner-unfriendly problem.

## 3. Create the environment file

Environment variables are settings and secrets supplied to the application without putting them in source code.

Create `.env` from the example:

```powershell
Copy-Item .env.example .env
```

The repository's `.gitignore` excludes `.env` and `.env.*`. Still check before every commit that `.env` is not staged:

```powershell
git status --short
```

Generate a strong session secret:

```powershell
node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"
```

Copy the result into `.env`. Do not reuse the example value and do not paste the result into chat, tickets, or screenshots.

Use this non-offerwall section as your starting `.env`:

```dotenv
PUBLIC_SITE_URL=http://localhost:4321
PUBLIC_SUPPORT_EMAIL=you@your-real-domain.example

DATABASE_URL=postgresql://YOUR_REAL_DATABASE_CONNECTION_STRING
SESSION_SECRET=YOUR_GENERATED_RANDOM_SECRET

REWARD_POINTS_PER_USD=1000
REWARD_MIN_CASHOUT_USD=5
REWARD_PENDING_HOLD_DAYS=1
REWARD_ALLOW_NEGATIVE_BALANCE=false

ADMIN_EMAIL=admin@your-real-domain.example
ADMIN_PASSWORD=use-a-long-unique-password
```

Keep the offerwall variables from `.env.example` blank. Do not delete their names if you want the example file to remain useful later.

### Environment-variable reference

| Variable                        | Secret?                 | What it does                                                        | Important warning                                                                                                                         |
| ------------------------------- | ----------------------- | ------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `PUBLIC_SITE_URL`               | No                      | The public base URL used by brand/application configuration.        | Change it to `https://your-domain.example` in production.                                                                                 |
| `PUBLIC_SUPPORT_EMAIL`          | No                      | Displays a support email and mail link.                             | It does not send email or create a support inbox. Create that mailbox separately.                                                         |
| `DATABASE_URL`                  | **Yes**                 | Connects the application and migration tools to PostgreSQL.         | Use different databases for development, testing, staging, and production.                                                                |
| `SESSION_SECRET`                | **Yes**                 | HMAC-signs/hashes session tokens before database lookup.            | Keep one stable production value. Changing it logs everyone out.                                                                          |
| `REWARD_POINTS_PER_USD`         | Operationally sensitive | Defines how many points equal one USD.                              | Choose before launch. Changing it changes the cash interpretation of existing balances.                                                   |
| `REWARD_MIN_CASHOUT_USD`        | Operationally sensitive | Sets the minimum cashout.                                           | Minimum points equals this value multiplied by points per USD.                                                                            |
| `REWARD_PENDING_HOLD_DAYS`      | No                      | Intended pending-reward hold duration.                              | **Currently unused by any scheduler or confirmation flow. Changing it has no effect.**                                                    |
| `REWARD_ALLOW_NEGATIVE_BALANCE` | No                      | Allows chargebacks to push available points below zero when `true`. | Leave `false` unless you have designed and tested debt recovery.                                                                          |
| `ADMIN_EMAIL`                   | No, but sensitive       | Tells the seed script which user to create or promote to admin.     | It is not checked during every login.                                                                                                     |
| `ADMIN_PASSWORD`                | **Yes**                 | Password used only when the seed script creates a brand-new admin.  | It does not automatically update an existing user's password. Remove it from production settings after seeding if it is no longer needed. |

Variables beginning with `PUBLIC_` may be exposed to browser code. Never put database passwords, API secrets, or session secrets in a `PUBLIC_` variable.

## 4. Apply the database schema

The database starts empty. A migration creates the tables, indexes, and foreign keys expected by the application.

In the PowerShell session used for setup, assign the connection string so command-line tools definitely receive it:

```powershell
$env:DATABASE_URL = "paste-your-real-connection-string-here"
pnpm db:migrate
```

Always set `DATABASE_URL` explicitly before migration and Studio commands. `drizzle.config.ts` contains a local-development fallback (`postgres://postgres:postgres@localhost:5432/playrewards`); relying on that fallback can migrate the wrong database.

Expected result: Drizzle completes without an error. Notices about a schema or migration table already existing can be normal on later runs.

Do not run `pnpm db:generate` as a substitute. The commands have different jobs:

- `pnpm db:generate` creates a new migration file after a developer changes `src/server/db/schema.ts`.
- `pnpm db:migrate` applies committed migration files to a database.

For initial setup, use `pnpm db:migrate`.

### Confirm that the migration worked

Open the database browser:

```powershell
pnpm db:studio
```

You should see at least these tables:

- `users`
- `sessions`
- `reward_accounts`
- `reward_transactions`
- `payout_requests`
- `admin_audit_logs`
- `user_risk_flags`

Close Studio when finished. Avoid leaving production database tools open unnecessarily.

## 5. Create the first administrator

The admin area uses a normal database user with `is_admin = true`. There is no separate hard-coded admin login.

### First-time setup

Keep `DATABASE_URL`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` set in the current PowerShell session:

```powershell
$env:DATABASE_URL = "paste-your-real-connection-string-here"
$env:ADMIN_EMAIL = "admin@your-real-domain.example"
$env:ADMIN_PASSWORD = "use-a-long-unique-password"
pnpm seed
```

Alternatively, if all three values are in `.env`, explicitly ask `tsx` to load that file:

```powershell
pnpm exec tsx --env-file=.env scripts/seed.ts
```

The script does one of two things:

- If the email does not exist, it creates the user, hashes the supplied password, creates the reward account, and enables admin access.
- If the email already exists, it enables admin access on that existing user. In this case, the supplied `ADMIN_PASSWORD` is **not** applied; the user keeps their existing login password.

Log in at:

```text
http://localhost:4321/account/login
```

Then open:

```text
http://localhost:4321/admin
```

### Important admin-password limitation

There is no password-change or password-reset screen. Running the seed script again does not change the password of an existing user.

If you lose the only admin password, do not directly replace `password_hash` with plain text. The column must contain a bcrypt hash. Have a developer add a safe reset command or create/promote a new admin through a controlled maintenance process.

Use a password manager, a unique password, and a dedicated admin account. Do not use the same account for ordinary reward activity.

## 6. Start and test the application locally

Astro loads `.env` during local development:

```powershell
pnpm dev
```

Open `http://localhost:4321`.

Test this minimum flow:

1. Open `/account/register` in a private/incognito browser window.
2. Register a non-admin test account using a test email.
3. Confirm that registration redirects to `/dashboard`.
4. Log out.
5. Log in again.
6. Confirm that the dashboard loads.
7. Log in with the admin account.
8. Confirm that `/admin`, `/admin/users`, `/admin/payouts`, and `/admin/audit-log` load.

Registration creates the user and an empty reward account in one database transaction. If either insert fails, both are rolled back.

## 7. Understand users and sessions

### Registration

The current registration rules are:

- Email must be syntactically valid.
- Password must contain 8 to 200 characters.
- Optional username must contain 3 to 24 lowercase letters, numbers, or underscores.
- Email and username are unique in the database.
- The email is normalized to lowercase.
- Five registration attempts per IP per hour are allowed by the current process-local limiter.

Passwords are hashed with bcrypt at cost 12. Plain-text passwords are not stored.

### Login sessions

- A random 64-character token is issued after login or registration.
- Only an HMAC-SHA256 hash of the token is stored in the database.
- The browser cookie is `HttpOnly`, `SameSite=Lax`, and becomes `Secure` in production.
- Sessions last 30 days.
- Logout deletes the current database session and cookie.

Expired session rows are ignored during login checks but are not automatically deleted. Schedule this query daily or weekly after you have a safe production job runner:

```sql
DELETE FROM sessions WHERE expires_at < NOW();
```

Do not schedule destructive SQL until you have tested it against a non-production database and confirmed that your backup/restore process works.

### Banned users

An administrator can ban or unban a user from the admin user page. A reason of at least 10 characters is required, and the action is written to `admin_audit_logs`.

A banned user cannot use authenticated routes. Do not delete financial records merely to block an account; ban it instead so the audit history remains available.

## 8. Configure reward values before real users join

With the defaults:

```text
1 USD = 1,000 points
Minimum cashout = 5 USD
Minimum cashout points = 1,000 × 5 = 5,000 points
```

The payout USD amount is calculated when the payout request is created:

```text
amountUsd = amountPoints / REWARD_POINTS_PER_USD
```

Choose the conversion rate before launch. Changing `REWARD_POINTS_PER_USD` after users earn points can silently change the real-money value of their existing balances and minimum cashout. If a future business decision requires a conversion change, treat it as a planned financial migration, not a casual environment-variable edit.

Leave `REWARD_ALLOW_NEGATIVE_BALANCE=false` unless you have a documented collections/debt policy and tests for the resulting user experience.

`REWARD_PENDING_HOLD_DAYS` currently has no operational effect. There is no background scheduler that automatically confirms a reward after that number of days.

## 9. Set up and operate payouts safely

### What “payment” means in this repository

The app supports **outgoing rewards payouts**, not incoming customer payments.

The available payout methods are:

- `paypal`
- `gift_card_manual`

Both are manual. Selecting PayPal does not call PayPal. Selecting gift card does not create or email a gift card.

### Create the external accounts

For PayPal:

1. Create a separate PayPal Business account for the business.
2. Complete PayPal's identity, email, and bank-account confirmation.
3. Enable strong login security and multi-factor authentication on the PayPal account.
4. Keep enough balance to cover approved payouts and fees.
5. Restrict access to the smallest possible number of operators.

PayPal's current Payouts prerequisites and access process are documented in [PayPal Standard Payouts](https://developer.paypal.com/docs/payouts/standard/). PayPal may require approval for Payouts features. You can still begin with individual manual payments through the business account if permitted for your account and jurisdiction.

For gift cards:

1. Choose legitimate gift-card issuers that support your users' countries.
2. Create a business purchasing account where appropriate.
3. Save invoices and receipts outside this application.
4. Never paste unused gift-card codes into ordinary notes, tickets, chat, or the PlayRewards audit log.

### What happens when a user requests a payout

1. The server validates that the amount is a positive whole number.
2. It checks the configured minimum cashout.
3. It evaluates basic risk signals.
4. It creates a `payout_requests` row with status `pending`.
5. It immediately moves the requested points from `available_points` to `locked_points`.
6. It writes an internal `payout_lock` reward transaction.

Locking prevents the user from requesting or spending the same points twice while you review the payout.

### Exact manual payout procedure

Open `/admin/payouts` and process one request at a time.

#### Step 1: Review

Check:

- The PlayRewards payout ID.
- User email.
- Method and destination.
- Points and calculated USD amount.
- User account age and history.
- Risk flags and failed activity.
- Whether a prior external payment already exists for this payout ID.

Maintain a separate reconciliation record containing at least:

| Field                             | Why                                                                  |
| --------------------------------- | -------------------------------------------------------------------- |
| PlayRewards payout ID             | Prevents paying the same request twice.                              |
| User email/user ID                | Identifies the account.                                              |
| Destination                       | Confirms where money was sent.                                       |
| Points and USD amount             | Confirms the conversion.                                             |
| External transaction/reference ID | Proves the external transfer.                                        |
| Operator                          | Shows who sent it.                                                   |
| Sent time                         | Supports investigation and accounting.                               |
| External status                   | Distinguishes submitted, successful, failed, returned, or unclaimed. |

The application does not yet store the external transaction ID. Until that is implemented, an access-controlled accounting sheet or bookkeeping system is required.

#### Step 2: Approve in PlayRewards

Click **Approve** only after deciding that the payout is legitimate.

Approval changes the status from `pending` to `approved` and writes an audit log. It does not move money and does not remove the locked points.

#### Step 3: Send the external payment

For PayPal, sign in to the real PayPal Business account by navigating there yourself. Do not follow payment links supplied by users.

Before submitting, compare all of these again:

- Recipient destination.
- Amount.
- Currency.
- PlayRewards payout ID in your reconciliation record.

Send the payment, then copy PayPal's transaction/reference ID into the external reconciliation record.

For a gift card, purchase the correct region/currency card, deliver it through a secure channel, and store the purchase/delivery reference in the reconciliation record.

#### Step 4: Confirm the external result

Do not assume that “submitted” means “paid.” Confirm success in PayPal or the gift-card vendor.

PayPal documents statuses such as pending, success, unclaimed, refunded, failed, on hold, blocked, denied, and returned in its [payout processing reference](https://developer.paypal.com/docs/payouts/standard/reference/payment-processing/).

#### Step 5: Mark paid in PlayRewards

Click **Mark paid** only after the external provider confirms a successful transfer/delivery.

This action:

- Requires the PlayRewards request to be `approved`.
- Moves the request to `paid`.
- Removes the amount from `locked_points`.
- Writes an admin audit entry.

It cannot be safely undone through the current admin interface.

### Rejection and external failure

- Rejecting a `pending` or `approved` request releases the locked points back to the user's available balance.
- A rejection note of at least 10 characters is required.
- If the external transfer fails before any money leaves your account, reject the request with a precise note.
- If money was sent and later returned/refunded, investigate and reconcile the external record before changing PlayRewards. The current status model has no dedicated `returned` or `refunded` status.
- Never reject merely to “reset” an uncertain payment. First prove what happened externally, or you could release points after the user was already paid.

### Automated PayPal payouts are not configured by environment variables

Do not add `PAYPAL_CLIENT_ID` and `PAYPAL_CLIENT_SECRET` and expect the current code to pay users. No current source file reads those variables.

A safe automated integration requires development work, including:

1. PayPal sandbox and live applications.
2. Server-only client ID and secret handling.
3. PayPal Payouts account approval.
4. A database migration for external batch/item IDs and provider statuses.
5. An idempotency rule using the immutable PlayRewards payout ID.
6. A `processing` state between approved and paid.
7. Verified webhooks or server-side status polling.
8. Correct handling for success, pending, unclaimed, failed, denied, blocked, returned, and refunded payments.
9. Automatic reconciliation without completing locked points too early.
10. Retry behavior that cannot send the same payout twice.
11. Sandbox integration tests and a deliberately small live test.
12. Admin visibility into external IDs and error messages without exposing secrets.

PayPal's API integration starts with its [Payouts API guide](https://developer.paypal.com/docs/payouts/standard/integrate-api/). Do not automate live money movement until the full state machine and reconciliation fields exist.

## 10. Understand the main database tables

| Table                 | Purpose                                                                                                             |
| --------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `users`               | Login identity, bcrypt password hash, admin/banned flags, profile placeholders, and timestamps.                     |
| `sessions`            | Hashed login tokens, expiry, IP, and user agent. Deleting these logs sessions out.                                  |
| `reward_accounts`     | Current available, pending, lifetime, and locked point totals. One row per user.                                    |
| `reward_transactions` | Append-style financial/reward history including credits, chargebacks, payout locks/releases, and admin adjustments. |
| `payout_requests`     | User cashout request, destination, calculated USD amount, status, and processing timestamps.                        |
| `admin_audit_logs`    | Records admin bans, balance adjustments, and payout decisions.                                                      |
| `user_risk_flags`     | Records fraud/risk reasons that need review.                                                                        |

Never “fix” a user's balance by editing only `reward_accounts`. Use the admin adjustment flow so a matching transaction and audit log are created.

Avoid deleting users. Several user-owned tables cascade on deletion, which may erase records you need for accounting, disputes, fraud review, or legal retention. Build a reviewed anonymization/retention workflow before offering account deletion.

## 11. Database migrations after initial setup

When a developer changes `src/server/db/schema.ts`:

1. Generate a migration:

   ```powershell
   pnpm db:generate
   ```

2. Review the new SQL file in `drizzle/migrations/`.
3. Back up or snapshot the database.
4. Apply it to a development database:

   ```powershell
   pnpm db:migrate
   ```

5. Run the full test/check sequence.
6. Apply it to staging and verify.
7. Apply it to production before starting code that depends on the new schema.

Commit both the schema change and generated migration. Never edit production tables manually and then forget to add an equivalent migration.

## 12. Backups and restore testing

Backups are only useful if you can restore them.

### Managed database

Enable the provider's backup/history feature and learn its restore procedure before launch. Neon supports branch history and point-in-time restore; availability and retention depend on the current plan. See [Neon restore-window settings](https://neon.com/docs/manage/projects) and [PostgreSQL connection pooling](https://neon.com/docs/connect/connection-pooling).

Before every production migration:

1. Confirm the latest backup/snapshot time.
2. Create a fresh restore point if the provider supports it.
3. Write down who owns rollback decisions.
4. Apply the migration.
5. Verify login, admin, balances, and payout queries.

### Portable PostgreSQL dump

If PostgreSQL client tools are installed, create a custom-format dump:

```powershell
pg_dump --format=custom --no-owner --no-acl --file="playrewards-$(Get-Date -Format yyyyMMdd-HHmmss).dump" "$env:DATABASE_URL"
```

Store backups encrypted and access-controlled. A dump contains email addresses, payout destinations, IP addresses, and financial records.

Test restoration into a separate empty test database, never directly over production:

```powershell
$env:RESTORE_DATABASE_URL = "connection-string-for-an-empty-test-database"
pg_restore --no-owner --no-acl --dbname="$env:RESTORE_DATABASE_URL" .\playrewards-BACKUP-TIME.dump
```

PostgreSQL's official [backup](https://www.postgresql.org/docs/current/backup-dump.html) and [pg_restore](https://www.postgresql.org/docs/current/app-pgrestore.html) documentation describe these tools in detail.

Minimum policy before real money:

- Automatic managed backups or scheduled dumps.
- A documented retention period.
- At least one restore test performed by the person responsible for incidents.
- A backup before every migration.
- No backups stored in the Git repository.

## 13. Production deployment

This repository uses Astro's standalone Node adapter. It is not a static-only site because login, database, admin, and payout routes execute on the server.

### Hosting requirements

Choose a host that supports:

- A continuously running Node.js 22 process.
- Server-side environment variables.
- Outbound PostgreSQL connections.
- HTTPS and a custom domain.
- Persistent logs or integration with a logging service.
- A pre-deploy/release command for migrations, or a controlled way to run them manually.

Build:

```powershell
pnpm install --frozen-lockfile
pnpm build
```

Start the production server:

```powershell
$env:HOST = "0.0.0.0"
$env:PORT = "4321"
node .\dist\server\entry.mjs
```

On Linux-based hosting, the equivalent start command is:

```bash
HOST=0.0.0.0 PORT=4321 node ./dist/server/entry.mjs
```

This follows Astro's current [standalone Node deployment documentation](https://docs.astro.build/en/guides/integrations-guide/node/).

### Required production edits/settings

1. Change `site: 'https://example.com'` in `astro.config.ts` to the real HTTPS origin. This controls canonical URLs and sitemap generation.
2. Set `PUBLIC_SITE_URL` to the same origin without a trailing path.
3. Set every production environment variable in the host's secret/settings dashboard.
4. Set variables for both build and runtime when the host separates those environments.
5. Use the production database connection string, not development.
6. Use a production-only `SESSION_SECRET` that remains stable across deploys.
7. Run `pnpm db:migrate` against production before starting the new version.
8. Seed the production admin once, verify login, and then remove `ADMIN_PASSWORD` from persistent host settings if it is not needed by an ongoing job.
9. Configure HTTPS at the host/reverse proxy. Secure cookies depend on production HTTPS.
10. Confirm the host forwards the real client IP in `X-Forwarded-For`, because login, registration, payout rate limits, session records, and audit context use it.

### Run one application instance initially

The current rate limiter is an in-memory JavaScript `Map`. It resets whenever the app restarts and is not shared between server instances.

Until that limiter is replaced with Redis or a database-backed implementation:

- Run one application instance.
- Also configure host/proxy-level rate limits.
- Do not describe the current limiter as strong distributed abuse protection.

Running multiple instances is possible for normal application behavior, but an attacker receives a separate rate-limit allowance from each instance.

## 14. Email, support, and account recovery

`PUBLIC_SUPPORT_EMAIL` only displays an address and creates a `mailto:` link. Create the real mailbox separately and monitor it.

No transactional email provider is connected. As a result:

- `is_email_verified` remains false and is not enforced.
- Users cannot verify ownership of an email address.
- Users cannot reset forgotten passwords.
- Payout/account alerts are not sent.
- Admin alerts for new payout requests are not sent.

Before a broad public launch, implement at least:

1. Transactional email provider integration.
2. Email-verification tokens with short expiry and one-time use.
3. Password-reset tokens with short expiry and one-time use.
4. Generic responses that do not reveal whether an email is registered.
5. Rate limits on verification and reset requests.
6. Session invalidation after a password reset.
7. Templates for verification, reset, payout requested, payout approved/rejected, and payout completed.

Do not put an email API secret in a `PUBLIC_` environment variable.

## 15. Analytics and cookie notice

The current cookie notice saves `accepted` or `declined` in browser local storage and emits a browser event. No analytics script listens to that event.

If you are not adding analytics yet, set `analytics: false` in `src/config/features.ts` so users are not asked to consent to a service that does not exist.

If analytics is added later:

1. Do not load it before consent where consent is legally required.
2. Load it only after the accepted event/stored choice.
3. Update the privacy policy with the actual provider, data, purpose, retention, and opt-out method.
4. Test both accept and decline paths.

## 16. Security and compliance work still needed

This is an engineering checklist, not legal or tax advice. Rewards, payouts, personal data, minors, sanctions, KYC, and tax reporting rules vary by country. Get advice for every country in which you allow users before sending real money.

### Launch blockers before real-money public use

- Decide and document eligible countries, minimum age, currencies, fees, and payout terms.
- Decide whether your business must perform KYC, sanctions screening, tax reporting, or identity verification.
- Add email verification and password reset.
- Add multi-factor authentication for administrators and protect the external payout account with MFA immediately.
- Replace or supplement the process-local rate limiter with shared storage and edge/proxy controls.
- Add CSRF review/protection for state-changing user and admin forms.
- Add an external payout ID and provider-status fields to the database.
- Add monitoring for server errors, failed database connections, suspicious login volume, and payout failures.
- Add automated backups and prove restoration.
- Add a secure incident-response and payout-reconciliation process.
- Review retention/deletion rules before processing account-deletion requests.
- Configure and test security headers listed in `SECURITY_CHECKLIST.md`.

### Secrets rules

- Never commit `.env`.
- Never expose `DATABASE_URL`, `SESSION_SECRET`, PayPal credentials, or email API credentials through `PUBLIC_*` variables.
- Use separate secrets for development, staging, and production.
- Give production database credentials only to the production app and authorized operators.
- Rotate a secret immediately if it appears in Git, logs, screenshots, chat, or tickets.
- Remember that rotating `SESSION_SECRET` invalidates all current sessions.

### User data and accounting records

The database stores personal and operational data including emails, payout destinations, IP addresses, user agents, balances, and admin actions.

Define:

- Why each value is stored.
- Who can access it.
- How long it is retained.
- How users request correction/export/deletion.
- Which financial/fraud records must legally be retained.
- How backups age out deleted or anonymized data.

Do not grant general database access to support staff. Use the application admin screens and least-privilege accounts.

## 17. CI and real database tests

The GitHub Actions workflow runs linting, formatting, tests, and builds. However, `src/server/database.integration.test.ts` skips its PostgreSQL checks when `DATABASE_URL` is missing.

For real database coverage in CI, add a disposable PostgreSQL service and run migrations before tests. A developer can adapt this example in `.github/workflows/ci.yml`:

```yaml
jobs:
  quality:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:17
        env:
          POSTGRES_USER: postgres
          POSTGRES_PASSWORD: postgres
          POSTGRES_DB: playrewards_test
        ports:
          - 5432:5432
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5
    env:
      DATABASE_URL: postgresql://postgres:postgres@localhost:5432/playrewards_test
      SESSION_SECRET: ci-only-not-a-production-secret
    steps:
      # Existing checkout, pnpm, Node, and install steps remain here.
      - run: pnpm db:migrate
      - run: pnpm test
```

The CI password above is only for a disposable container on the isolated CI runner. Never reuse it for a remotely reachable or production database.

## 18. Verification commands

Use Node 22, then run:

```powershell
pnpm test
pnpm lint
pnpm check
pnpm build
git diff --check
```

Read the test summary. A line similar to this means the database integration test did **not** run:

```text
SKIP DATABASE_URL is not set
```

To verify the actual PostgreSQL accounting paths, set a disposable test database URL, run migrations, and run tests again:

```powershell
$env:DATABASE_URL = "connection-string-for-disposable-test-database"
pnpm db:migrate
pnpm test
```

Never point destructive or experimental testing at the production database.

## 19. Troubleshooting

### `DATABASE_URL is required`

The app process cannot see the variable.

1. Confirm `.env` exists in the project root for `pnpm dev`.
2. Confirm the name is exactly `DATABASE_URL`.
3. Restart the dev server after changing `.env`.
4. For command-line scripts, set `$env:DATABASE_URL` in the same PowerShell window.

### Login always returns to the login page

Check:

- Database migration completed.
- `SESSION_SECRET` exists.
- The same `SESSION_SECRET` is used by every request/deployment instance.
- The database is reachable.
- The account is not banned.
- Production is using HTTPS so the secure cookie can be stored and sent.

### `/admin` redirects to `/dashboard`

The logged-in database user does not have `is_admin = true`. Run the seed process for the exact same normalized email, log out, and log in again.

### Seed says admin enabled but the new environment password does not work

The email already existed. The seed script promoted the account but intentionally kept its existing password. Use that user's original password. There is no reset flow yet.

### Migration succeeds locally but production errors mention missing columns/tables

The production migration was not applied to the same database used by the production app. Compare the host's `DATABASE_URL`, run `pnpm db:migrate` in the production environment, then restart/redeploy.

### A user has available points but cannot request payout

Check:

- Whole-number amount.
- Minimum points calculation.
- Available versus locked points.
- Account risk flags.
- Request rate limit.
- Whether an earlier payout already locked the points.

### An approved payout failed externally

Do not mark it paid. Confirm the provider did not debit/send funds, record the provider failure in your reconciliation record, then reject the PlayRewards payout with a clear note so locked points are released.

### Build works but production does not see environment variables

Astro's Node adapter does not load a production `.env` for you automatically. Configure environment variables through the hosting platform or start the process with a secure environment loader. Ensure the variables exist at runtime, not only during build.

## 20. Final setup checklist

### Local development

- [ ] Node 22 and pnpm installed.
- [ ] Dependencies installed.
- [ ] Separate development PostgreSQL database created.
- [ ] `.env` created and not tracked by Git.
- [ ] Strong `SESSION_SECRET` generated.
- [ ] `pnpm db:migrate` completed.
- [ ] Admin seeded and login tested.
- [ ] Registration, login, logout, dashboard, and admin pages tested.
- [ ] Full verification commands run.

### Before staging

- [ ] Staging database is separate from development and production.
- [ ] Staging migrations applied.
- [ ] Reward conversion/minimum finalized.
- [ ] Manual payout procedure rehearsed with test data.
- [ ] Backup and restore tested.
- [ ] Error monitoring/log ownership assigned.
- [ ] CI runs its PostgreSQL integration test instead of skipping it.

### Before real-money production

- [ ] Real domain and `astro.config.ts` site value configured.
- [ ] Production environment variables configured securely.
- [ ] Production database migration and backup completed.
- [ ] Dedicated admin and external payout accounts protected with MFA.
- [ ] PayPal Business/gift-card operations and reconciliation process ready.
- [ ] Email verification and password reset implemented.
- [ ] Shared/edge rate limiting and CSRF review completed.
- [ ] External payout transaction IDs can be recorded reliably.
- [ ] Monitoring, backups, restore, incident response, and rollback tested.
- [ ] Privacy, terms, tax, age, geography, KYC, sanctions, and retention requirements reviewed by qualified professionals.
- [ ] A deliberately small real payout is completed and reconciled before increasing volume.

## Key project files

- `.env.example` — environment-variable template.
- `astro.config.ts` — production origin, Node adapter, and build mode.
- `drizzle.config.ts` — migration configuration.
- `drizzle/migrations/` — committed database migrations.
- `scripts/seed.ts` — creates/promotes the administrator.
- `src/server/db/schema.ts` — database table definitions.
- `src/server/db/client.ts` — PostgreSQL connection.
- `src/server/auth/` — passwords, sessions, users, and authorization guards.
- `src/server/rewards/ledger.ts` — all balance transitions and ledger writes.
- `src/server/payouts/payoutService.ts` — payout request/approve/reject/paid logic.
- `src/server/fraud/` — current rate limiting and risk rules.
- `src/pages/api/admin/` — protected admin mutation endpoints.
- `SECURITY_CHECKLIST.md` — security review reminders.
- `LAUNCH_CHECKLIST.md` — general release checklist.
