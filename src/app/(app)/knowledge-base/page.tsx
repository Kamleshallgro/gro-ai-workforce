import { ActionForm } from "@/components/form";
import type { Metadata } from "next";
import { Library } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { KnowledgeForm } from "@/components/ops/forms";
import { EmptyState, ErrorState } from "@/components/states";
import { StatusBadge } from "@/components/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { requireProfile } from "@/lib/auth";
import { canWrite, isSuperAdmin } from "@/lib/roles";
import { createClient } from "@/lib/supabase/server";
import { formatDate, humanize } from "@/lib/utils";
import { approveKnowledge } from "../ops-actions";

export const metadata: Metadata = { title: "Company Knowledge Base" };

type Entry = { id: string; title: string; category: string; content: string; source_reference: string | null; status: string; version: number; updated_at: string };

export default async function KnowledgeBasePage() {
  const profile = await requireProfile();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("company_knowledge")
    .select("id, title, category, content, source_reference, status, version, updated_at")
    .neq("status", "archived")
    .order("updated_at", { ascending: false })
    .limit(100);
  const rows = (data ?? []) as Entry[];

  return (
    <>
      <PageHeader
        title="Company Knowledge Base"
        description="Approved company information that agents will use as their source of truth. Only founder-approved entries should be relied on."
        status="implemented"
      />
      {canWrite(profile.role) ? (
        <div className="mb-4">
          <KnowledgeForm />
        </div>
      ) : null}
      {error ? (
        <ErrorState message={error.message} />
      ) : rows.length === 0 ? (
        <Card>
          <EmptyState icon={Library} title="No knowledge entries yet" description="Business documentation (products, brand, policies) has not been added. Add entries and have the founder approve them." />
        </Card>
      ) : (
        <ul className="grid gap-3 lg:grid-cols-2">
          {rows.map((k) => (
            <li key={k.id}>
              <Card className="flex h-full flex-col p-4">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="min-w-0 text-sm font-semibold">{k.title}</h2>
                  <StatusBadge value={k.status} />
                </div>
                <div className="mt-1 flex gap-1.5">
                  <Badge>{humanize(k.category)}</Badge>
                  <Badge>v{k.version}</Badge>
                </div>
                <p className="mt-3 line-clamp-4 whitespace-pre-line text-xs leading-relaxed text-foreground/80">{k.content}</p>
                <p className="mt-3 text-[11px] text-muted">
                  Updated {formatDate(k.updated_at)}
                  {k.source_reference ? ` · Source: ${k.source_reference}` : ""}
                </p>
                {k.status === "draft" && isSuperAdmin(profile.role) ? (
                  <ActionForm action={approveKnowledge} className="mt-auto pt-3">
                    <input type="hidden" name="knowledge_id" value={k.id} />
                    <Button type="submit" size="sm" variant="success">
                      Approve
                    </Button>
                  </ActionForm>
                ) : null}
              </Card>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
