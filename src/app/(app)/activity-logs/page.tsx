import type { Metadata } from "next";
import Link from "next/link";
import { Activity } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { EmptyState, ErrorState } from "@/components/states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { requireProfile } from "@/lib/auth";
import type { ActivityRow } from "@/lib/data/dashboard";
import { createClient } from "@/lib/supabase/server";
import { formatDateTime, humanize } from "@/lib/utils";

export const metadata: Metadata = { title: "Activity Logs" };
const PAGE = 50;

export default async function ActivityLogsPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  await requireProfile();
  const page = Math.max(1, Number.parseInt((await searchParams).page ?? "1", 10) || 1);
  const supabase = await createClient();
  const { data, error, count } = await supabase
    .from("activity_logs")
    .select("id, actor_type, action, entity_type, entity_id, created_at, actor_agent_id, profiles:actor_user_id(full_name, email)", { count: "exact" })
    .order("created_at", { ascending: false })
    .range((page - 1) * PAGE, page * PAGE - 1);
  const rows = (data ?? []) as unknown as ActivityRow[];
  const pages = Math.max(1, Math.ceil((count ?? 0) / PAGE));
  const actor = (r: ActivityRow) => r.actor_agent_id ?? r.profiles?.full_name ?? r.profiles?.email ?? humanize(r.actor_type);

  return (
    <>
      <PageHeader title="Activity Logs" description="Append-only audit trail of user, agent and system actions. Entries cannot be edited or deleted from the application." status="implemented" />
      <Card>
        {error ? (
          <div className="p-4">
            <ErrorState message={error.message} />
          </div>
        ) : rows.length === 0 ? (
          <EmptyState icon={Activity} title="No activity recorded yet" description="Actions such as adding leads or changing settings are recorded here." />
        ) : (
          <>
            <ul className="divide-y divide-border md:hidden">
              {rows.map((r) => (
                <li key={r.id} className="p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-medium">{r.action}</span>
                    <Badge>{r.actor_type}</Badge>
                  </div>
                  <p className="mt-1 text-xs text-muted">
                    {actor(r)} · {formatDateTime(r.created_at)}
                  </p>
                </li>
              ))}
            </ul>
            <div className="hidden md:block">
              <Table>
                <THead>
                  <tr>
                    <TH>Time (IST)</TH>
                    <TH>Actor</TH>
                    <TH>Action</TH>
                    <TH>Entity</TH>
                  </tr>
                </THead>
                <TBody>
                  {rows.map((r) => (
                    <TR key={r.id}>
                      <TD className="whitespace-nowrap text-xs text-muted">{formatDateTime(r.created_at)}</TD>
                      <TD>
                        <span className="mr-2">{actor(r)}</span>
                        <Badge>{r.actor_type}</Badge>
                      </TD>
                      <TD className="font-mono text-xs">{r.action}</TD>
                      <TD className="text-xs text-muted">{r.entity_type ? `${r.entity_type}${r.entity_id ? ` · ${r.entity_id.slice(0, 8)}` : ""}` : "—"}</TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            </div>
            <div className="flex items-center justify-between border-t border-border p-3 text-xs text-muted">
              <span>
                Page {page} of {pages}
              </span>
              <div className="flex gap-2">
                {page > 1 ? (
                  <Button asChild size="sm" variant="secondary">
                    <Link href={`/activity-logs?page=${page - 1}`}>Previous</Link>
                  </Button>
                ) : null}
                {page < pages ? (
                  <Button asChild size="sm" variant="secondary">
                    <Link href={`/activity-logs?page=${page + 1}`}>Next</Link>
                  </Button>
                ) : null}
              </div>
            </div>
          </>
        )}
      </Card>
    </>
  );
}
