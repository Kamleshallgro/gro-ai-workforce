import type { LucideIcon } from "lucide-react";
import { AlertTriangle, Construction, Inbox, PlugZap } from "lucide-react";
import { cn } from "@/lib/utils";

export function EmptyState({ icon: Icon = Inbox, title, description, children, className }: { icon?: LucideIcon; title: string; description?: string; children?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col items-center justify-center gap-2 px-4 py-10 text-center", className)}>
      <div className="mb-1 rounded-full border border-border bg-elevated p-3">
        <Icon className="size-5 text-muted" aria-hidden />
      </div>
      <p className="text-sm font-medium text-foreground">{title}</p>
      {description ? <p className="max-w-sm text-xs leading-relaxed text-muted sm:text-sm">{description}</p> : null}
      {children ? <div className="mt-2">{children}</div> : null}
    </div>
  );
}

export function ErrorState({ title = "Could not load data", message, className }: { title?: string; message?: string; className?: string }) {
  return (
    <div role="alert" className={cn("flex items-start gap-3 rounded-lg border border-danger/30 bg-danger-soft p-4", className)}>
      <AlertTriangle className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden />
      <div className="min-w-0">
        <p className="text-sm font-medium text-danger">{title}</p>
        {message ? <p className="mt-1 break-words text-xs text-foreground/80">{message}</p> : null}
      </div>
    </div>
  );
}

/** Honest label for modules that are not implemented in Module 07A. */
export function NotImplementedNotice({ title = "Not implemented yet", children, plannedFor, className }: { title?: string; children: React.ReactNode; plannedFor?: string; className?: string }) {
  return (
    <div className={cn("flex items-start gap-3 rounded-lg border border-warning/30 bg-warning-soft p-4", className)}>
      <Construction className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
      <div className="min-w-0 text-sm">
        <p className="font-medium text-warning">
          {title}
          {plannedFor ? <span className="ml-2 text-xs font-normal text-warning/80">Planned: {plannedFor}</span> : null}
        </p>
        <div className="mt-1 text-xs leading-relaxed text-foreground/80 sm:text-sm">{children}</div>
      </div>
    </div>
  );
}

export function UnavailableValue({ reason }: { reason?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-sm font-medium text-muted" title={reason}>
      <PlugZap className="size-3.5" aria-hidden /> Unavailable
    </span>
  );
}
