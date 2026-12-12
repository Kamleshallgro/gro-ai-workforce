import { ActionForm } from "@/components/form";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { UserX } from "lucide-react";
import { BrandMark } from "@/components/layout/brand";
import { getAuthState } from "@/lib/auth";
import { signOut } from "@/app/(auth)/login/actions";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Access pending" };
export const dynamic = "force-dynamic";

export default async function AccessPendingPage() {
  const state = await getAuthState();
  if (state.status === "unauthenticated") redirect("/login");
  if (state.status === "authorized" || state.status === "unavailable") redirect("/dashboard");
  const inactive = state.status === "inactive";
  return (
    <div className="flex min-h-dvh items-center justify-center px-4 py-10">
      <div className="w-full max-w-md text-center">
        <BrandMark className="mb-8 justify-center" />
        <div className="rounded-xl border border-border bg-card p-6">
          <UserX className="mx-auto size-6 text-warning" aria-hidden />
          <h1 className="mt-3 text-lg font-semibold">{inactive ? "Account deactivated" : "Access not provisioned"}</h1>
          <p className="mt-2 text-sm text-muted">
            {inactive
              ? "Your account has been deactivated. Contact a Super Admin."
              : "Your sign-in succeeded but no active platform profile exists. Ask a Super Admin to provision your access."}
          </p>
          <ActionForm action={signOut} className="mt-6">
            <Button type="submit" variant="secondary" className="w-full">Sign out</Button>
          </ActionForm>
        </div>
      </div>
    </div>
  );
}
