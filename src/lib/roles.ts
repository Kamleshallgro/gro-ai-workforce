export const ROLES = ["super_admin", "admin", "viewer"] as const;
export type Role = (typeof ROLES)[number];

const RANK: Record<Role, number> = { super_admin: 100, admin: 50, viewer: 10 };

export const ROLE_LABELS: Record<Role, string> = {
  super_admin: "Super Admin",
  admin: "Admin",
  viewer: "Viewer",
};

export function isRole(value: unknown): value is Role {
  return typeof value === "string" && (ROLES as readonly string[]).includes(value);
}

/** True when `role` is at least as privileged as `required`. */
export function hasRole(role: Role | null | undefined, required: Role): boolean {
  if (!role) return false;
  return RANK[role] >= RANK[required];
}

export function canWrite(role: Role | null | undefined): boolean {
  return hasRole(role, "admin");
}

export function isSuperAdmin(role: Role | null | undefined): boolean {
  return hasRole(role, "super_admin");
}
