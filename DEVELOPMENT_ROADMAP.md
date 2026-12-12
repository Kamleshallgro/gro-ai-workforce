# Development Roadmap

## Module 07A — Foundation ✅ (this branch, pending founder review)
Auth & roles, schema + RLS, agent registry (disabled), lead databases, dashboard, settings, docs, tests.

## Module 07B — Phase 01 agent runtime (proposed)
1. **Business inputs from the founder:** product catalogue, brand guide, target regions, lead qualification criteria, permitted data sources. Load them into the Knowledge Base and approve.
2. **Worker runtime:** a server-side job runner (e.g. Supabase Edge Functions / queue + worker) that claims `tasks`, writes `activity_logs` as `actor_type='agent'`, and **checks `system_settings.emergency_pause` before every step**. Includes tests that prove the pause is enforced. Only then set `enforced_by_runtime`.
3. **Agent configuration editor** on `agent_configurations` (versioned, test-run, approve).
4. **GRO-02 Data Verification** (lowest risk first): verify manually entered leads against permitted public sources, recording `lead_verifications`.
5. **GRO-03 Lead Qualification:** score against approved criteria and write `lead_qualifications`.
6. **GRO-12 AI Business Manager:** daily summary reports (internal only).
7. **GRO-01 Lead Research:** only after a permitted, terms-compliant data source is approved and budgeted.
8. **Usage & cost ledger:** record API calls and cost per agent and integration, enforce `operational_budgets`, and show actual spend on the dashboard.
9. Generated Supabase types; a server-side service-role client for workers only.
10. Activation per agent: runtime flag set by deployment → config approved → founder approval recorded → enable.

## Phase 02+
Outreach (GRO-04/05/08) with consent and opt-out handling, CRM pipeline board, WhatsApp/email integrations (requires legal review and founder approval), relationship management (GRO-06/07/09), retention and marketing (GRO-10/11), advanced analytics and exports.
