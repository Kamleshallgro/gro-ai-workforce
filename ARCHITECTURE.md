# Architecture

## Overview
```
Browser (mobile / desktop)
   │  HTTPS, Supabase auth cookies
Next.js 15 App Router (Node runtime)
   ├─ middleware.ts ─ env check → setup-required | session refresh (getUser) → login redirect
   ├─ (auth)/login ─ server action signIn / signOut
   ├─ (app)/layout ─ requireProfile(): server-side role check, AppShell
   ├─ (app)/<module>/page.tsx ─ server components that query Supabase with the user JWT
   └─ server actions ─ authorizeAction(role) → Zod validation → insert/update → logActivity → client router.refresh() on success (no Suspense/loading.tsx above (app) pages; see PROJECT_STATUS.md)
   │  anon key + user JWT (never the service role)
Supabase
   ├─ Auth (email/password; invites from the dashboard)
   └─ Postgres with Row Level Security on every table
```
Authorization happens twice: in the app (`requireProfile` / `authorizeAction`) and in the database (RLS policies calling `is_admin()` / `is_super_admin()`). If the app check is ever missed, RLS still blocks the write.

## Directory layout
```
src/
  app/
    (auth)/login/          sign-in page, form, actions (signIn, signOut)
    (app)/                 protected modules (layout enforces auth)
      dashboard/ ai-workforce/ lead-research/ doctors/ clinics/ distributors/
      crm-pipeline/ research-campaigns/ task-queue/ knowledge-base/
      reports/ activity-logs/ integrations/ settings/
      lead-actions.ts ops-actions.ts settings/actions.ts
    auth/callback/         PKCE code exchange for email links
    setup-required/        shown when Supabase env is missing or invalid
    access-pending/        signed in but no active profile
  components/
    ui/                    shadcn-style primitives (button, card, badge, input, sheet, table…)
    layout/                AppShell (collapsible sidebar + mobile drawer), nav, user menu
    leads/ ops/ charts/    feature components
    states.tsx             Empty / Error / NotImplemented / Unavailable
  lib/
    env.ts                 Zod env validation (rejects placeholders)
    auth.ts                getAuthState, requireProfile, authorizeAction
    roles.ts agents.ts navigation.ts validation.ts utils.ts
    supabase/              server client + middleware session handling
    data/                  query helpers; Metric type (ok | unavailable)
  middleware.ts
supabase/
  migrations/              versioned SQL (apply in order)
  tests/                   auth stub + RLS behaviour tests (local PostgreSQL)
e2e/                       browser UI validation harness + test-only Supabase mock
tests/                     Vitest unit/component tests
```

## Key design decisions
- **No fabricated values.** Data helpers return `Metric<T>`, either `{status:"ok", value}` or `{status:"unavailable", reason}`. The UI renders zero only for a real zero.
- **Honest module status.** `NAV_ITEMS[].status` drives the page badges and the "Soon" nav tag. `NotImplementedNotice` explains each gap.
- **Agent safety lives in the database.** CHECK constraints stop any agent from being enabled without runtime, approval and eligibility, and a trigger blocks clients from flipping `runtime_implemented`.
- **Forms** use `useActionForm()` (onSubmit + transition) so input survives validation errors (React 19 auto-resets `<form action>` forms).
- **Mobile.** Below `lg` a top bar + Radix drawer replaces the sidebar. Below `md` lists render as cards; tables scroll inside their own container. Inputs are 16px on mobile to stop iOS zoom.
- **Timezone.** All formatting uses `Asia/Kolkata` explicitly, whatever the server's timezone.
