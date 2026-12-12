import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { hasRole, isRole, type Role } from "@/lib/roles";

export type Profile = {
  id: string;
  email: string;
  full_name: string | null;
  role: Role;
  is_active: boolean;
  timezone: string;
};

export type AuthState =
  | { status: "unauthenticated" }
  | { status: "no_profile"; email: string | null }
  | { status: "unavailable"; message: string }
  | { status: "inactive"; profile: Profile }
  | { status: "authorized"; profile: Profile };

/** Server-side identity resolution, cached per request. */
export const getAuthState = cache(async (): Promise<AuthState> => {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) return { status: "unauthenticated" };

  const { data, error: profileError } = await supabase
    .from("profiles")
    .select("id, email, full_name, role, is_active, timezone")
    .eq("id", user.id)
    .maybeSingle();

  // A failed lookup is not the same as a missing profile: never tell a user they
  // lack access because the database was unreachable.
  if (profileError) return { status: "unavailable", message: profileError.message };
  if (!data || !isRole(data.role)) {
    return { status: "no_profile", email: user.email ?? null };
  }
  const profile: Profile = { ...data, role: data.role };
  if (!profile.is_active) return { status: "inactive", profile };
  return { status: "authorized", profile };
});

/** For pages/layouts: redirect unless the user holds at least `required`. */
export async function requireProfile(required: Role = "viewer"): Promise<Profile> {
  const state = await getAuthState();
  if (state.status === "unauthenticated") redirect("/login");
  if (state.status === "unavailable") throw new Error("Could not verify your access because the database is unavailable. Please try again.");
  if (state.status !== "authorized") redirect("/access-pending");
  if (!hasRole(state.profile.role, required)) redirect("/dashboard?denied=1");
  return state.profile;
}

export class AuthorizationError extends Error {}

/** For server actions: throw instead of redirecting. RLS enforces this again in the DB. */
export async function authorizeAction(required: Role): Promise<Profile> {
  const state = await getAuthState();
  if (state.status === "unavailable") throw new AuthorizationError("Could not verify your access. Please try again.");
  if (state.status !== "authorized") throw new AuthorizationError("You are not signed in.");
  if (!hasRole(state.profile.role, required)) {
    throw new AuthorizationError("You do not have permission to perform this action.");
  }
  return state.profile;
}
