import "server-only";
import type { ServerSupabase } from "@/lib/supabase/server";
import { LEAD_STATUSES, type LeadType } from "@/lib/validation";

export const PAGE_SIZE = 25;

export type LeadRow = {
  id: string;
  lead_type: LeadType;
  organization_name: string | null;
  contact_name: string | null;
  designation: string | null;
  specialization: string | null;
  business_email: string | null;
  business_phone: string | null;
  website: string | null;
  city: string | null;
  state: string | null;
  status: (typeof LEAD_STATUSES)[number];
  data_basis: string;
  created_at: string;
};

export type LeadQuery = { type?: LeadType; q?: string; status?: string; page?: number };

/** Escape characters that carry meaning in PostgREST `or` filters and LIKE patterns. */
export function sanitizeSearch(input: string): string {
  return input.replace(/[%_\\,().*:"']/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
}

export async function listLeads(supabase: ServerSupabase, query: LeadQuery) {
  const page = Math.max(1, Math.floor(query.page ?? 1));
  let req = supabase
    .from("leads")
    .select("id, lead_type, organization_name, contact_name, designation, specialization, business_email, business_phone, website, city, state, status, data_basis, created_at", { count: "exact" })
    .order("created_at", { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);

  if (query.type) req = req.eq("lead_type", query.type);
  if (query.status && (LEAD_STATUSES as readonly string[]).includes(query.status)) req = req.eq("status", query.status);
  const q = query.q ? sanitizeSearch(query.q) : "";
  if (q) {
    const p = `%${q}%`;
    req = req.or(`organization_name.ilike.${p},contact_name.ilike.${p},city.ilike.${p},specialization.ilike.${p}`);
  }
  const { data, error, count } = await req;
  return { rows: (data ?? []) as LeadRow[], error: error?.message ?? null, count: count ?? 0, page };
}
