import { ActionForm } from "@/components/form";
import type { Metadata } from "next";
import { ClipboardList } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { TaskForm } from "@/components/ops/forms";
import { EmptyState, ErrorState, NotImplementedNotice } from "@/components/states";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Select } from "@/components/ui/input";
import { requireProfile } from "@/lib/auth";
import { canWrite } from "@/lib/roles";
import { createClient } from "@/lib/supabase/server";
import { formatDateTime, humanize } from "@/lib/utils";
import { TASK_STATUSES } from "@/lib/validation";
import { updateTaskStatus } from "../ops-actions";

export const metadata: Metadata = { title: "Task Queue" };

type Task = { id: string; title: string; description: string | null; task_type: string; status: string; priority: string; assigned_agent_id: string | null; due_at: string | null; created_at: string };

export default async function TaskQueuePage() {
  const profile = await requireProfile();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tasks")
    .select("id, title, description, task_type, status, priority, assigned_agent_id, due_at, created_at")
    .order("created_at", { ascending: false })
    .limit(100);
  const rows = (data ?? []) as Task[];
  const editable = canWrite(profile.role);

  return (
    <>
      <PageHeader title="Task Queue" description="Manual work items. Agent task execution arrives with the worker runtime." status="partial" />
      <NotImplementedNotice className="mb-4" title="Agents do not process tasks yet" plannedFor="Module 07B">
        Tasks are tracked for people. Assignment to AI agents and automatic processing require the worker runtime.
      </NotImplementedNotice>
      {editable ? (
        <div className="mb-4">
          <TaskForm />
        </div>
      ) : null}
      {error ? (
        <ErrorState message={error.message} />
      ) : rows.length === 0 ? (
        <Card>
          <EmptyState icon={ClipboardList} title="Queue is empty" />
        </Card>
      ) : (
        <Card>
          <ul className="divide-y divide-border">
            {rows.map((t) => (
              <li key={t.id} className="flex flex-col gap-3 p-4 md:flex-row md:items-center md:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-medium">{t.title}</p>
                    <StatusBadge value={t.priority} />
                  </div>
                  <p className="mt-1 text-xs text-muted">
                    {humanize(t.task_type)} · Due {formatDateTime(t.due_at)} · {t.assigned_agent_id ?? "Human"}
                  </p>
                </div>
                {editable ? (
                  <ActionForm action={updateTaskStatus} className="flex shrink-0 items-center gap-2">
                    <input type="hidden" name="task_id" value={t.id} />
                    <Select name="status" defaultValue={t.status} className="h-9 w-40 md:h-8" aria-label="Task status">
                      {TASK_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {humanize(s)}
                        </option>
                      ))}
                    </Select>
                    <Button type="submit" size="sm" variant="outline">
                      Update
                    </Button>
                  </ActionForm>
                ) : (
                  <StatusBadge value={t.status} />
                )}
              </li>
            ))}
          </ul>
        </Card>
      )}
    </>
  );
}
