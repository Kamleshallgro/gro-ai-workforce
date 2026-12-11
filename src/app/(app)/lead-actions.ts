"use server";
// Mutations do not call revalidatePath: every page is dynamic and uncached, and the
// client reloads the page after success (see reloadWithMessage in components/form.tsx).
// A revalidating action response intermittently never settled on the client in
// production builds (Module 07A audit), leaving forms stuck in "Saving…".
import { AuthorizationError, authorizeAction } from "@/lib/auth";
import { logActivity } from "@/lib/data/activity";
import { createClient } from "@/lib/supabase/server";
import { fieldErrors, formDataToObject, leadSchema, leadStatusSchema } from "@/lib/validation";
import type { ActionResult } from "@/lib/action-result";


export async function createLead(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  try {
    const profile = await authorizeAction("admin");
    const parsed = leadSchema.safeParse(formDataToObject(formData));
    if (!parsed.success) return { ok: false, message: "Please correct the highlighted fields.", fieldErrors: fieldErrors(parsed.error) };

    const { confirm_business_only: _confirm, ...lead } = parsed.data;
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("leads")
      .insert({ ...lead, status: "new", created_by: profile.id })
      .select("id")
      .single();
    if (error) {
      if (error.code === "23505") return { ok: false, message: "A lead with this business email already exists.", fieldErrors: { business_email: ["Already exists"] } };
      return { ok: false, message: `Could not save lead: ${error.message}` };
    }
    await logActivity(supabase, profile.id, "lead.created", { type: "lead", id: data.id }, { lead_type: lead.lead_type });
    return { ok: true, message: "Lead saved." };
  } catch (e) {
    if (e instanceof AuthorizationError) return { ok: false, message: e.message };
    throw e;
  }
}

export async function updateLeadStatus(formData: FormData): Promise<void> {
  const profile = await authorizeAction("admin");
  const parsed = leadStatusSchema.safeParse(formDataToObject(formData));
  if (!parsed.success) throw new Error("Invalid status update");
  const supabase = await createClient();
  const { error } = await supabase.from("leads").update({ status: parsed.data.status }).eq("id", parsed.data.lead_id);
  if (error) throw new Error(error.message);
  await logActivity(supabase, profile.id, "lead.status_changed", { type: "lead", id: parsed.data.lead_id }, { status: parsed.data.status });
}
