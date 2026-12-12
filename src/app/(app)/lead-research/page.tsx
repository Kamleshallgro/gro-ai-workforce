import type { Metadata } from "next";
import { LeadForm } from "@/components/leads/lead-form";
import { LeadTable } from "@/components/leads/lead-table";
import type { LeadSearchParams } from "@/components/leads/lead-database-page";
import { PageHeader } from "@/components/page-header";
import { NotImplementedNotice } from "@/components/states";
import { requireProfile } from "@/lib/auth";
import { listLeads } from "@/lib/data/leads";
import { canWrite } from "@/lib/roles";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Lead Research" };

export default async function LeadResearchPage({ searchParams }: { searchParams: LeadSearchParams }) {
  const [profile, sp] = await Promise.all([requireProfile(), searchParams]);
  const supabase = await createClient();
  const result = await listLeads(supabase, { q: sp.q, status: sp.status, page: Number.parseInt(sp.page ?? "1", 10) || 1 });
  const editable = canWrite(profile.role);
  return (
    <>
      <PageHeader title="Lead Research" description="All professional leads across doctors, clinics and distributors." status="partial" />
      <NotImplementedNotice className="mb-4" title="Automated lead discovery is not active" plannedFor="Module 07B+">
        GRO-01 (Lead Research Executive) has no worker runtime yet, and no data-source integrations are connected. Leads can be added and reviewed manually. No automated discovery, scraping or external contact takes place.
      </NotImplementedNotice>
      {editable ? (
        <div className="mb-4">
          <LeadForm leadType="clinic" allowTypeChoice />
        </div>
      ) : null}
      <LeadTable basePath="/lead-research" {...result} q={sp.q} status={sp.status} canEdit={editable} showType />
    </>
  );
}
