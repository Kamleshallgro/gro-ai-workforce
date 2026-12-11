"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_GROUP_LABELS, NAV_ITEMS, type NavItem } from "@/lib/navigation";
import { cn } from "@/lib/utils";

const GROUPS = Object.keys(NAV_GROUP_LABELS) as NavItem["group"][];

export function NavLinks({ collapsed = false, onNavigate }: { collapsed?: boolean; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Main navigation" className="flex flex-col gap-5">
      {GROUPS.map((group) => (
        <div key={group} className="flex flex-col gap-0.5">
          {!collapsed ? <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted/70">{NAV_GROUP_LABELS[group]}</p> : <div className="mx-3 mb-1 h-px bg-border" />}
          {NAV_ITEMS.filter((i) => i.group === group).map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                title={collapsed ? item.label : undefined}
                className={cn(
                  "group relative flex min-h-10 items-center gap-3 rounded-md px-3 text-sm transition-colors",
                  active ? "bg-gold-soft text-foreground" : "text-muted hover:bg-elevated hover:text-foreground",
                  collapsed && "justify-center px-0",
                )}
              >
                {active ? <span className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-gold" aria-hidden /> : null}
                <Icon className={cn("size-4 shrink-0", active ? "text-gold" : "text-muted group-hover:text-foreground")} aria-hidden />
                {!collapsed ? (
                  <>
                    <span className="min-w-0 flex-1 truncate">{item.label}</span>
                    {item.status === "planned" ? <span className="rounded border border-border-strong px-1 text-[9px] uppercase tracking-wide text-muted">Soon</span> : null}
                  </>
                ) : null}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}
