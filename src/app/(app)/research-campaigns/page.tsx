import { ActionForm } from "@/components/form";
import type { Metadata } from "next";
import { Target } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { CampaignForm } from "@/components/ops/forms";
import { EmptyState, ErrorState, NotImplementedNotice } from "@/components/states";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { requireProfile } from "@/lib/auth";
import { canWrite, isSuperAdmin } from "@/lib/roles";
import { createClient } from "@/lib/supabase/server";
import { formatDate, humanize } from "@/lib/utils";
import { approveCampaign, cancelCampaign } from "../ops-actions";

export const metadata: Metadata = { title: "Research Campaigns" };

type Campaign = { id: string; name: string; description: string | null; target_lead_type: string | null; target_regions: string[]; status: string; starts_on: string | null; ends_on: string | null; approved_at: string | null; created_at: string };

export default async function ResearchCampaignsPage() {
  const profile = await requireProfile();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("research_campaigns")
    .select("id, name, description, target_lead_type, target_regions, status, starts_on, ends_on, approved_at, created_at")
    .order("created_at", { ascending: false })
    .limit(100);
  const rows = (data ?? []) as Campaign[];

  return (
    <>
      <PageHeader title="Research Campaigns" description="Plan and approve lead research campaigns." status="partial" />
      <NotImplementedNotice className="mb-4" title="Campaign execution is not implemented" plannedFor="Module 07B+">
        Campaigns can be drafted and approved by the founder. Approval records intent only: no campaign can run until the GRO-01 worker runtime exists. No automated discovery starts from this page.
      </NotImplementedNotice>
      {canWrite(profile.role) ? (
        <div className="mb-4">
          <CampaignForm />
        </div>
      ) : null}
      {error ? (
        <ErrorState message={error.message} />
      ) : rows.length === 0 ? (
        <Card>
          <EmptyState icon={Target} title="No campaigns yet" description="Draft a campaign to define target lead types and regions." />
        </Card>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {rows.map((c) => (
            <li key={c.id}>
              <Card className="flex h-full flex-col p-4">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="min-w-0 text-sm font-semibold">{c.name}</h2>
                  <StatusBadge value={c.status} />
                </div>
                {c.description ? <p className="mt-2 text-xs leading-relaxed text-foreground/75">{c.description}</p> : null}
                <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <dt className="text-muted">Target</dt>
                    <dd>{c.target_lead_type ? humanize(c.target_lead_type) : "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-muted">Regions</dt>
                    <dd className="truncate">{c.target_regions.length ? c.target_regions.join(", ") : "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-muted">Dates</dt>
                    <dd>
                      {formatDate(c.starts_on)} – {formatDate(c.ends_on)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted">Approved</dt>
                    <dd>{formatDate(c.approved_at)}</dd>
                  </div>
                </dl>
                <div className="mt-auto flex flex-wrap gap-2 pt-4">
                  {c.status === "draft" && isSuperAdmin(profile.role) ? (
                    <ActionForm action={approveCampaign}>
                      <input type="hidden" name="campaign_id" value={c.id} />
                      <Button type="submit" size="sm" variant="success">
                        Approve
                      </Button>
                    </ActionForm>
                  ) : null}
                  {(c.status === "draft" || c.status === "approved") && canWrite(profile.role) ? (
                    <ActionForm action={cancelCampaign}>
                      <input type="hidden" name="campaign_id" value={c.id} />
                      <Button type="submit" size="sm" variant="outline">
                        Cancel
                      </Button>
                    </ActionForm>
                  ) : null}
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
