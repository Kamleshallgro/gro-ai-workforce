import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const dir = join(process.cwd(), "supabase/migrations");
const sql = readdirSync(dir)
  .filter((f) => f.endsWith(".sql"))
  .sort()
  .map((f) => readFileSync(join(dir, f), "utf8"))
  .join("\n");
const code = sql.replace(/--.*$/gm, "");

const TABLES = [
  "profiles", "roles", "agents", "agent_configurations", "leads", "lead_sources", "lead_verifications",
  "lead_qualifications", "research_campaigns", "tasks", "activity_logs", "company_knowledge",
  "integration_settings", "system_settings", "operational_budgets",
];

describe("database migrations (static checks)", () => {
  it.each(TABLES)("creates table %s", (t) => {
    expect(sql).toMatch(new RegExp(`create table public\\.${t}\\s*\\(`));
  });
  it("enables RLS on every table", () => {
    const block = sql.match(/foreach t in array array\[([\s\S]*?)\] loop\s+execute format\('alter table public\.%I enable row level security'/);
    expect(block).not.toBeNull();
    for (const t of TABLES) expect(block![1]).toContain(`'${t}'`);
  });
  it("revokes anonymous access", () => {
    expect(sql).toMatch(/revoke all on all tables in schema public from anon/);
  });
  it("contains no patient/health columns", () => {
    expect(code).not.toMatch(/\b(patient|diagnosis|medical_history|aadhaar|date_of_birth)\b/i);
  });
  it("contains no hardcoded secrets", () => {
    expect(sql).not.toMatch(/(sk-[a-z0-9]{10,}|eyJhbGci|service_role_key\s*=)/i);
  });
  it("defaults timezone to Asia/Kolkata", () => {
    expect(sql).toContain("'Asia/Kolkata'");
  });
});
