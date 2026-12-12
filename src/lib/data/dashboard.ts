import "server-only";
import type { ServerSupabase } from "@/lib/supabase/server";
import { fromCount, ok, unavailable, type Metric } from "./metric";

export type ActivityRow = {
  id: number;
  actor_type: "user" | "agent" | "system";
  action: string;
  entity_type: string | null;
  entity_id: string | null;
  created_at: string;
  actor_agent_id: string | null;
  profiles: { full_name: string | null; email: string } | null;
};

export type AgentStatusSummary = { total: number; enabled: number; disabled: number; paused: number; locked: number; eligible: number };

/** Limits are null when no active budget exists for that period ("not set" is not the same as zero). */
export type BudgetSummary = { configured: number; monthlyLimit: number | null; dailyLimit: number | null; currency: string };

export type SystemHealth = {
  database: Metric<{ latencyMs: number }>;
  authentication: "operational";
  workerRuntime: "not_implemented";
  emergencyPause: Metric<{ requested: boolean; enforced: boolean }>;
};

export type DashboardData = {
  totalLeads: Metric;
  verifiedLeads: Metric;
  qualifiedLeads: Metric;
  doctors: Metric;
  clinics: Metric;
  distributors: Metric;
  pendingVerification: Metric;
  campaigns: Metric;
  activeCampaigns: Metric;
  agents: Metric<AgentStatusSummary>;
  recentActivity: Metric<ActivityRow[]>;
  budgets: Metric<BudgetSummary>;
  health: SystemHealth;
};

export async function getDashboardData(supabase: ServerSupabase, canSeeBudgets: boolean): Promise<DashboardData> {
  const leadCount = () => supabase.from("leads").select("id", { count: "exact", head: true });
  const started = Date.now();

  const [total, verified, qualified, doctors, clinics, distributors, pending, campaigns, activeCampaigns, agentsRes, activityRes, pauseRes, budgetRes] =
    await Promise.all([
      leadCount(),
      leadCount().in("status", ["verified", "qualified"]),
      leadCount().eq("status", "qualified"),
      leadCount().eq("lead_type", "doctor"),
      leadCount().eq("lead_type", "clinic"),
      leadCount().eq("lead_type", "distributor"),
      leadCount().in("status", ["new", "pending_verification"]),
      supabase.from("research_campaigns").select("id", { count: "exact", head: true }),
      supabase.from("research_campaigns").select("id", { count: "exact", head: true }).eq("status", "running"),
      supabase.from("agents").select("operational_status, phase_status"),
      supabase
        .from("activity_logs")
        .select("id, actor_type, action, entity_type, entity_id, created_at, actor_agent_id, profiles:actor_user_id(full_name, email)")
        .order("created_at", { ascending: false })
        .limit(8),
      supabase.from("system_settings").select("value").eq("key", "emergency_pause").maybeSingle(),
      canSeeBudgets
        ? supabase.from("operational_budgets").select("period, limit_amount, currency, is_active").eq("is_active", true)
        : Promise.resolve({ data: null, error: { message: "Visible to admins only" } }),
    ]);
  const latencyMs = Date.now() - started;

  let agents: Metric<AgentStatusSummary>;
  if (agentsRes.error || !agentsRes.data) {
    agents = unavailable(agentsRes.error?.message ?? "No data");
  } else {
    const rows = agentsRes.data as { operational_status: string; phase_status: string }[];
    agents = ok({
      total: rows.length,
      enabled: rows.filter((r) => r.operational_status === "enabled").length,
      disabled: rows.filter((r) => r.operational_status === "disabled").length,
      paused: rows.filter((r) => r.operational_status === "paused").length,
      locked: rows.filter((r) => r.phase_status === "locked").length,
      eligible: rows.filter((r) => r.phase_status === "eligible").length,
    });
  }

  const recentActivity: Metric<ActivityRow[]> = activityRes.error
    ? unavailable(activityRes.error.message)
    : ok((activityRes.data ?? []) as unknown as ActivityRow[]);

  let emergencyPause: SystemHealth["emergencyPause"];
  if (pauseRes.error || !pauseRes.data) {
    emergencyPause = unavailable(pauseRes.error?.message ?? "Setting missing");
  } else {
    const v = pauseRes.data.value as { requested?: boolean; enforced_by_runtime?: boolean };
    emergencyPause = ok({ requested: Boolean(v.requested), enforced: Boolean(v.enforced_by_runtime) });
  }

  let budgets: Metric<BudgetSummary>;
  if (budgetRes.error || !budgetRes.data) {
    budgets = unavailable(budgetRes.error?.message ?? "No data");
  } else {
    const rows = budgetRes.data as { period: string; limit_amount: number | string; currency: string }[];
    const sumFor = (period: string) => {
      const matching = rows.filter((r) => r.period === period);
      return matching.length ? matching.reduce((s, r) => s + Number(r.limit_amount), 0) : null;
    };
    budgets = ok({
      configured: rows.length,
      monthlyLimit: sumFor("monthly"),
      dailyLimit: sumFor("daily"),
      currency: rows[0]?.currency ?? "INR",
    });
  }

  return {
    totalLeads: fromCount(total),
    verifiedLeads: fromCount(verified),
    qualifiedLeads: fromCount(qualified),
    doctors: fromCount(doctors),
    clinics: fromCount(clinics),
    distributors: fromCount(distributors),
    pendingVerification: fromCount(pending),
    campaigns: fromCount(campaigns),
    activeCampaigns: fromCount(activeCampaigns),
    agents,
    recentActivity,
    budgets,
    health: {
      database: total.error ? unavailable(total.error.message) : ok({ latencyMs }),
      authentication: "operational",
      workerRuntime: "not_implemented",
      emergencyPause,
    },
  };
}
