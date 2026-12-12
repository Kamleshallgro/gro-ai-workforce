import { describe, expect, it } from "vitest";
import { NAV_ITEMS, findNavItem, isProtectedPath } from "@/lib/navigation";

describe("navigation", () => {
  it("contains the 14 required modules in order", () => {
    expect(NAV_ITEMS.map((i) => i.label)).toEqual([
      "Dashboard",
      "AI Workforce",
      "Lead Research",
      "Doctor Database",
      "Clinic Database",
      "Distributor Database",
      "CRM Pipeline",
      "Research Campaigns",
      "Task Queue",
      "Company Knowledge Base",
      "Reports and Analytics",
      "Activity Logs",
      "API Integrations",
      "Settings",
    ]);
  });
  it("labels CRM Pipeline as not implemented", () => {
    expect(findNavItem("/crm-pipeline")?.status).toBe("planned");
  });
  it("protects app routes but not auth routes", () => {
    expect(isProtectedPath("/dashboard")).toBe(true);
    expect(isProtectedPath("/settings")).toBe(true);
    expect(isProtectedPath("/doctors/abc")).toBe(true);
    expect(isProtectedPath("/login")).toBe(false);
    expect(isProtectedPath("/setup-required")).toBe(false);
    expect(isProtectedPath("/dashboardx")).toBe(false);
  });
});
