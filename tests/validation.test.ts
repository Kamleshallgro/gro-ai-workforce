import { describe, expect, it } from "vitest";
import { campaignSchema, companyProfileSchema, leadSchema, loginSchema, researchPreferencesSchema, taskSchema } from "@/lib/validation";

const baseLead = { lead_type: "clinic", organization_name: "Shanti Ayurveda Clinic", data_basis: "public_business_listing", confirm_business_only: "on" };

describe("leadSchema", () => {
  it("accepts a minimal business lead and normalises blanks to null", () => {
    const r = leadSchema.safeParse({ ...baseLead, contact_name: "", business_email: "INFO@Clinic.in", website: "" });
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.contact_name).toBeNull();
      expect(r.data.business_email).toBe("info@clinic.in");
      expect(r.data.website).toBeNull();
    }
  });
  it("requires the business-information confirmation", () => {
    const { confirm_business_only: _c, ...rest } = baseLead;
    expect(leadSchema.safeParse(rest).success).toBe(false);
  });
  it("requires an organization or contact name", () => {
    const r = leadSchema.safeParse({ ...baseLead, organization_name: "" });
    expect(r.success).toBe(false);
  });
  it("requires a lawful information basis", () => {
    expect(leadSchema.safeParse({ ...baseLead, data_basis: "scraped_personal" }).success).toBe(false);
  });
  it("rejects invalid email, phone and website", () => {
    expect(leadSchema.safeParse({ ...baseLead, business_email: "nope" }).success).toBe(false);
    expect(leadSchema.safeParse({ ...baseLead, business_phone: "call me" }).success).toBe(false);
    expect(leadSchema.safeParse({ ...baseLead, website: "javascript:alert(1)" }).success).toBe(false);
  });
  it("rejects unknown lead types", () => {
    expect(leadSchema.safeParse({ ...baseLead, lead_type: "patient" }).success).toBe(false);
  });
});

describe("other schemas", () => {
  it("campaign end date must not precede start", () => {
    expect(campaignSchema.safeParse({ name: "Pune clinics", target_lead_type: "clinic", starts_on: "2026-12-10", ends_on: "2026-12-01" }).success).toBe(false);
    const ok = campaignSchema.safeParse({ name: "Pune clinics", target_lead_type: "clinic", target_regions: "Pune, Mumbai ,", starts_on: "", ends_on: "" });
    expect(ok.success).toBe(true);
    if (ok.success) expect(ok.data.target_regions).toEqual(["Pune", "Mumbai"]);
  });
  it("task requires a title", () => {
    expect(taskSchema.safeParse({ title: "x", task_type: "manual", priority: "normal" }).success).toBe(false);
  });
  it("research preferences bounds", () => {
    expect(researchPreferencesSchema.safeParse({ target_lead_types: [], require_manual_verification: true, min_qualification_score: 50, daily_research_limit: 0 }).success).toBe(false);
    expect(researchPreferencesSchema.safeParse({ target_lead_types: ["doctor"], require_manual_verification: true, min_qualification_score: "101", daily_research_limit: 0 }).success).toBe(false);
    expect(researchPreferencesSchema.safeParse({ target_lead_types: ["doctor"], require_manual_verification: false, min_qualification_score: "70", daily_research_limit: "5" }).success).toBe(true);
  });
  it("company website must be http(s)", () => {
    expect(companyProfileSchema.safeParse({ company_name: "GRO AYURVEDA", website: "ftp://x.com", industry: "Ayurveda", country: "India" }).success).toBe(false);
  });
  it("login validation", () => {
    expect(loginSchema.safeParse({ email: "a@b.co", password: "short" }).success).toBe(false);
    expect(loginSchema.safeParse({ email: "a@b.co", password: "long-enough" }).success).toBe(true);
  });
});
