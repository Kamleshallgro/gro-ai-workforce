import type { Metadata } from "next";
import { BarChart3 } from "lucide-react";
import { SimpleBarChart, type BarDatum } from "@/components/charts/bar-chart";
import { PageHeader } from "@/components/page-header";
import { EmptyState, ErrorState, NotImplementedNotice } from "@/components/states";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatNumber, humanize } from "@/lib/utils";
import { LEAD_STATUSES, LEAD_TYPES } from "@/lib/validation";

export const metadata: Metadata = { title: "Reports and Analytics" };

function Breakdown({ title, description, data, error }: { title: string; description: string; data: BarDatum[]; error: string | null }) {
  const total = data.reduce((s, d) => s + d.value, 0);
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        {error ? (
          <ErrorState message={error} />
        ) : total === 0 ? (
          <EmptyState icon={BarChart3} title="No data yet" description="Charts appear once lead records exist." />
        ) : (
          <>
            <SimpleBarChart data={data} ariaLabel={`${title}: ${data.map((d) => `${d.label} ${d.value}`).join(", ")}`} />
            <details className="mt-3">
              <summary className="cursor-pointer text-xs text-muted hover:text-foreground">View as table</summary>
              <Table className="mt-2 min-w-0">
                <THead>
                  <tr>
                    <TH>Category</TH>
                    <TH className="text-right">Count</TH>
                  </tr>
                </THead>
                <TBody>
                  {data.map((d) => (
                    <TR key={d.label}>
                      <TD>{d.label}</TD>
                      <TD className="text-right tabular-nums">{formatNumber(d.value)}</TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            </details>
          </>
        )}
      </CardContent>
    </Card>
  );
}

export default async function ReportsPage() {
  await requireProfile();
  const supabase = await createClient();
  const count = () => supabase.from("leads").select("id", { count: "exact", head: true });
  const [typeRes, statusRes] = await Promise.all([
    Promise.all(LEAD_TYPES.map((t) => count().eq("lead_type", t))),
    Promise.all(LEAD_STATUSES.map((s) => count().eq("status", s))),
  ]);
  const typeErr = typeRes.find((r) => r.error)?.error?.message ?? null;
  const statusErr = statusRes.find((r) => r.error)?.error?.message ?? null;

  return (
    <>
      <PageHeader title="Reports and Analytics" description="Live breakdowns of lead data." status="partial" />
      <div className="grid gap-4 lg:grid-cols-2">
        <Breakdown title="Leads by type" description="Doctor, clinic and distributor records" error={typeErr} data={LEAD_TYPES.map((t, i) => ({ label: humanize(t), value: typeRes[i]?.count ?? 0 }))} />
        <Breakdown title="Leads by status" description="Verification and qualification progress" error={statusErr} data={LEAD_STATUSES.map((s, i) => ({ label: humanize(s), value: statusRes[i]?.count ?? 0 }))} />
      </div>
      <NotImplementedNotice className="mt-4" title="Advanced analytics not implemented" plannedFor="Later module">
        Trend reports, agent performance, conversion analytics, cost reports and exports are not built yet.
      </NotImplementedNotice>
    </>
  );
}
