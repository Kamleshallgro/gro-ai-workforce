import type { LucideIcon } from "lucide-react";
import { Card } from "@/components/ui/card";
import { UnavailableValue } from "@/components/states";
import type { Metric } from "@/lib/data/metric";
import { cn, formatNumber } from "@/lib/utils";

export function StatCard({ label, metric, icon: Icon, hint, accent = "gold" }: { label: string; metric: Metric; icon: LucideIcon; hint?: string; accent?: "gold" | "emerald" }) {
  return (
    <Card className="p-4 transition-colors hover:border-border-strong">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium text-muted">{label}</p>
        <Icon className={cn("size-4 shrink-0", accent === "gold" ? "text-gold" : "text-emerald")} aria-hidden />
      </div>
      <div className="mt-3" data-testid={`metric-${label.toLowerCase().replace(/\s+/g, "-")}`}>
        {metric.status === "ok" ? (
          <p className="text-2xl font-semibold tabular-nums tracking-tight text-foreground">{formatNumber(metric.value)}</p>
        ) : (
          <UnavailableValue reason={metric.reason} />
        )}
      </div>
      {hint ? <p className="mt-1 text-[11px] leading-snug text-muted">{hint}</p> : null}
    </Card>
  );
}
