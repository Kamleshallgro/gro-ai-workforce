import { FlashMessage } from "@/components/form";
import { AppShell } from "@/components/layout/app-shell";
import { UserMenu } from "@/components/layout/user-menu";
import { requireProfile } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function ProtectedLayout({ children }: { children: React.ReactNode }) {
  // Server-side authorization for every protected page (middleware is only the first gate).
  const profile = await requireProfile("viewer");
  return (
    <AppShell
      userMenu={<UserMenu name={profile.full_name} email={profile.email} role={profile.role} />}
      collapsedUserMenu={<UserMenu name={profile.full_name} email={profile.email} role={profile.role} collapsed />}
    >
      <FlashMessage />
      {children}
    </AppShell>
  );
}
