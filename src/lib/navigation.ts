import type { LucideIcon } from "lucide-react";
import {
  Activity,
  BarChart3,
  Bot,
  Building2,
  ClipboardList,
  KanbanSquare,
  LayoutDashboard,
  Library,
  PlugZap,
  Search,
  Settings,
  Stethoscope,
  Target,
  Truck,
} from "lucide-react";

/**
 * implemented: working foundation functionality backed by the database.
 * partial: foundation data views exist; the module's automation is future work.
 * planned: not implemented in Module 07A.
 */
export type ModuleStatus = "implemented" | "partial" | "planned";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  status: ModuleStatus;
  group: "overview" | "data" | "operations" | "system";
};

export const NAV_ITEMS: readonly NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, status: "implemented", group: "overview" },
  { href: "/ai-workforce", label: "AI Workforce", icon: Bot, status: "partial", group: "overview" },
  { href: "/lead-research", label: "Lead Research", icon: Search, status: "partial", group: "data" },
  { href: "/doctors", label: "Doctor Database", icon: Stethoscope, status: "implemented", group: "data" },
  { href: "/clinics", label: "Clinic Database", icon: Building2, status: "implemented", group: "data" },
  { href: "/distributors", label: "Distributor Database", icon: Truck, status: "implemented", group: "data" },
  { href: "/crm-pipeline", label: "CRM Pipeline", icon: KanbanSquare, status: "planned", group: "operations" },
  { href: "/research-campaigns", label: "Research Campaigns", icon: Target, status: "partial", group: "operations" },
  { href: "/task-queue", label: "Task Queue", icon: ClipboardList, status: "partial", group: "operations" },
  { href: "/knowledge-base", label: "Company Knowledge Base", icon: Library, status: "implemented", group: "operations" },
  { href: "/reports", label: "Reports and Analytics", icon: BarChart3, status: "partial", group: "system" },
  { href: "/activity-logs", label: "Activity Logs", icon: Activity, status: "implemented", group: "system" },
  { href: "/integrations", label: "API Integrations", icon: PlugZap, status: "partial", group: "system" },
  { href: "/settings", label: "Settings", icon: Settings, status: "implemented", group: "system" },
];

export const NAV_GROUP_LABELS: Record<NavItem["group"], string> = {
  overview: "Overview",
  data: "Lead Data",
  operations: "Operations",
  system: "System",
};

export const PROTECTED_PREFIXES = NAV_ITEMS.map((i) => i.href);

export function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

export function findNavItem(pathname: string): NavItem | undefined {
  return NAV_ITEMS.find((i) => pathname === i.href || pathname.startsWith(`${i.href}/`));
}
