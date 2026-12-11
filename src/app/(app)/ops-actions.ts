"use server";
import { revalidatePath } from "next/cache";
import { AuthorizationError, authorizeAction } from "@/lib/auth";
import { logActivity } from "@/lib/data/activity";
import { createClient } from "@/lib/supabase/server";
import { campaignSchema, fieldErrors, formDataToObject, knowledgeSchema, taskSchema, taskStatusSchema } from "@/lib/validation";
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

export async function createCampaign(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  return guarded(async () => {
    const profile = await authorizeAction("admin");
    const parsed = campaignSchema.safeParse(formDataToObject(formData));
    if (!parsed.success) return { ok: false, message: "Please correct the highlighted fields.", fieldErrors: fieldErrors(parsed.error) };
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("research_campaigns")
      .insert({ ...parsed.data, status: "draft", created_by: profile.id })
      .select("id")
      .single();
    if (error) return { ok: false, message: `Could not save campaign: ${error.message}` };
    await logActivity(supabase, profile.id, "campaign.created", { type: "research_campaign", id: data.id });
    revalidatePath("/research-campaigns");
    revalidatePath("/dashboard");
    return { ok: true, message: "Draft campaign saved." };
  });
}

/** Founder (super admin) approval of a draft campaign. Approval does not start any automation. */
export async function approveCampaign(formData: FormData): Promise<void> {
  const profile = await authorizeAction("super_admin");
  const id = z.uuid().parse(formData.get("campaign_id"));
  const supabase = await createClient();
  const { error } = await supabase
    .from("research_campaigns")
    .update({ status: "approved", approved_at: new Date().toISOString(), approved_by: profile.id })
    .eq("id", id)
    .eq("status", "draft");
  if (error) throw new Error(error.message);
  await logActivity(supabase, profile.id, "campaign.approved", { type: "research_campaign", id });
  revalidatePath("/research-campaigns");
}

export async function cancelCampaign(formData: FormData): Promise<void> {
  const profile = await authorizeAction("admin");
  const id = z.uuid().parse(formData.get("campaign_id"));
  const supabase = await createClient();
  const { error } = await supabase.from("research_campaigns").update({ status: "cancelled" }).eq("id", id).in("status", ["draft", "approved"]);
  if (error) throw new Error(error.message);
  await logActivity(supabase, profile.id, "campaign.cancelled", { type: "research_campaign", id });
  revalidatePath("/research-campaigns");
}

export async function createTask(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  return guarded(async () => {
    const profile = await authorizeAction("admin");
    const parsed = taskSchema.safeParse(formDataToObject(formData));
    if (!parsed.success) return { ok: false, message: "Please correct the highlighted fields.", fieldErrors: fieldErrors(parsed.error) };
    const supabase = await createClient();
    const due = parsed.data.due_at ? new Date(parsed.data.due_at).toISOString() : null;
    const { data, error } = await supabase
      .from("tasks")
      .insert({ ...parsed.data, due_at: due, status: "queued", created_by: profile.id, assigned_user_id: profile.id })
      .select("id")
      .single();
    if (error) return { ok: false, message: `Could not save task: ${error.message}` };
    await logActivity(supabase, profile.id, "task.created", { type: "task", id: data.id });
    revalidatePath("/task-queue");
    return { ok: true, message: "Task added to the queue." };
  });
}

export async function updateTaskStatus(formData: FormData): Promise<void> {
  const profile = await authorizeAction("admin");
  const parsed = taskStatusSchema.parse(formDataToObject(formData));
  const now = new Date().toISOString();
  const patch: Record<string, unknown> = { status: parsed.status };
  if (parsed.status === "in_progress") patch.started_at = now;
  if (parsed.status === "completed") patch.completed_at = now;
  const supabase = await createClient();
  const { error } = await supabase.from("tasks").update(patch).eq("id", parsed.task_id);
  if (error) throw new Error(error.message);
  await logActivity(supabase, profile.id, "task.status_changed", { type: "task", id: parsed.task_id }, { status: parsed.status });
  revalidatePath("/task-queue");
}

export async function createKnowledge(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  return guarded(async () => {
    const profile = await authorizeAction("admin");
    const parsed = knowledgeSchema.safeParse(formDataToObject(formData));
    if (!parsed.success) return { ok: false, message: "Please correct the highlighted fields.", fieldErrors: fieldErrors(parsed.error) };
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("company_knowledge")
      .insert({ ...parsed.data, status: "draft", created_by: profile.id })
      .select("id")
      .single();
    if (error) return { ok: false, message: `Could not save entry: ${error.message}` };
    await logActivity(supabase, profile.id, "knowledge.created", { type: "company_knowledge", id: data.id });
    revalidatePath("/knowledge-base");
    return { ok: true, message: "Draft entry saved." };
  });
}

export async function approveKnowledge(formData: FormData): Promise<void> {
  const profile = await authorizeAction("super_admin");
  const id = z.uuid().parse(formData.get("knowledge_id"));
  const supabase = await createClient();
  const { error } = await supabase
    .from("company_knowledge")
    .update({ status: "approved", approved_at: new Date().toISOString(), approved_by: profile.id })
    .eq("id", id);
  if (error) throw new Error(error.message);
  await logActivity(supabase, profile.id, "knowledge.approved", { type: "company_knowledge", id });
  revalidatePath("/knowledge-base");
}
