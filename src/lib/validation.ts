import { z } from "zod";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Must be at most ${max} characters`)
    .transform((v) => (v === "" ? null : v))
    .nullable()
    .optional()
    .transform((v) => v ?? null);

const optionalUrl = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === "" || /^https?:\/\/[^\s]+\.[^\s]+/i.test(v), "Must start with http:// or https://")
  .optional()
  .transform((v) => (v ? v : null));

export const LEAD_TYPES = ["doctor", "clinic", "distributor"] as const;
export type LeadType = (typeof LEAD_TYPES)[number];

export const LEAD_STATUSES = ["new", "pending_verification", "verified", "rejected", "qualified", "disqualified", "archived"] as const;
export const PIPELINE_STAGES = ["none", "prospect", "contacted", "interested", "negotiation", "won", "lost"] as const;
export const DATA_BASES = ["public_business_listing", "direct_business_submission", "professional_referral", "trade_event"] as const;

export const DATA_BASIS_LABELS: Record<(typeof DATA_BASES)[number], string> = {
  public_business_listing: "Public business listing",
  direct_business_submission: "Direct business submission",
  professional_referral: "Professional referral",
  trade_event: "Trade event",
};

export const leadSchema = z
  .object({
    lead_type: z.enum(LEAD_TYPES),
    organization_name: optionalText(200),
    contact_name: optionalText(160),
    designation: optionalText(120),
    specialization: optionalText(160),
    professional_registration: optionalText(64),
    business_email: z
      .string()
      .trim()
      .max(254)
      .refine((v) => v === "" || z.email().safeParse(v).success, "Enter a valid business email")
      .optional()
      .transform((v) => (v ? v.toLowerCase() : null)),
    business_phone: z
      .string()
      .trim()
      .refine((v) => v === "" || /^\+?[0-9 ()-]{6,20}$/.test(v), "Enter a valid business phone number")
      .optional()
      .transform((v) => (v ? v : null)),
    website: optionalUrl,
    address_line: optionalText(300),
    city: optionalText(100),
    state: optionalText(100),
    postal_code: z
      .string()
      .trim()
      .refine((v) => v === "" || /^[0-9A-Za-z -]{3,10}$/.test(v), "Enter a valid postal code")
      .optional()
      .transform((v) => (v ? v : null)),
    data_basis: z.enum(DATA_BASES, { error: "Select how this business information was obtained" }),
    notes: optionalText(4000),
    confirm_business_only: z.literal("on", {
      error: "Confirm that this record contains professional business information only",
    }),
  })
  .refine((v) => v.organization_name || v.contact_name, {
    message: "Provide an organization name or a professional contact name",
    path: ["organization_name"],
  });

export const leadStatusSchema = z.object({
  lead_id: z.uuid(),
  status: z.enum(LEAD_STATUSES),
});

export const campaignSchema = z
  .object({
    name: z.string().trim().min(3, "Name must be at least 3 characters").max(160),
    description: optionalText(2000),
    target_lead_type: z.enum(["doctor", "clinic", "distributor", "mixed"]),
    target_regions: z
      .string()
      .trim()
      .max(500)
      .optional()
      .transform((v) =>
        (v ?? "")
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, 50),
      ),
    starts_on: z.iso.date().optional().or(z.literal("")).transform((v) => (v ? v : null)),
    ends_on: z.iso.date().optional().or(z.literal("")).transform((v) => (v ? v : null)),
  })
  .refine((v) => !v.starts_on || !v.ends_on || v.ends_on >= v.starts_on, {
    message: "End date must be on or after start date",
    path: ["ends_on"],
  });

export const TASK_TYPES = ["manual", "lead_research", "lead_verification", "lead_qualification", "reporting", "other"] as const;
export const TASK_PRIORITIES = ["low", "normal", "high", "urgent"] as const;
export const TASK_STATUSES = ["queued", "in_progress", "blocked", "completed", "failed", "cancelled"] as const;

export const taskSchema = z.object({
  title: z.string().trim().min(3, "Title must be at least 3 characters").max(200),
  description: optionalText(4000),
  task_type: z.enum(TASK_TYPES),
  priority: z.enum(TASK_PRIORITIES),
  due_at: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v ? v : null))
    .refine((v) => v === null || !Number.isNaN(Date.parse(v)), "Invalid due date"),
});

export const taskStatusSchema = z.object({
  task_id: z.uuid(),
  status: z.enum(TASK_STATUSES),
});

export const KNOWLEDGE_CATEGORIES = ["general", "products", "brand", "policies", "sales", "compliance", "faq"] as const;

export const knowledgeSchema = z.object({
  title: z.string().trim().min(3, "Title must be at least 3 characters").max(200),
  category: z.enum(KNOWLEDGE_CATEGORIES),
  content: z.string().trim().min(10, "Content must be at least 10 characters").max(50000),
  source_reference: optionalText(500),
});

export const userProfileSchema = z.object({
  full_name: z.string().trim().min(2, "Name must be at least 2 characters").max(120),
});

export const companyProfileSchema = z.object({
  company_name: z.string().trim().min(2).max(160),
  website: z.string().trim().url("Enter a valid URL").refine((v) => /^https?:\/\//.test(v), "Must start with http(s)://"),
  industry: z.string().trim().min(2).max(120),
  country: z.string().trim().min(2).max(80),
  support_email: z
    .string()
    .trim()
    .refine((v) => v === "" || z.email().safeParse(v).success, "Enter a valid email")
    .optional()
    .transform((v) => (v ? v : null)),
  address: optionalText(400),
});

export const researchPreferencesSchema = z.object({
  target_lead_types: z.array(z.enum(LEAD_TYPES)).min(1, "Select at least one lead type"),
  target_regions: z
    .string()
    .trim()
    .max(1000)
    .optional()
    .transform((v) =>
      (v ?? "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 100),
    ),
  require_manual_verification: z.boolean(),
  min_qualification_score: z.coerce.number().int().min(0).max(100),
  daily_research_limit: z.coerce.number().int().min(0).max(10000),
});

export const budgetSchema = z.object({
  period: z.enum(["daily", "monthly"]),
  limit_amount: z.coerce.number().min(0, "Must be zero or more").max(100000000),
  alert_threshold_pct: z.coerce.number().int().min(1).max(100),
});

export const emergencyPauseSchema = z.object({
  requested: z.boolean(),
  reason: optionalText(500),
});

export const roleChangeSchema = z.object({
  user_id: z.uuid(),
  role: z.enum(["super_admin", "admin", "viewer"]),
});

export const loginSchema = z.object({
  email: z.email("Enter a valid email address").max(254),
  password: z.string().min(8, "Password must be at least 8 characters").max(256),
});

export type FieldErrors = Record<string, string[] | undefined>;

export function fieldErrors(error: z.ZodError): FieldErrors {
  return z.flattenError(error).fieldErrors as FieldErrors;
}

export function formDataToObject(formData: FormData): Record<string, string> {
  const obj: Record<string, string> = {};
  formData.forEach((value, key) => {
    if (typeof value === "string" && !key.startsWith("$")) obj[key] = value;
  });
  return obj;
}
