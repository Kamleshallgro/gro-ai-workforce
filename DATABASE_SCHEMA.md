# Database Schema

Migrations live in `supabase/migrations/` and are applied in filename order:

| File | Contents |
| --- | --- |
| `…0001_foundation_roles_profiles.sql` | `set_updated_at()`, `roles`, `profiles`, role helper functions, new-user trigger, privilege-escalation guard |
| `…0002_agents.sql` | `agents` (12 seeded identities), `agent_configurations`, agent guard trigger |
| `…0003_leads_research.sql` | `research_campaigns`, `lead_sources`, `leads`, `lead_verifications`, `lead_qualifications` |
| `…0004_operations.sql` | `tasks`, `activity_logs`, `company_knowledge`, `integration_settings`, `system_settings`, `operational_budgets` + defaults |
| `…0005_row_level_security.sql` | RLS enablement, anon revocation, all policies |
| `…0006_security_hardening.sql` | pins `set_updated_at()` search_path; `system_settings` guard (no key renames, clients cannot set `emergency_pause.enforced_by_runtime`) |

## Tables
| Table | Purpose | Notable constraints |
| --- | --- | --- |
| `roles` | `super_admin`, `admin`, `viewer` reference data | fixed ids, unique rank |
| `profiles` | 1:1 with `auth.users` | role FK; trigger blocks role/is_active changes by non-super-admins and super-admin self-demotion |
| `agents` | GRO-01…GRO-12 | `id ~ '^GRO-\d{2}$'`; **enabled only if runtime_implemented AND eligible AND config approved AND founder_approved_at**; locked agents must stay disabled; clients cannot change identity, phase or runtime flag |
| `agent_configurations` | Versioned JSON configs | unique (agent, version); at most one active per agent |
| `research_campaigns` | Research plans | approved/running/paused/completed require `approved_at`; end ≥ start |
| `lead_sources` | Permitted sources | `is_permitted` default false |
| `leads` | Doctor/clinic/distributor business records | type enum; requires org or contact name; email/phone/url/postal formats; **`data_basis` required** (public listing, direct submission, referral, trade event); unique business email |
| `lead_verifications` | Verification events | actor = agent or user |
| `lead_qualifications` | Scores 0–100 and tiers | actor = agent or user |
| `tasks` | Work queue | status/priority enums |
| `activity_logs` | Append-only audit | identity PK; UPDATE/DELETE revoked from clients |
| `company_knowledge` | Approved company info | approved requires `approved_at` |
| `integration_settings` | External service registry | non-secret config only; `secret_ref` holds an env/Vault **name**; **communication integrations cannot be enabled** |
| `system_settings` | Key/value JSON | seeded: company_profile, timezone (Asia/Kolkata), research_preferences, emergency_pause |
| `operational_budgets` | Spend limits (INR) | scope/target consistency; unique per scope+target+period |

All mutable tables have `created_at` / `updated_at` (trigger-maintained) and indexes on their common filters (status, type, FKs, created_at).

## Row Level Security
Helpers (`SECURITY DEFINER`, `search_path=public`): `current_app_role()`, `has_app_access()`, `is_admin()`, `is_super_admin()`. All require an **active** profile.

| Data | Read | Insert/Update | Delete |
| --- | --- | --- | --- |
| roles, agents, agent_configurations, system_settings | any active user | agents: super admin; configs: admin; settings: super admin (admins may update `research_preferences`) | — |
| profiles | self, or admin | self (name only, trigger-guarded); super admin (roles/status) | — |
| leads, lead_sources, verifications, qualifications, campaigns, tasks, knowledge | any active user | admin | super admin |
| activity_logs | any active user | as yourself only (`actor_type='user'`, `actor_user_id=auth.uid()`) | never |
| integration_settings | admin | super admin | — |
| operational_budgets | admin | super admin | super admin |

The `anon` role has no privileges on any table or function in `public`.

## Data protection
Leads hold **professional and business information only**. There are no columns for patient data, health data, personal identifiers or dates of birth, and a test enforces that (`tests/migrations.test.ts`).

## Validating locally
`npm run db:validate` creates a throwaway PostgreSQL cluster, installs a minimal stub of Supabase's `auth` schema and API roles (`supabase/tests/supabase_auth_stub.sql`), applies every migration and runs `supabase/tests/rls_test.sql`. Those tests cover role isolation, privilege escalation, audit-log immutability, agent activation constraints and anon denial.
