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

## Verification performed (2026-12-11, final audit)
| Check | Result |
| --- | --- |
| `npm install` | OK |
| `npm run typecheck` | Pass (0 errors) |
| `npm run lint` | Pass (0 problems) |
| `npm test` (Vitest) | 62/62 pass |
| `npm run build` | Pass (Next.js 15.5.29) |
| `npm audit` | 0 vulnerabilities (postcss pinned to ≥ 8.5.35 via `overrides`) |
| `npm run db:validate` | All 6 migrations apply on PostgreSQL 16 with a stubbed `auth` schema, and the RLS/constraint behaviour tests pass |
| `npm run test:e2e` | 311/311 browser checks pass at 360/390/768/1440 px, including the final-audit phase (`e2e/audit-phase.mjs`): every form saves and persists, validation keeps input, duplicate rejection, approvals, role change, viewer restrictions, loading/empty/error states, 360 px overflow |

**Limits of this verification:** no real Supabase project was available. The database was validated on plain PostgreSQL 16 with a minimal stub of Supabase's `auth` schema. Browser tests ran against a test-only HTTP mock of the Supabase Auth/REST API (`e2e/mock-supabase.mjs`), which checks UI, routing and the auth flow but not real Supabase behaviour. The first run against a real project should be verified manually (see `SETUP_GUIDE.md`).

## Known limitations
- **Full page reload after every successful save.** In production builds (Next.js 15.5.29 and also 16.5.1), re-rendering the current route after a server action (`revalidatePath` or `router.refresh()`) sometimes never committed, which left forms stuck on "Saving…". This was reproduced 0/5 on Settings. The cause sits inside Next.js/React RSC handling and was not resolved. Mitigation: after a successful mutation, the form reloads the page and shows the success message as a flash banner (`src/components/form.tsx`). This is now 5/5 in the production build. Validation errors still render in place without reloading, and input is kept.
- The Supabase client is untyped. Generate `Database` types with the Supabase CLI once a project exists.
- Dashboard counts use separate `count` queries (fine at foundation scale; consider a SQL view/RPC later).
- Fonts (Inter) are fetched from Google Fonts at build time.
