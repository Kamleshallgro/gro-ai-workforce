import { Leaf } from "lucide-react";
import { cn } from "@/lib/utils";

export function BrandMark({ collapsed = false, className }: { collapsed?: boolean; className?: string }) {
  return (
    <div className={cn("flex min-w-0 items-center gap-2.5", className)}>
      <div className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-gold/40 bg-gold-soft">
        <Leaf className="size-4 text-gold" aria-hidden />
      </div>
      {!collapsed ? (
        <div className="min-w-0 leading-tight">
          <p className="truncate text-sm font-semibold tracking-wide text-foreground">GRO AI WORKFORCE</p>
          <p className="truncate text-[10px] uppercase tracking-[0.18em] text-gold/80">GRO AYURVEDA</p>
        </div>
      ) : null}
    </div>
  );
}
