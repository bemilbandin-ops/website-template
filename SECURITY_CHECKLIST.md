# Security Checklist

- [ ] Keep Astro, integrations, pnpm, and GitHub Actions current through reviewed pull requests
- [ ] Run `pnpm audit` and investigate findings; do not apply breaking upgrades blindly
- [ ] Store secrets only in host-managed environment variables, never `PUBLIC_*` or source files
- [ ] Validate and rate-limit form input on the server; add spam protection appropriate to risk
- [ ] Escape or sanitize any future user-authored HTML at its trust boundary
- [ ] Review third-party scripts, embeds, fonts, analytics, maps, and consent requirements
- [ ] Configure least-privilege deployment credentials and branch protection
- [ ] Set host-level headers after testing: Content-Security-Policy, Strict-Transport-Security, X-Content-Type-Options, Referrer-Policy, and Permissions-Policy
- [ ] Use `frame-ancestors` in CSP instead of relying only on X-Frame-Options
- [ ] Document incident, backup, restore, dependency-update, and disclosure owners

Header values depend on the final host and integrations. Start restrictive, test in report-only mode where appropriate, then enforce; do not paste a generic CSP that silently breaks the site.
