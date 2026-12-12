import { describe, expect, it } from "vitest";
import { parsePublicEnv } from "@/lib/env";

describe("parsePublicEnv", () => {
  it("reports missing variables", () => {
    const r = parsePublicEnv({});
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.issues.join(" ")).toMatch(/NEXT_PUBLIC_SUPABASE_URL is not set/);
  });

  it("rejects the placeholder values shipped in .env.example", () => {
    const r = parsePublicEnv({
      NEXT_PUBLIC_SUPABASE_URL: "https://your-project-ref.supabase.co",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "your-supabase-anon-key-placeholder",
    });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.issues).toHaveLength(2);
  });

  it("rejects malformed URLs", () => {
    const r = parsePublicEnv({ NEXT_PUBLIC_SUPABASE_URL: "not a url", NEXT_PUBLIC_SUPABASE_ANON_KEY: "a".repeat(40) });
    expect(r.ok).toBe(false);
  });

  it("accepts a well-formed configuration", () => {
    const r = parsePublicEnv({ NEXT_PUBLIC_SUPABASE_URL: "https://abcdefgh.supabase.co", NEXT_PUBLIC_SUPABASE_ANON_KEY: "eyJ" + "x".repeat(60) });
    expect(r.ok).toBe(true);
  });
});
