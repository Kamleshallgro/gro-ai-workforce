# Project Status — Module 07A (Foundation)

_Last updated: 2026-12-11 · Branch: `claude/clever-bohr-x8u6oz` · Not merged to `main`._

## Business documentation
**Missing.** No business documents (product catalogue, brand guidelines, sales policies, qualification criteria, target regions) were present in the repository. Only a one-line README existed. The work here is the non-business-specific software foundation. Agent descriptions, qualification defaults (min score 60) and integration placeholders are generic and need founder review. The Company Knowledge Base is empty and is where this material should go.

## Working functionality (database-backed)
| Area | Status |
| --- | --- |
| Authentication | Email/password sign-in via Supabase, cookie sessions with middleware refresh, secure sign-out, invite/recovery callback, and a setup-required state when credentials are missing. Public sign-up is not offered. |
| Authorization | Super Admin / Admin / Viewer roles. Server-side checks on every page and action, plus RLS in the database. |
| Super Admin Dashboard | Live counts for leads, verified, qualified, pending, doctor, clinic and distributor networks, campaigns, agent status, recent activity, budgets and system health. Unknown values show as **Unavailable**. |
| AI Workforce registry | 12 permanent identities with phase, configuration and operational status, plus activation blockers. All agents are disabled. |
| Doctor / Clinic / Distributor databases | List, search, filter, paginate, manual entry (Admin+) with business-data confirmation, and status updates. |
| Lead Research | All-types lead list plus manual entry. Automation is labelled not active. |
| Research Campaigns | Create drafts (Admin+), founder approval (Super Admin), cancel. Execution is labelled not implemented. |
| Task Queue | Manual tasks and status updates. Agent processing is labelled not implemented. |
| Company Knowledge Base | Draft entries and founder approval. |
| Reports | Leads by type and by status (Recharts) with a table view. |
| Activity Logs | Append-only audit trail, paginated. |
| API Integrations | Read-only registry showing real status (nothing connected). |
| Settings | User profile, company profile, research preferences, global daily/monthly budgets, Asia/Kolkata timezone, integration status, emergency pause *request*, user roles and activation. |

## Not implemented (labelled in the UI)
- Agent worker runtime. Agents cannot run.
- Automated lead discovery and verification/qualification automation.
- CRM pipeline management (stage counts only).
- Agent configuration editor (the table exists).
- Emergency pause **enforcement**. Only the request flag is stored.
- API usage metering and actual spend tracking.
- External integrations (AI model, places directory, WhatsApp, email). None are connected; communication channels are locked.
- Advanced analytics and exports.
- Password reset UI (use the Supabase dashboard / recovery email for now).

## Verification performed (2026-12-12, PR #1 follow-up)
| Check | Result |
| --- | --- |
| `npm install` | OK |
| `npm run typecheck` | Pass (0 errors) |
| `npm run lint` | Pass (0 problems) |
| `npm test` (Vitest) | 62/62 pass |
| `npm run build` | Pass (Next.js 15.5.29) |
| `npm audit` | 0 vulnerabilities (postcss pinned to ≥ 8.5.35 via `overrides`) |
| `npm run db:validate` | All 6 migrations apply on PostgreSQL 16 with a stubbed `auth` schema, and the RLS/constraint behaviour tests pass |
| GitHub Actions CI (`.github/workflows/ci.yml`) | typecheck, lint, unit tests, build, migrations/RLS; runs on every PR. E2E browser tests are local-only |
| `npm run test:e2e` | 312/312 browser checks pass (two consecutive runs) at 360/390/768/1440 px, including the final-audit phase (`e2e/audit-phase.mjs`): every form saves and persists, validation keeps input, duplicate rejection, approvals, role change, viewer restrictions, loading/empty/error states, 360 px overflow |

**Limits of this verification:** no real Supabase project was available. The database was validated on plain PostgreSQL 16 with a minimal stub of Supabase's `auth` schema. Browser tests ran against a test-only HTTP mock of the Supabase Auth/REST API (`e2e/mock-supabase.mjs`), which checks UI, routing and the auth flow but not real Supabase behaviour. The first run against a real project should be verified manually (see `SETUP_GUIDE.md`).

## Known limitations
- **No route-level loading skeleton in the app area.** Root cause of the earlier "stuck on Saving…" bug: in production builds, any Suspense boundary above the page segment of the `(app)` group (the group `loading.tsx`, per-route `loading.tsx` files, or a `<Suspense>` around `{children}` in the layout) made the refresh after a server action never commit. React stayed suspended with no ping, even though the server response had arrived in full. This was reproduced on Next.js 15.5.29 and 16.5.1, and confirmed by bisection (settings save 0/5 with the boundary, 5/5 without). The fix removes the boundary. Saves now refresh in place with `router.refresh()`, with no full page reload. Nav links show a pending spinner (`useLinkStatus`) during slow navigations. Do not add a `loading.tsx` or Suspense above pages in `(app)` without re-running `npm run test:e2e`, which includes a regression check.
- The Supabase client is untyped. Generate `Database` types with the Supabase CLI once a project exists.
- Dashboard counts use separate `count` queries (fine at foundation scale; consider a SQL view/RPC later).
- Fonts (Inter) are fetched from Google Fonts at build time.
