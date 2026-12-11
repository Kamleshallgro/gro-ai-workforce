import { Badge } from "@/components/ui/badge";
import type { ModuleStatus } from "@/lib/navigation";

const STATUS_BADGE: Record<ModuleStatus, { label: string; variant: "success" | "warning" | "neutral" }> = {
  implemented: { label: "Foundation live", variant: "success" },
  partial: { label: "Partially implemented", variant: "warning" },
  planned: { label: "Not implemented", variant: "neutral" },
};

export function PageHeader({ title, description, status, actions }: { title: string; description?: string; status?: ModuleStatus; actions?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">{title}</h1>
          {status ? <Badge variant={STATUS_BADGE[status].variant}>{STATUS_BADGE[status].label}</Badge> : null}
        </div>
        {description ? <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted">{description}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}
