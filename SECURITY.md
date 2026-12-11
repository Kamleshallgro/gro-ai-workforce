# Security

## Authentication
- Supabase Auth, email + password. Sessions live in HTTP cookies managed by `@supabase/ssr`.
- `middleware.ts` refreshes the session on each request and validates it with `auth.getUser()` (a server round-trip, not the unverified `getSession()`).
- No public sign-up. Users are invited from the Supabase dashboard and start as **Viewer**.
- Sign-in errors are generic ("Invalid email or password.") so they don't reveal which accounts exist.
- Post-login redirects accept only same-origin relative paths; `//` and backslash forms are rejected (open-redirect protection).
- If the profile lookup fails (database outage), the app shows a "service unavailable" error. It never treats this as "no access" or grants access.
- Sign-out revokes the session server-side and clears cookies.
- Missing or placeholder env values produce an explicit **Setup required** state. There is no fallback or bypass.

## Authorization (defence in depth)
1. **Middleware:** unauthenticated requests to protected routes go to `/login`.
2. **Server components:** `requireProfile(role)` in the protected layout and on role-restricted pages.
3. **Server actions:** `authorizeAction(role)` before any write.
4. **Database RLS:** every table has RLS enabled, policies check the active profile's role, and anon has no grants.

Escalation guards in the database: users cannot change their own role or active state, super admins cannot demote or deactivate themselves, and clients cannot alter agent identity or set `runtime_implemented`. Clients also cannot rename `system_settings` keys or set `emergency_pause.enforced_by_runtime` (migration 0006). Trigger functions pin `search_path`.

## Secrets
- `.env.example` contains placeholders only. `.env*` files are git-ignored.
- The browser receives only `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Both are safe to expose because RLS protects the data.
- The **service-role key is not used** by the web app. If future workers need it, it must stay in server-only environment variables (never `NEXT_PUBLIC_`).
- `integration_settings.secret_ref` stores only the *name* of an env var or Vault secret, never a secret value (enforced by pattern `^[A-Z0-9_]+$`).

## Dependencies
`npm audit` reports 0 vulnerabilities at the final audit; `postcss` is pinned via `overrides`.

## Input validation
All form input is parsed with Zod on the server (`src/lib/validation.ts`). The database repeats key checks with CHECK constraints. Search terms are sanitised before they reach PostgREST filters.

## Headers
`X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, a restrictive `Permissions-Policy`, and no `X-Powered-By`. `robots: noindex`.

## Audit
User actions are written to `activity_logs`, which is append-only for clients.

## Safety scope (Module 07A)
No outbound communication (communication integrations are locked by a DB constraint), no agent execution (blocked by a DB constraint), no automated discovery, no paid API calls.

## Recommended before production
- Enable leaked-password protection and MFA for admins in Supabase Auth.
- Set the Supabase **Site URL** / redirect URLs to the production domain only.
- Add a Content-Security-Policy once third-party origins are known.
- Add rate limiting on the login endpoint (Supabase has built-in limits; review them).
- Review policies with `supabase db lint` / the Security Advisor.

## Reporting
Report vulnerabilities privately to the GRO AYURVEDA founder. Do not open public issues.
