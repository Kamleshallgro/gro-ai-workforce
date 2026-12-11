import { describe, expect, it } from "vitest";
import { canWrite, hasRole, isRole, isSuperAdmin } from "@/lib/roles";

describe("role hierarchy", () => {
  it("orders super_admin > admin > viewer", () => {
    expect(hasRole("super_admin", "admin")).toBe(true);
    expect(hasRole("admin", "super_admin")).toBe(false);
    expect(hasRole("viewer", "viewer")).toBe(true);
    expect(hasRole("viewer", "admin")).toBe(false);
  });
  it("denies missing roles", () => {
    expect(hasRole(null, "viewer")).toBe(false);
    expect(canWrite(undefined)).toBe(false);
  });
  it("helpers", () => {
    expect(canWrite("admin")).toBe(true);
    expect(canWrite("viewer")).toBe(false);
    expect(isSuperAdmin("admin")).toBe(false);
    expect(isRole("owner")).toBe(false);
    expect(isRole("viewer")).toBe(true);
  });
});
