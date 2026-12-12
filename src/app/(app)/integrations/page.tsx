import type { Metadata } from "next";
import { PlugZap } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { EmptyState, ErrorState, NotImplementedNotice } from "@/components/states";
import { StatusBadge } from "@/components/status-badge";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatDateTime, humanize } from "@/lib/utils";

export const metadata: Metadata = { title: "API Integrations" };

type Integration = { id: string; provider: string; display_name: string; category: string; status: string; is_enabled: boolean; last_checked_at: string | null; notes: string | null };

export default async function IntegrationsPage() {
  await requireProfile("admin");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("integration_settings")
    .select("id, provider, display_name, category, status, is_enabled, last_checked_at, notes")
    .order("category");
  const rows = (data ?? []) as Integration[];

  return (
    <>
      <PageHeader title="API Integrations" description="Registry of external services. Secrets are never stored in the database or shown in the browser." status="partial" />
      <NotImplementedNotice className="mb-4" title="No external integrations are connected" plannedFor="Module 07B+">
        Statuses below are read from the database and reflect reality: nothing is connected. Communication channels (WhatsApp, email) are locked at the database level for Module 07A. No API subscriptions have been purchased.
      </NotImplementedNotice>
      <Card className="mb-4 p-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium">Supabase (database &amp; authentication)</p>
            <p className="text-xs text-muted">Core platform service</p>
          </div>
          <StatusBadge value="connected" label={error ? "Error" : "Connected"} />
        </div>
      </Card>
      {error ? (
        <ErrorState message={error.message} />
      ) : rows.length === 0 ? (
        <Card>
          <EmptyState icon={PlugZap} title="No integrations registered" />
        </Card>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {rows.map((r) => (
            <li key={r.id}>
              <Card className="h-full p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{r.display_name}</p>
                    <p className="font-mono text-[11px] text-muted">{r.provider}</p>
                  </div>
                  <StatusBadge value={r.status} />
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  <Badge>{humanize(r.category)}</Badge>
                  <Badge variant={r.is_enabled ? "success" : "neutral"}>{r.is_enabled ? "Enabled" : "Disabled"}</Badge>
                  {r.category === "communication" ? <Badge variant="warning">Locked in 07A</Badge> : null}
                </div>
                {r.notes ? <p className="mt-3 text-xs text-foreground/75">{r.notes}</p> : null}
                <p className="mt-2 text-[11px] text-muted">Last checked: {formatDateTime(r.last_checked_at)}</p>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
