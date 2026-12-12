/**
 * Permanent AI workforce identities. The database (migration 0002) is the
 * source of truth for operational state; this registry mirrors identities so
 * the UI and tests can verify consistency. Keep both in sync.
 */
export type AgentDefinition = {
  id: string;
  title: string;
  department: string;
  activationPhase: number;
  phaseStatus: "eligible" | "locked";
};

export const PHASE_01_AGENT_IDS = ["GRO-01", "GRO-02", "GRO-03", "GRO-12"] as const;

export const AGENT_REGISTRY: readonly AgentDefinition[] = [
  { id: "GRO-01", title: "Lead Research Executive", department: "Research", activationPhase: 1, phaseStatus: "eligible" },
  { id: "GRO-02", title: "Data Verification Executive", department: "Research", activationPhase: 1, phaseStatus: "eligible" },
  { id: "GRO-03", title: "Lead Qualification Executive", department: "Sales Operations", activationPhase: 1, phaseStatus: "eligible" },
  { id: "GRO-04", title: "Client Outreach Executive", department: "Sales", activationPhase: 2, phaseStatus: "locked" },
  { id: "GRO-05", title: "AI Sales Executive", department: "Sales", activationPhase: 2, phaseStatus: "locked" },
  { id: "GRO-06", title: "Doctor Relationship Manager", department: "Partnerships", activationPhase: 3, phaseStatus: "locked" },
  { id: "GRO-07", title: "Distributor Development Manager", department: "Partnerships", activationPhase: 3, phaseStatus: "locked" },
  { id: "GRO-08", title: "Follow-up Executive", department: "Sales", activationPhase: 2, phaseStatus: "locked" },
  { id: "GRO-09", title: "Sales Conversion Manager", department: "Sales", activationPhase: 3, phaseStatus: "locked" },
  { id: "GRO-10", title: "Customer Retention Manager", department: "Customer Success", activationPhase: 4, phaseStatus: "locked" },
  { id: "GRO-11", title: "Digital Marketing Manager", department: "Marketing", activationPhase: 4, phaseStatus: "locked" },
  { id: "GRO-12", title: "AI Business Manager", department: "Management", activationPhase: 1, phaseStatus: "eligible" },
];

export type AgentRow = {
  id: string;
  title: string;
  department: string;
  description: string;
  activation_phase: number;
  phase_status: "eligible" | "locked";
  configuration_status: "not_configured" | "configured" | "tested" | "approved";
  operational_status: "disabled" | "enabled" | "paused";
  runtime_implemented: boolean;
  founder_approved_at: string | null;
};

export type ActivationReadiness = {
  canEnable: boolean;
  blockers: string[];
};

/** Mirrors the database CHECK constraint agents_enable_requires_readiness. */
export function activationReadiness(agent: Pick<AgentRow, "phase_status" | "runtime_implemented" | "configuration_status" | "founder_approved_at">): ActivationReadiness {
  const blockers: string[] = [];
  if (agent.phase_status === "locked") blockers.push("Future-phase agent (locked)");
  if (!agent.runtime_implemented) blockers.push("Worker runtime not implemented");
  if (agent.configuration_status !== "approved") blockers.push("Configuration not tested and approved");
  if (!agent.founder_approved_at) blockers.push("Founder approval not recorded");
  return { canEnable: blockers.length === 0, blockers };
}

export function phaseLabel(phase: number): string {
  return `Phase ${String(phase).padStart(2, "0")}`;
}
