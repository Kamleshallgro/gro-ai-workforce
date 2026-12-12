# CLAUDE.md — GRO AI WORKFORCE

Guidance for AI assistants working in this repository. Read `PROJECT_STATUS.md` first.

## Project
GRO AI WORKFORCE is the AI workforce and business automation platform for GRO AYURVEDA (Ayurveda company, India). The current branch implements **Module 07A (foundation)**.

## Non-negotiable rules
1. **Never fabricate data or status.** Metrics come from the database. Empty data shows `0`; a failed or disconnected source shows **Unavailable** (`Metric` type in `src/lib/data/metric.ts`). Never hardcode business numbers.
2. **Label unimplemented work honestly.** Use `NotImplementedNotice` and the `status` field in `src/lib/navigation.ts` (`implemented` | `partial` | `planned`). Never build screens that look functional but aren't.
3. **Agents stay disabled.** All 12 agents (GRO-01…GRO-12) are disabled. Only GRO-01, 02, 03 and 12 are Phase 01 eligible; the rest are locked. Enabling requires runtime + approved config + founder approval, and a DB CHECK constraint enforces this. Do not weaken it.
4. **No external communication.** Do not send WhatsApp messages or emails, and do not call paid APIs. The `communication` integrations are locked by a DB constraint.
5. **Do not start automated lead discovery or scraping.**
6. **Data protection.** Leads hold professional/business information only. Never store patient data, health data, personal phone numbers or emails, or government IDs.
7. **Security.** Never hardcode secrets. The web app uses only the anon key + user JWT (RLS enforced). The service-role key must never reach the browser or a `NEXT_PUBLIC_` variable. Authorize every server action with `authorizeAction()` and keep the RLS policies as the second layer.
8. **Emergency pause** is a stored request flag only. Do not claim it is enforced until the worker runtime implements and tests enforcement.
9. Do not merge to `main`, deploy publicly, or buy subscriptions without founder approval.

## Conventions
- TypeScript strict; validate every input with Zod (`src/lib/validation.ts`).
- Server components fetch data with `createClient()` from `src/lib/supabase/server.ts`.
- Mutations are server actions; log user actions with `logActivity()`.
- Forms use `useActionForm()` (`src/components/form.tsx`), which keeps input on validation errors.
- Timezone is Asia/Kolkata; format with the helpers in `src/lib/utils.ts`.
- Mobile-first: test at 360/390/768/1440 px. Tables must scroll inside their own container, never the page.
- New schema changes go in a new timestamped file in `supabase/migrations/` and must pass `npm run db:validate`.
- Keep `src/lib/agents.ts` in sync with the agents seed (a test checks this).

## Before committing
`npm run check` and, when the DB changed, `npm run db:validate`. Report real results only.
