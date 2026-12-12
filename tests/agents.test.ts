import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { AGENT_REGISTRY, PHASE_01_AGENT_IDS, activationReadiness, phaseLabel } from "@/lib/agents";

const migration = readFileSync(join(process.cwd(), "supabase/migrations/20261211000002_agents.sql"), "utf8");

describe("AI workforce registry", () => {
  it("has exactly 12 permanent identities GRO-01..GRO-12", () => {
    expect(AGENT_REGISTRY.map((a) => a.id)).toEqual(Array.from({ length: 12 }, (_, i) => `GRO-${String(i + 1).padStart(2, "0")}`));
  });

  it("marks only GRO-01, GRO-02, GRO-03 and GRO-12 as Phase 01 eligible", () => {
    const eligible = AGENT_REGISTRY.filter((a) => a.phaseStatus === "eligible").map((a) => a.id);
    expect(eligible).toEqual([...PHASE_01_AGENT_IDS]);
    expect(AGENT_REGISTRY.filter((a) => a.activationPhase === 1).map((a) => a.id)).toEqual([...PHASE_01_AGENT_IDS]);
  });

  it("matches the database seed exactly", () => {
    for (const a of AGENT_REGISTRY) {
      const row = new RegExp(`\\('${a.id}',\\s*'${a.id}',\\s*'${a.title}',\\s*'${a.department}',\\s*'[^']*',\\s*${a.activationPhase},\\s*'${a.phaseStatus}'\\)`);
      expect(migration, `${a.id} seed row`).toMatch(row);
    }
  });

  it("seeds every agent disabled (column defaults, never overridden)", () => {
    expect(migration).toMatch(/operational_status\s+text not null default 'disabled'/);
    expect(migration).not.toMatch(/'enabled'\s*\)\s*[,;]/);
  });

  it("blocks activation until runtime, approval and eligibility exist", () => {
    const fresh = activationReadiness({ phase_status: "eligible", runtime_implemented: false, configuration_status: "not_configured", founder_approved_at: null });
    expect(fresh.canEnable).toBe(false);
    expect(fresh.blockers).toHaveLength(3);
    const locked = activationReadiness({ phase_status: "locked", runtime_implemented: true, configuration_status: "approved", founder_approved_at: "2026-01-01" });
    expect(locked.canEnable).toBe(false);
    const ready = activationReadiness({ phase_status: "eligible", runtime_implemented: true, configuration_status: "approved", founder_approved_at: "2026-01-01" });
    expect(ready.canEnable).toBe(true);
  });

  it("formats phase labels", () => {
    expect(phaseLabel(1)).toBe("Phase 01");
  });
});
