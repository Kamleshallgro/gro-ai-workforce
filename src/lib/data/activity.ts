import "server-only";
import type { ServerSupabase } from "@/lib/supabase/server";

/**
 * Best-effort audit entry for a user action. RLS only allows a user to log
 * actions as themselves. Failures are reported to the server log and never
 * block the primary action.
 */
export async function logActivity(
  supabase: ServerSupabase,
  userId: string,
  action: string,
  entity?: { type: string; id?: string | null },
  metadata: Record<string, unknown> = {},
) {
  const { error } = await supabase.from("activity_logs").insert({
    actor_type: "user",
    actor_user_id: userId,
    action,
    entity_type: entity?.type ?? null,
    entity_id: entity?.id ?? null,
    metadata,
  });
  if (error) console.error("[activity_logs] insert failed:", error.message);
}
