"use server";
// Mutations do not call revalidatePath: every page is dynamic and uncached, and the
// client reloads the page after success (see reloadWithMessage in components/form.tsx).
// A revalidating action response intermittently never settled on the client in
// production builds (Module 07A audit), leaving forms stuck in "Saving…".
import { AuthorizationError, authorizeAction } from "@/lib/auth";
import { logActivity } from "@/lib/data/activity";
import { createClient } from "@/lib/supabase/server";
import {
  budgetSchema,
  companyProfileSchema,
  emergencyPauseSchema,
  fieldErrors,
  formDataToObject,
  researchPreferencesSchema,
  roleChangeSchema,
  userProfileSchema,
} from "@/lib/validation";
import type { ActionResult } from "@/lib/action-result";
import { z } from "zod";

async function guarded(fn: () => Promise<ActionResult>): Promise<ActionResult> {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof AuthorizationError) return { ok: false, message: e.message };
    throw e;
  }
}

const invalid = (error: z.ZodError): ActionResult => ({ ok: false, message: "Please correct the highlighted fields.", fieldErrors: fieldErrors(error) });

async function saveSetting(key: string, value: unknown, userId: string): Promise<ActionResult | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("system_settings").update({ value, updated_by: userId }).eq("key", key).select("key");
  if (error) return { ok: false, message: `Could not save: ${error.message}` };
  if (!data?.length) return { ok: false, message: "You do not have permission to change this setting." };
  await logActivity(supabase, userId, "settings.updated", { type: "system_setting", id: key });
  return null;
}

export async function updateUserProfile(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  return guarded(async () => {
    const profile = await authorizeAction("viewer");
    const parsed = userProfileSchema.safeParse(formDataToObject(formData));
    if (!parsed.success) return invalid(parsed.error);
    const supabase = await createClient();
    const { error } = await supabase.from("profiles").update({ full_name: parsed.data.full_name }).eq("id", profile.id);
    if (error) return { ok: false, message: `Could not save: ${error.message}` };
    await logActivity(supabase, profile.id, "profile.updated", { type: "profile", id: profile.id });
    return { ok: true, message: "Profile updated." };
  });
}

export async function updateCompanyProfile(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  return guarded(async () => {
    const profile = await authorizeAction("super_admin");
    const parsed = companyProfileSchema.safeParse(formDataToObject(formData));
    if (!parsed.success) return invalid(parsed.error);
    return (await saveSetting("company_profile", parsed.data, profile.id)) ?? { ok: true, message: "Company profile saved." };
  });
}

export async function updateResearchPreferences(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  return guarded(async () => {
    const profile = await authorizeAction("admin");
    const raw = formDataToObject(formData);
    const parsed = researchPreferencesSchema.safeParse({
      ...raw,
      target_lead_types: formData.getAll("target_lead_types"),
      require_manual_verification: formData.get("require_manual_verification") === "on",
    });
    if (!parsed.success) return invalid(parsed.error);
    return (await saveSetting("research_preferences", parsed.data, profile.id)) ?? { ok: true, message: "Research preferences saved." };
  });
}

export async function setEmergencyPause(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  return guarded(async () => {
    const profile = await authorizeAction("super_admin");
    const parsed = emergencyPauseSchema.safeParse({ requested: formData.get("requested") === "true", reason: formData.get("reason") ?? "" });
    if (!parsed.success) return invalid(parsed.error);
    const value = {
      requested: parsed.data.requested,
      reason: parsed.data.requested ? parsed.data.reason : null,
      requested_at: parsed.data.requested ? new Date().toISOString() : null,
      // Only the worker runtime may report enforcement; the UI never claims it.
      enforced_by_runtime: false,
    };
    const res = await saveSetting("emergency_pause", value, profile.id);
    if (res) return res;
    return { ok: true, message: parsed.data.requested ? "Emergency pause requested. No runtime exists yet to enforce it." : "Emergency pause request cleared." };
  });
}

export async function saveBudget(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  return guarded(async () => {
    const profile = await authorizeAction("super_admin");
    const parsed = budgetSchema.safeParse(formDataToObject(formData));
    if (!parsed.success) return invalid(parsed.error);
    const supabase = await createClient();
    const { data: existing, error: findErr } = await supabase
      .from("operational_budgets")
      .select("id")
      .eq("scope", "global")
      .eq("period", parsed.data.period)
      .maybeSingle();
    if (findErr) return { ok: false, message: findErr.message };
    const payload = { ...parsed.data, scope: "global", currency: "INR", is_active: true, updated_by: profile.id };
    const { error } = existing
      ? await supabase.from("operational_budgets").update(payload).eq("id", existing.id)
      : await supabase.from("operational_budgets").insert(payload);
    if (error) return { ok: false, message: `Could not save budget: ${error.message}` };
    await logActivity(supabase, profile.id, "budget.saved", { type: "operational_budget" }, { period: parsed.data.period });
    return { ok: true, message: `Global ${parsed.data.period} budget saved.` };
  });
}

export async function changeUserRole(formData: FormData): Promise<void> {
  const profile = await authorizeAction("super_admin");
  const parsed = roleChangeSchema.parse(formDataToObject(formData));
  if (parsed.user_id === profile.id) throw new Error("You cannot change your own role.");
  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update({ role: parsed.role }).eq("id", parsed.user_id);
  if (error) throw new Error(error.message);
  await logActivity(supabase, profile.id, "user.role_changed", { type: "profile", id: parsed.user_id }, { role: parsed.role });
}

export async function setUserActive(formData: FormData): Promise<void> {
  const profile = await authorizeAction("super_admin");
  const userId = z.uuid().parse(formData.get("user_id"));
  const active = formData.get("active") === "true";
  if (userId === profile.id) throw new Error("You cannot deactivate your own account.");
  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update({ is_active: active }).eq("id", userId);
  if (error) throw new Error(error.message);
  await logActivity(supabase, profile.id, active ? "user.activated" : "user.deactivated", { type: "profile", id: userId });
}
