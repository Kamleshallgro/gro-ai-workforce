import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { ErrorState, NotImplementedNotice } from "@/components/states";
import { Card } from "@/components/ui/card";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatNumber, humanize } from "@/lib/utils";
import { PIPELINE_STAGES } from "@/lib/validation";

export const metadata: Metadata = { title: "CRM Pipeline" };

export default async function CrmPipelinePage() {
  await requireProfile();
  const supabase = await createClient();
  const stages = PIPELINE_STAGES.filter((s) => s !== "none");
  const results = await Promise.all(stages.map((s) => supabase.from("leads").select("id", { count: "exact", head: true }).eq("pipeline_stage", s)));
  const failed = results.find((r) => r.error);

  return (
    <>
      <PageHeader title="CRM Pipeline" description="Sales pipeline for qualified leads." status="planned" />
      <NotImplementedNotice className="mb-6" title="CRM pipeline management is not implemented" plannedFor="Phase 02">
        The database already stores a pipeline stage for each lead. Stage management, a deal board and outreach depend on Phase 02 agents (GRO-04, GRO-05, GRO-08), which are locked. No external communication is possible from this platform.
      </NotImplementedNotice>
      {failed?.error ? (
        <ErrorState message={failed.error.message} />
      ) : (
        <section aria-label="Pipeline stage counts" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {stages.map((s, i) => (
            <Card key={s} className="p-4">
              <p className="text-xs text-muted">{humanize(s)}</p>
              <p className="mt-2 text-xl font-semibold tabular-nums">{formatNumber(results[i]?.count ?? 0)}</p>
            </Card>
          ))}
        </section>
      )}
    </>
  );
}
