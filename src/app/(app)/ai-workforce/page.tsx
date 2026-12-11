import type { Metadata } from "next";
import { Lock, ShieldAlert } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { ErrorState, NotImplementedNotice } from "@/components/states";
import { StatusBadge } from "@/components/status-badge";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { activationReadiness, phaseLabel, type AgentRow } from "@/lib/agents";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "AI Workforce" };

export default async function AiWorkforcePage() {
  await requireProfile();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("agents")
    .select("id, title, department, description, activation_phase, phase_status, configuration_status, operational_status, runtime_implemented, founder_approved_at")
    .order("id");
  const agents = (data ?? []) as AgentRow[];

  return (
    <>
      <PageHeader title="AI Workforce Registry" description="Permanent identities for the GRO AI workforce. Phase 01 agents: GRO-01, GRO-02, GRO-03 and GRO-12." status="partial" />
      <NotImplementedNotice className="mb-6" title="Agent runtime not implemented" plannedFor="Module 07B">
        Every agent is disabled. Activation requires an implemented worker runtime, tested and approved configuration, and recorded founder approval. These conditions are enforced by a database constraint, so no agent can be switched on from this interface today.
      </NotImplementedNotice>

      {error ? (
        <ErrorState message={error.message} />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {agents.map((a) => {
            const readiness = activationReadiness(a);
            const locked = a.phase_status === "locked";
            return (
              <li key={a.id}>
                <Card className={`flex h-full flex-col p-4 ${locked ? "opacity-75" : ""}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-mono text-xs font-semibold tracking-wider text-gold">{a.id}</p>
                      <h2 className="mt-0.5 text-sm font-semibold leading-snug">{a.title}</h2>
                      <p className="text-xs text-muted">{a.department}</p>
                    </div>
                    {locked ? <Lock className="size-4 shrink-0 text-muted" aria-label="Locked" /> : <ShieldAlert className="size-4 shrink-0 text-warning" aria-label="Disabled" />}
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-foreground/75">{a.description}</p>
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    <Badge variant={locked ? "neutral" : "gold"}>
                      {phaseLabel(a.activation_phase)} · {locked ? "Locked" : "Eligible"}
                    </Badge>
                    <StatusBadge value={a.configuration_status} />
                    <StatusBadge value={a.operational_status} />
                  </div>
                  <div className="mt-auto pt-4">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-muted">Activation blockers</p>
                    <ul className="mt-1.5 space-y-1 text-xs text-foreground/80">
                      {readiness.blockers.map((b) => (
                        <li key={b} className="flex gap-1.5">
                          <span className="text-warning" aria-hidden>
                            •
                          </span>
                          {b}
                        </li>
                      ))}
                    </ul>
                  </div>
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
