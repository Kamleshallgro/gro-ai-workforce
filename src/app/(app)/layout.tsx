import { AppShell } from "@/components/layout/app-shell";
import { UserMenu } from "@/components/layout/user-menu";
import { requireProfile } from "@/lib/auth";

export const dynamic = "force-dynamic";

// Intentionally no loading.tsx / <Suspense> around {children} in this group:
// in production builds a boundary above the page segment made router.refresh()
// after a server action never commit (forms stuck on "Saving…"). Removing it
// was verified to fix the hang; see PROJECT_STATUS.md.

export default async function ProtectedLayout({ children }: { children: React.ReactNode }) {
  // Server-side authorization for every protected page (middleware is only the first gate).
  const profile = await requireProfile("viewer");
  return (
    <AppShell
      userMenu={<UserMenu name={profile.full_name} email={profile.email} role={profile.role} />}
      collapsedUserMenu={<UserMenu name={profile.full_name} email={profile.email} role={profile.role} collapsed />}
    >
      {children}
    </AppShell>
  );
}
