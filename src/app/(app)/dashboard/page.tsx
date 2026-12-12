import type { Metadata } from "next";
import Link from "next/link";
import {
  Activity,
  BadgeCheck,
  Bot,
  Building2,
  Clock,
  Cpu,
  Database,
  PauseCircle,
  ShieldCheck,
  Star,
  Stethoscope,
  Target,
  Truck,
  Users,
} from "lucide-react";
import { SimpleBarChart } from "@/components/charts/bar-chart";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { EmptyState, ErrorState, UnavailableValue } from "@/components/states";
import { StatusBadge } from "@/components/status-badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireProfile } from "@/lib/auth";
import { getDashboardData } from "@/lib/data/dashboard";
import { canWrite } from "@/lib/roles";
import { createClient } from "@/lib/supabase/server";
import { formatCurrency, formatDateTime, humanize } from "@/lib/utils";

export const metadata: Metadata = { title: "Dashboard" };

function HealthRow({ icon: Icon, label, children }: { icon: typeof Database; label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2.5">
      <span className="flex min-w-0 items-center gap-2 text-sm text-foreground/90">
        <Icon className="size-4 shrink-0 text-muted" aria-hidden />
        <span className="truncate">{label}</span>
      </span>
      <span className="shrink-0">{children}</span>
    </div>
  );
}

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const [profile, { denied }] = await Promise.all([requireProfile(), searchParams]);
  const supabase = await createClient();
  const d = await getDashboardData(supabase, canWrite(profile.role));

  const networkData =
    d.doctors.status === "ok" && d.clinics.status === "ok" && d.distributors.status === "ok"
      ? [
          { label: "Doctors", value: d.doctors.value },
          { label: "Clinics", value: d.clinics.value },
          { label: "Distributors", value: d.distributors.value },
        ]
      : null;
  const networkTotal = networkData?.reduce((s, r) => s + r.value, 0) ?? 0;

  return (
    <>
      <PageHeader title="Super Admin Dashboard" description="Live platform metrics from the database. Empty datasets show zero; disconnected services show as unavailable." />

      {denied ? <ErrorState className="mb-6" title="Access denied" message="Your role does not permit access to that page." /> : null}

      <section aria-label="Lead metrics" className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
        <StatCard label="Total leads" metric={d.totalLeads} icon={Users} />
        <StatCard label="Verified leads" metric={d.verifiedLeads} icon={BadgeCheck} accent="emerald" hint="Status verified or qualified" />
        <StatCard label="Qualified leads" metric={d.qualifiedLeads} icon={Star} />
        <StatCard label="Pending verification" metric={d.pendingVerification} icon={Clock} hint="Status new or pending verification" />
        <StatCard label="Doctor network" metric={d.doctors} icon={Stethoscope} accent="emerald" />
        <StatCard label="Clinic network" metric={d.clinics} icon={Building2} accent="emerald" />
        <StatCard label="Distributor network" metric={d.distributors} icon={Truck} accent="emerald" />
        <StatCard label="Research campaigns" metric={d.campaigns} icon={Target} hint={d.activeCampaigns.status === "ok" ? `${d.activeCampaigns.value} running` : undefined} />
      </section>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Professional network</CardTitle>
            <CardDescription>Lead records by type</CardDescription>
          </CardHeader>
          <CardContent>
            {!networkData ? (
              <ErrorState message="Network counts are unavailable." />
            ) : networkTotal === 0 ? (
              <EmptyState title="No leads yet" description="Add leads manually from the Doctor, Clinic or Distributor databases. Automated research is not active." />
            ) : (
              <SimpleBarChart data={networkData} ariaLabel={`Leads by type: ${networkData.map((r) => `${r.label} ${r.value}`).join(", ")}`} />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              AI agent status
              <Link href="/ai-workforce" className="text-xs font-normal text-gold hover:underline">
                View registry
              </Link>
            </CardTitle>
            <CardDescription>All agents stay disabled until runtime, testing and founder approval.</CardDescription>
          </CardHeader>
          <CardContent>
            {d.agents.status === "ok" ? (
              <dl className="grid grid-cols-2 gap-3 text-sm">
                {[
                  ["Registered", d.agents.value.total],
                  ["Enabled", d.agents.value.enabled],
                  ["Disabled", d.agents.value.disabled],
                  ["Phase 01 eligible", d.agents.value.eligible],
                  ["Future-phase locked", d.agents.value.locked],
                  ["Paused", d.agents.value.paused],
                ].map(([k, v]) => (
                  <div key={k} className="rounded-lg border border-border bg-background/40 p-3">
                    <dt className="text-[11px] text-muted">{k}</dt>
                    <dd className="mt-1 text-lg font-semibold tabular-nums">{v}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <ErrorState message={d.agents.reason} />
            )}
          </CardContent>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>System health</CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-border">
            <HealthRow icon={Database} label="Database">
              {d.health.database.status === "ok" ? <StatusBadge value="connected" label={`Connected · ${d.health.database.value.latencyMs} ms`} /> : <StatusBadge value="error" label="Unavailable" />}
            </HealthRow>
            <HealthRow icon={ShieldCheck} label="Authentication">
              <StatusBadge value="connected" label="Operational" />
            </HealthRow>
            <HealthRow icon={Cpu} label="Agent worker runtime">
              <StatusBadge value="disabled" label="Not implemented" />
            </HealthRow>
            <HealthRow icon={PauseCircle} label="Emergency pause">
              {d.health.emergencyPause.status === "ok" ? (
                <StatusBadge value={d.health.emergencyPause.value.requested ? "paused" : "disabled"} label={d.health.emergencyPause.value.requested ? "Requested (not enforced)" : "Not requested"} />
              ) : (
                <UnavailableValue reason={d.health.emergencyPause.reason} />
              )}
            </HealthRow>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>API usage</CardTitle>
            <CardDescription>External API calls made by the platform</CardDescription>
          </CardHeader>
          <CardContent>
            <UnavailableValue reason="No external APIs are connected and no usage ledger exists yet." />
            <p className="mt-2 text-xs text-muted">No AI or data APIs are connected in Module 07A, so there is no usage to report.</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Operational costs</CardTitle>
            <CardDescription>Budget limits configured in Settings</CardDescription>
          </CardHeader>
          <CardContent>
            {d.budgets.status === "ok" ? (
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between gap-2">
                  <dt className="text-muted">Monthly limit</dt>
                  <dd className="tabular-nums">{d.budgets.value.monthlyLimit === null ? <span className="text-muted">Not set</span> : formatCurrency(d.budgets.value.monthlyLimit, d.budgets.value.currency)}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-muted">Daily limit</dt>
                  <dd className="tabular-nums">{d.budgets.value.dailyLimit === null ? <span className="text-muted">Not set</span> : formatCurrency(d.budgets.value.dailyLimit, d.budgets.value.currency)}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-muted">Actual spend</dt>
                  <dd>
                    <UnavailableValue reason="Spend tracking requires connected integrations (future module)." />
                  </dd>
                </div>
              </dl>
            ) : (
              <UnavailableValue reason={d.budgets.reason} />
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="mt-4">
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            Recent activity
            <Link href="/activity-logs" className="text-xs font-normal text-gold hover:underline">
              All logs
            </Link>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {d.recentActivity.status !== "ok" ? (
            <ErrorState message={d.recentActivity.reason} />
          ) : d.recentActivity.value.length === 0 ? (
            <EmptyState icon={Activity} title="No activity recorded yet" />
          ) : (
            <ul className="divide-y divide-border">
              {d.recentActivity.value.map((a) => (
                <li key={a.id} className="flex flex-col gap-0.5 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                  <span className="min-w-0 text-sm">
                    <span className="font-medium text-foreground">{humanize(a.action.replace(/\./g, " "))}</span>
                    <span className="text-muted"> · {a.actor_agent_id ?? a.profiles?.full_name ?? a.profiles?.email ?? humanize(a.actor_type)}</span>
                  </span>
                  <time className="shrink-0 text-xs text-muted" dateTime={a.created_at}>
                    {formatDateTime(a.created_at)}
                  </time>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <p className="mt-6 flex items-center gap-1.5 text-xs text-muted">
        <Bot className="size-3.5" aria-hidden /> Times shown in Asia/Kolkata (IST).
      </p>
    </>
  );
}
