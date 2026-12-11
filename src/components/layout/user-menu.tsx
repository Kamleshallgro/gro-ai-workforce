import { ActionForm } from "@/components/form";
import { LogOut } from "lucide-react";
import { signOut } from "@/app/(auth)/login/actions";
import { ROLE_LABELS, type Role } from "@/lib/roles";
import { cn } from "@/lib/utils";

export function UserMenu({ name, email, role, collapsed = false }: { name: string | null; email: string; role: Role; collapsed?: boolean }) {
  const initials = (name || email).split(/[\s@.]+/).filter(Boolean).slice(0, 2).map((s) => s[0]?.toUpperCase()).join("");
  return (
    <div className={cn("flex items-center gap-2.5 rounded-lg border border-border bg-card p-2", collapsed && "flex-col p-1.5")}>
      <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-elevated text-xs font-semibold text-gold" aria-hidden>
        {initials}
      </div>
      {!collapsed ? (
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate text-xs font-medium text-foreground">{name || email}</p>
          <p className="truncate text-[10px] uppercase tracking-wider text-gold/80">{ROLE_LABELS[role]}</p>
        </div>
      ) : null}
      <ActionForm action={signOut}>
        <button type="submit" className="flex size-9 items-center justify-center rounded-md text-muted transition-colors hover:bg-elevated hover:text-danger" aria-label="Sign out" title="Sign out">
          <LogOut className="size-4" aria-hidden />
        </button>
      </ActionForm>
    </div>
  );
}
