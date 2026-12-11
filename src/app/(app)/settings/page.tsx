import { ActionForm } from "@/components/form";
import type { Metadata } from "next";
import Link from "next/link";
import { AlertOctagon, Bot, Building2, Clock, PlugZap, Search, Users, Wallet, UserCircle } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { ErrorState, NotImplementedNotice } from "@/components/states";
import { StatusBadge } from "@/components/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireProfile } from "@/lib/auth";
import { ROLE_LABELS, canWrite, isRole, isSuperAdmin } from "@/lib/roles";
import { createClient } from "@/lib/supabase/server";
import { formatDateTime } from "@/lib/utils";
import { changeUserRole, setUserActive } from "./actions";
import { BudgetForm, CompanyProfileForm, EmergencyPauseForm, ResearchPreferencesForm, RoleSelect, UserProfileForm, type CompanyProfile, type ResearchPreferences } from "./forms";

export const metadata: Metadata = { title: "Settings" };

function Section({ id, icon: Icon, title, description, children }: { id: string; icon: typeof Users; title: string; description?: string; children: React.ReactNode }) {
  return (
    <Card id={id} className="scroll-mt-20">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Icon className="size-4 text-gold" aria-hidden />
          {title}
        </CardTitle>
        {description ? <CardDescription>{description}</CardDescription> : null}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

const DEFAULT_COMPANY: CompanyProfile = { company_name: "GRO AYURVEDA", website: "https://groayurveda.com", industry: "Ayurveda", country: "India", support_email: null, address: null };
const DEFAULT_PREFS: ResearchPreferences = { target_lead_types: ["doctor", "clinic", "distributor"], target_regions: [], require_manual_verification: true, min_qualification_score: 60, daily_research_limit: 0 };

export default async function SettingsPage() {
  const profile = await requireProfile();
  const superAdmin = isSuperAdmin(profile.role);
  const admin = canWrite(profile.role);
  const supabase = await createClient();

  const [settingsRes, budgetsRes, agentsRes, integrationsRes, usersRes] = await Promise.all([
    supabase.from("system_settings").select("key, value, updated_at"),
    admin ? supabase.from("operational_budgets").select("period, limit_amount, alert_threshold_pct").eq("scope", "global") : Promise.resolve({ data: [], error: null }),
    supabase.from("agents").select("id, title, configuration_status, operational_status, phase_status").order("id"),
    admin ? supabase.from("integration_settings").select("provider, display_name, status") : Promise.resolve({ data: [], error: null }),
    superAdmin ? supabase.from("profiles").select("id, email, full_name, role, is_active, created_at").order("created_at") : Promise.resolve({ data: [], error: null }),
  ]);

  const settings = new Map((settingsRes.data ?? []).map((s) => [s.key as string, s.value as unknown]));
  const company = { ...DEFAULT_COMPANY, ...((settings.get("company_profile") as Partial<CompanyProfile>) ?? {}) };
  const prefs = { ...DEFAULT_PREFS, ...((settings.get("research_preferences") as Partial<ResearchPreferences>) ?? {}) };
  const timezone = (settings.get("timezone") as string | undefined) ?? "Asia/Kolkata";
  const pause = (settings.get("emergency_pause") as { requested?: boolean; reason?: string | null; requested_at?: string | null } | undefined) ?? {};
  const budgets = (budgetsRes.data ?? []) as { period: "daily" | "monthly"; limit_amount: number | string; alert_threshold_pct: number }[];
  const budgetFor = (p: "daily" | "monthly") => budgets.find((b) => b.period === p);

  return (
    <>
      <PageHeader title="Settings" description="Platform configuration. Changes are saved to the database and recorded in the activity log." status="implemented" />
      {settingsRes.error ? <ErrorState className="mb-4" message={settingsRes.error.message} /> : null}

      <nav aria-label="Settings sections" className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        {[
          ["#user", "My profile"],
          ["#company", "Company"],
          ["#agents", "Agents"],
          ["#research", "Research"],
          ["#budgets", "Budgets"],
          ["#timezone", "Timezone"],
          ["#integrations", "Integrations"],
          ["#pause", "Emergency pause"],
          ...(superAdmin ? [["#users", "Users"]] : []),
        ].map(([href, label]) => (
          <a key={href} href={href} className="shrink-0 rounded-full border border-border bg-card px-3 py-1.5 text-xs text-muted hover:border-border-strong hover:text-foreground">
            {label}
          </a>
        ))}
      </nav>

      <div className="flex flex-col gap-4">
        <Section id="user" icon={UserCircle} title="User profile" description={`Signed in as ${ROLE_LABELS[profile.role]}.`}>
          <UserProfileForm fullName={profile.full_name} email={profile.email} />
        </Section>

        <Section id="company" icon={Building2} title="Company profile">
          <CompanyProfileForm value={company} editable={superAdmin} />
        </Section>

        <Section id="agents" icon={Bot} title="Agent configuration" description="Configuration editing becomes available with the agent runtime.">
          <NotImplementedNotice className="mb-3" title="Agent configuration editor not implemented" plannedFor="Module 07B">
            The <code>agent_configurations</code> table is ready (versioned, one active configuration per agent). The editor will be built alongside the runtime so configurations can be tested before approval.
          </NotImplementedNotice>
          {agentsRes.error ? (
            <ErrorState message={agentsRes.error.message} />
          ) : (
            <ul className="divide-y divide-border">
              {(agentsRes.data ?? []).map((a) => (
                <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                  <span className="min-w-0">
                    <span className="font-mono text-xs text-gold">{a.id}</span> <span className="text-foreground/90">{a.title}</span>
                  </span>
                  <span className="flex gap-1.5">
                    <StatusBadge value={a.phase_status} />
                    <StatusBadge value={a.configuration_status} />
                    <StatusBadge value={a.operational_status} />
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section id="research" icon={Search} title="Research preferences" description="Defaults for research campaigns. Automated research is not active.">
          <ResearchPreferencesForm value={prefs} editable={admin} />
        </Section>

        <Section id="budgets" icon={Wallet} title="Operational budgets" description="Spending limits for future AI and API usage. Spend tracking and enforcement arrive with integrations.">
          {!admin ? (
            <p className="text-sm text-muted">Visible to Admins and Super Admins.</p>
          ) : budgetsRes.error ? (
            <ErrorState message={budgetsRes.error.message} />
          ) : superAdmin ? (
            <div className="flex flex-col gap-3">
              {(["monthly", "daily"] as const).map((p) => {
                const b = budgetFor(p);
                return <BudgetForm key={p} period={p} limit={b ? Number(b.limit_amount) : null} threshold={b?.alert_threshold_pct ?? 80} />;
              })}
            </div>
          ) : (
            <ul className="text-sm">
              {(["monthly", "daily"] as const).map((p) => {
                const b = budgetFor(p);
                return (
                  <li key={p} className="flex justify-between py-1">
                    <span className="capitalize text-muted">{p}</span>
                    <span>{b ? `₹${Number(b.limit_amount).toLocaleString("en-IN")}` : "Not set"}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </Section>

        <Section id="timezone" icon={Clock} title="Timezone">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <Badge variant="gold">{timezone}</Badge>
            <span className="text-muted">India Standard Time (UTC+05:30). All dates and times in the platform use this timezone.</span>
          </div>
        </Section>

        <Section id="integrations" icon={PlugZap} title="API integration status">
          {!admin ? (
            <p className="text-sm text-muted">Visible to Admins and Super Admins.</p>
          ) : (
            <>
              <ul className="divide-y divide-border">
                {(integrationsRes.data ?? []).map((i) => (
                  <li key={i.provider} className="flex items-center justify-between gap-2 py-2 text-sm">
                    <span>{i.display_name}</span>
                    <StatusBadge value={i.status} />
                  </li>
                ))}
              </ul>
              <Button asChild variant="link" className="mt-2 px-0 text-gold">
                <Link href="/integrations">Open API Integrations</Link>
              </Button>
            </>
          )}
        </Section>

        <Section id="pause" icon={AlertOctagon} title="Global emergency pause">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <StatusBadge value={pause.requested ? "paused" : "disabled"} label={pause.requested ? "Pause requested" : "Not requested"} />
            <StatusBadge value="disabled" label="Enforcement: not implemented" />
            {pause.requested_at ? <span className="text-xs text-muted">since {formatDateTime(pause.requested_at)}</span> : null}
          </div>
          <NotImplementedNotice className="mb-3" title="This control records a request only" plannedFor="Module 07B">
            The emergency pause is not operational. It stores a pause request in the database that the future worker runtime must check before every action. Until that runtime is implemented and its enforcement tested, this switch does not stop anything — although today nothing is running: all agents are disabled.
          </NotImplementedNotice>
          {superAdmin ? <EmergencyPauseForm requested={Boolean(pause.requested)} reason={pause.reason ?? null} /> : <p className="text-xs text-muted">Only a Super Admin can request an emergency pause.</p>}
        </Section>

        {superAdmin ? (
          <Section id="users" icon={Users} title="Users and roles" description="New users sign in after being invited from the Supabase dashboard and start as Viewers.">
            {usersRes.error ? (
              <ErrorState message={usersRes.error.message} />
            ) : (
              <ul className="divide-y divide-border">
                {(usersRes.data ?? []).map((u) => {
                  const self = u.id === profile.id;
                  return (
                    <li key={u.id} className="flex flex-col gap-2 py-3 md:flex-row md:items-center md:justify-between">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">
                          {u.full_name || u.email} {self ? <span className="text-xs text-muted">(you)</span> : null}
                        </p>
                        <p className="truncate text-xs text-muted">{u.email}</p>
                      </div>
                      {self ? (
                        <Badge variant="gold" className="self-start md:self-auto">{isRole(u.role) ? ROLE_LABELS[u.role] : u.role}</Badge>
                      ) : (
                        <div className="flex flex-wrap items-center gap-2">
                          <ActionForm action={changeUserRole} className="flex items-center gap-2">
                            <input type="hidden" name="user_id" value={u.id} />
                            <RoleSelect defaultValue={u.role} />
                            <Button type="submit" size="sm" variant="outline">
                              Set role
                            </Button>
                          </ActionForm>
                          <ActionForm action={setUserActive}>
                            <input type="hidden" name="user_id" value={u.id} />
                            <input type="hidden" name="active" value={u.is_active ? "false" : "true"} />
                            <Button type="submit" size="sm" variant={u.is_active ? "ghost" : "success"}>
                              {u.is_active ? "Deactivate" : "Activate"}
                            </Button>
                          </ActionForm>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </Section>
        ) : null}
      </div>
    </>
  );
}
