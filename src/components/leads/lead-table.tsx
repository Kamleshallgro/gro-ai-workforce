import { ActionForm } from "@/components/form";
import Link from "next/link";
import { Search } from "lucide-react";
import { updateLeadStatus } from "@/app/(app)/lead-actions";
import { EmptyState, ErrorState } from "@/components/states";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { PAGE_SIZE, type LeadRow } from "@/lib/data/leads";
import { formatDate, humanize } from "@/lib/utils";
import { LEAD_STATUSES } from "@/lib/validation";

type Props = {
  basePath: string;
  rows: LeadRow[];
  count: number;
  page: number;
  error: string | null;
  q?: string;
  status?: string;
  canEdit: boolean;
  showType?: boolean;
};

export function LeadTable({ basePath, rows, count, page, error, q, status, canEdit, showType = false }: Props) {
  const pages = Math.max(1, Math.ceil(count / PAGE_SIZE));
  const qs = (p: number) => {
    const s = new URLSearchParams();
    if (q) s.set("q", q);
    if (status) s.set("status", status);
    if (p > 1) s.set("page", String(p));
    const str = s.toString();
    return str ? `${basePath}?${str}` : basePath;
  };

  return (
    <Card>
      <form method="get" action={basePath} className="flex flex-col gap-2 border-b border-border p-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <Input name="q" defaultValue={q} placeholder="Search name, city, specialization" className="pl-9" aria-label="Search leads" />
        </div>
        <Select name="status" defaultValue={status ?? ""} className="sm:w-48" aria-label="Filter by status">
          <option value="">All statuses</option>
          {LEAD_STATUSES.map((s) => (
            <option key={s} value={s}>
              {humanize(s)}
            </option>
          ))}
        </Select>
        <Button type="submit" variant="secondary">
          Apply
        </Button>
      </form>

      {error ? (
        <div className="p-4">
          <ErrorState message={error} />
        </div>
      ) : rows.length === 0 ? (
        <EmptyState title={q || status ? "No leads match these filters" : "No leads recorded yet"} description={q || status ? "Try a different search." : "Leads appear here once added manually. Automated research is not active in Module 07A."} />
      ) : (
        <>
          {/* Mobile: card list */}
          <ul className="divide-y divide-border md:hidden">
            {rows.map((r) => (
              <li key={r.id} className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{r.organization_name ?? r.contact_name}</p>
                    {r.organization_name && r.contact_name ? <p className="truncate text-xs text-muted">{r.contact_name}</p> : null}
                  </div>
                  <StatusBadge value={r.status} />
                </div>
                <p className="mt-1.5 text-xs text-muted">
                  {[showType ? humanize(r.lead_type) : null, r.specialization, [r.city, r.state].filter(Boolean).join(", ")].filter(Boolean).join(" · ") || "—"}
                </p>
                {r.business_email || r.business_phone ? <p className="mt-1 break-all text-xs text-foreground/80">{[r.business_email, r.business_phone].filter(Boolean).join(" · ")}</p> : null}
                {canEdit ? <StatusForm id={r.id} status={r.status} /> : null}
              </li>
            ))}
          </ul>
          {/* Tablet/desktop: table */}
          <div className="hidden md:block">
            <Table>
              <THead>
                <tr>
                  <TH>Name</TH>
                  {showType ? <TH>Type</TH> : null}
                  <TH>Specialization</TH>
                  <TH>Location</TH>
                  <TH>Business contact</TH>
                  <TH>Status</TH>
                  <TH>Added</TH>
                </tr>
              </THead>
              <TBody>
                {rows.map((r) => (
                  <TR key={r.id}>
                    <TD>
                      <p className="font-medium">{r.organization_name ?? r.contact_name}</p>
                      {r.organization_name && r.contact_name ? <p className="text-xs text-muted">{r.contact_name}</p> : null}
                    </TD>
                    {showType ? <TD>{humanize(r.lead_type)}</TD> : null}
                    <TD className="text-muted">{r.specialization ?? "—"}</TD>
                    <TD className="text-muted">{[r.city, r.state].filter(Boolean).join(", ") || "—"}</TD>
                    <TD className="max-w-[220px] break-all text-xs text-muted">{[r.business_email, r.business_phone].filter(Boolean).join(" · ") || "—"}</TD>
                    <TD>{canEdit ? <StatusForm id={r.id} status={r.status} compact /> : <StatusBadge value={r.status} />}</TD>
                    <TD className="whitespace-nowrap text-xs text-muted">{formatDate(r.created_at)}</TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          </div>
          <div className="flex items-center justify-between gap-2 border-t border-border p-3 text-xs text-muted">
            <span>
              {count} record{count === 1 ? "" : "s"} · page {page} of {pages}
            </span>
            <div className="flex gap-2">
              {page > 1 ? (
                <Button asChild variant="secondary" size="sm">
                  <Link href={qs(page - 1)}>Previous</Link>
                </Button>
              ) : null}
              {page < pages ? (
                <Button asChild variant="secondary" size="sm">
                  <Link href={qs(page + 1)}>Next</Link>
                </Button>
              ) : null}
            </div>
          </div>
        </>
      )}
    </Card>
  );
}

function StatusForm({ id, status, compact = false }: { id: string; status: string; compact?: boolean }) {
  return (
    <ActionForm action={updateLeadStatus} className={compact ? "flex items-center gap-1.5" : "mt-3 flex items-center gap-2"}>
      <input type="hidden" name="lead_id" value={id} />
      <Select name="status" defaultValue={status} className={compact ? "h-8 w-40 text-xs md:h-8" : "flex-1"} aria-label="Lead status">
        {LEAD_STATUSES.map((s) => (
          <option key={s} value={s}>
            {humanize(s)}
          </option>
        ))}
      </Select>
      <Button type="submit" variant="outline" size="sm">
        Update
      </Button>
    </ActionForm>
  );
}
