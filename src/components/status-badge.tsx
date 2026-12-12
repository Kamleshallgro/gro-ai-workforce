import { Badge } from "@/components/ui/badge";
import { humanize } from "@/lib/utils";

type Variant = "neutral" | "gold" | "success" | "warning" | "danger" | "info";

const MAP: Record<string, Variant> = {
  // generic
  new: "info",
  pending_verification: "warning",
  verified: "success",
  qualified: "gold",
  rejected: "danger",
  disqualified: "danger",
  archived: "neutral",
  // campaigns / knowledge
  draft: "neutral",
  approved: "success",
  running: "gold",
  paused: "warning",
  completed: "success",
  cancelled: "neutral",
  // tasks
  queued: "info",
  in_progress: "gold",
  blocked: "warning",
  failed: "danger",
  // agents / integrations
  disabled: "neutral",
  enabled: "success",
  locked: "neutral",
  eligible: "gold",
  not_configured: "neutral",
  configured: "info",
  tested: "info",
  connected: "success",
  error: "danger",
  // priority
  low: "neutral",
  normal: "info",
  high: "warning",
  urgent: "danger",
};

export function StatusBadge({ value, label }: { value: string; label?: string }) {
  return <Badge variant={MAP[value] ?? "neutral"}>{label ?? humanize(value)}</Badge>;
}
