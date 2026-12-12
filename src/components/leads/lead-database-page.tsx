import { LeadForm } from "@/components/leads/lead-form";
import { LeadTable } from "@/components/leads/lead-table";
import { PageHeader } from "@/components/page-header";
import { requireProfile } from "@/lib/auth";
import { listLeads } from "@/lib/data/leads";
import { canWrite } from "@/lib/roles";
import { createClient } from "@/lib/supabase/server";
import type { LeadType } from "@/lib/validation";

export type LeadSearchParams = Promise<{ q?: string; status?: string; page?: string }>;

export async function LeadDatabasePage({ leadType, title, description, basePath, searchParams }: { leadType: LeadType; title: string; description: string; basePath: string; searchParams: LeadSearchParams }) {
  const [profile, sp] = await Promise.all([requireProfile(), searchParams]);
  const supabase = await createClient();
  const page = Number.parseInt(sp.page ?? "1", 10) || 1;
  const result = await listLeads(supabase, { type: leadType, q: sp.q, status: sp.status, page });
  const editable = canWrite(profile.role);

  return (
    <>
      <PageHeader title={title} description={description} status="implemented" />
      {editable ? (
        <div className="mb-4">
          <LeadForm leadType={leadType} />
        </div>
      ) : null}
      <LeadTable basePath={basePath} {...result} q={sp.q} status={sp.status} canEdit={editable} />
    </>
  );
}
