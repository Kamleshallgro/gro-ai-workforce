import { describe, expect, it } from "vitest";
import { sanitizeSearch } from "@/lib/data/leads";

describe("sanitizeSearch", () => {
  it("strips PostgREST filter syntax and LIKE wildcards", () => {
    expect(sanitizeSearch("pune),status.eq.verified")).toBe("pune status eq verified");
    expect(sanitizeSearch("a%b_c*")).toBe("a b c");
    expect(sanitizeSearch("x".repeat(200))).toHaveLength(80);
  });
  it("never leaves commas or parentheses", () => {
    expect(sanitizeSearch("a,b(c)d")).not.toMatch(/[,()]/);
  });
});
