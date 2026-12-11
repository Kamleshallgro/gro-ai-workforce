"use client";
import { useEffect, useState } from "react";
import { Menu, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { BrandMark } from "./brand";
import { NavLinks } from "./nav-links";

const STORAGE_KEY = "gro.sidebar.collapsed";

export function AppShell({ userMenu, collapsedUserMenu, children }: { userMenu: React.ReactNode; collapsedUserMenu: React.ReactNode; children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setCollapsed(window.localStorage.getItem(STORAGE_KEY) === "1");
  }, []);

  const toggle = () => {
    setCollapsed((c) => {
      window.localStorage.setItem(STORAGE_KEY, c ? "0" : "1");
      return !c;
    });
  };

  return (
    <div className="min-h-dvh">
      {/* Desktop sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-30 hidden flex-col border-r border-border bg-sidebar transition-[width] duration-200 lg:flex ${collapsed ? "w-[72px]" : "w-64"}`}
        aria-label="Sidebar"
      >
        <div className={`flex h-16 items-center border-b border-border ${collapsed ? "justify-center px-2" : "justify-between px-4"}`}>
          <BrandMark collapsed={collapsed} />
        </div>
        <div className="flex-1 overflow-y-auto px-2 py-4">
          <NavLinks collapsed={collapsed} />
        </div>
        <div className="flex flex-col gap-2 border-t border-border p-2">
          {collapsed ? collapsedUserMenu : userMenu}
          <button
            type="button"
            onClick={toggle}
            className="flex h-9 items-center justify-center gap-2 rounded-md text-xs text-muted transition-colors hover:bg-elevated hover:text-foreground"
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!collapsed}
          >
            {collapsed ? <PanelLeftOpen className="size-4" /> : <PanelLeftClose className="size-4" />}
            {!collapsed ? "Collapse" : null}
          </button>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border bg-sidebar/95 px-3 backdrop-blur lg:hidden">
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="flex size-10 items-center justify-center rounded-md text-foreground hover:bg-elevated"
          aria-label="Open navigation"
          aria-expanded={mobileOpen}
        >
          <Menu className="size-5" />
        </button>
        <BrandMark />
      </header>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <SheetDescription className="sr-only">Main application navigation</SheetDescription>
          <div className="flex h-14 items-center border-b border-border px-4">
            <BrandMark />
          </div>
          <div className="flex-1 overflow-y-auto px-2 py-4">
            <NavLinks onNavigate={() => setMobileOpen(false)} />
          </div>
          <div className="border-t border-border p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">{userMenu}</div>
        </SheetContent>
      </Sheet>

      <main className={`min-w-0 transition-[padding] duration-200 ${collapsed ? "lg:pl-[72px]" : "lg:pl-64"}`}>
        <div className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6 sm:py-8 lg:px-8">{children}</div>
      </main>
    </div>
  );
}
