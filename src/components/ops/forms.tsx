"use client";
import { createCampaign, createKnowledge, createTask } from "@/app/(app)/ops-actions";
import { Field, FormMessage, SubmitButton, useActionForm } from "@/components/form";
import { Input, Select, Textarea } from "@/components/ui/input";
import type { ActionResult } from "@/lib/action-result";
import { humanize } from "@/lib/utils";
import { KNOWLEDGE_CATEGORIES, TASK_PRIORITIES, TASK_TYPES } from "@/lib/validation";
import { CollapsibleForm } from "./collapsible-form";

function Footer({ state, label, pending }: { state: ActionResult; label: string; pending: boolean }) {
  return (
    <div className="flex flex-col gap-3 sm:col-span-2 sm:flex-row sm:items-center">
      <SubmitButton pending={pending}>{label}</SubmitButton>
      <FormMessage state={state} />
    </div>
  );
}

export function CampaignForm() {
  const { state, pending, formProps } = useActionForm(createCampaign, { resetOnSuccess: true });
  const e = state.fieldErrors ?? {};
  return (
    <CollapsibleForm label="New campaign" title="New research campaign (draft)">
      <form {...formProps} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Campaign name" name="name" error={e.name} required>
          <Input id="name" name="name" maxLength={160} aria-invalid={Boolean(e.name)} />
        </Field>
        <Field label="Target lead type" name="target_lead_type" error={e.target_lead_type} required>
          <Select id="target_lead_type" name="target_lead_type" defaultValue="mixed">
            <option value="mixed">Mixed</option>
            <option value="doctor">Doctors</option>
            <option value="clinic">Clinics</option>
            <option value="distributor">Distributors</option>
          </Select>
        </Field>
        <Field label="Target regions" name="target_regions" error={e.target_regions} hint="Comma separated, e.g. Maharashtra, Pune">
          <Input id="target_regions" name="target_regions" maxLength={500} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Start date" name="starts_on" error={e.starts_on}>
            <Input id="starts_on" name="starts_on" type="date" />
          </Field>
          <Field label="End date" name="ends_on" error={e.ends_on}>
            <Input id="ends_on" name="ends_on" type="date" aria-invalid={Boolean(e.ends_on)} />
          </Field>
        </div>
        <Field label="Description" name="description" error={e.description} className="sm:col-span-2">
          <Textarea id="description" name="description" maxLength={2000} rows={3} />
        </Field>
        <Footer state={state} pending={pending} label="Save draft" />
      </form>
    </CollapsibleForm>
  );
}

export function TaskForm() {
  const { state, pending, formProps } = useActionForm(createTask, { resetOnSuccess: true });
  const e = state.fieldErrors ?? {};
  return (
    <CollapsibleForm label="New task" title="New manual task">
      <form {...formProps} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Title" name="title" error={e.title} required className="sm:col-span-2">
          <Input id="title" name="title" maxLength={200} aria-invalid={Boolean(e.title)} />
        </Field>
        <Field label="Type" name="task_type" error={e.task_type}>
          <Select id="task_type" name="task_type" defaultValue="manual">
            {TASK_TYPES.map((t) => (
              <option key={t} value={t}>
                {humanize(t)}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Priority" name="priority" error={e.priority}>
          <Select id="priority" name="priority" defaultValue="normal">
            {TASK_PRIORITIES.map((t) => (
              <option key={t} value={t}>
                {humanize(t)}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Due" name="due_at" error={e.due_at}>
          <Input id="due_at" name="due_at" type="datetime-local" />
        </Field>
        <Field label="Description" name="description" error={e.description} className="sm:col-span-2">
          <Textarea id="description" name="description" maxLength={4000} rows={3} />
        </Field>
        <Footer state={state} pending={pending} label="Add task" />
      </form>
    </CollapsibleForm>
  );
}

export function KnowledgeForm() {
  const { state, pending, formProps } = useActionForm(createKnowledge, { resetOnSuccess: true });
  const e = state.fieldErrors ?? {};
  return (
    <CollapsibleForm label="New entry" title="New knowledge entry (draft)">
      <form {...formProps} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Title" name="title" error={e.title} required>
          <Input id="title" name="title" maxLength={200} aria-invalid={Boolean(e.title)} />
        </Field>
        <Field label="Category" name="category" error={e.category}>
          <Select id="category" name="category" defaultValue="general">
            {KNOWLEDGE_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {humanize(c)}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Content" name="content" error={e.content} required className="sm:col-span-2">
          <Textarea id="content" name="content" rows={8} maxLength={50000} aria-invalid={Boolean(e.content)} />
        </Field>
        <Field label="Source reference" name="source_reference" error={e.source_reference} hint="Document name or URL this content comes from" className="sm:col-span-2">
          <Input id="source_reference" name="source_reference" maxLength={500} />
        </Field>
        <Footer state={state} pending={pending} label="Save draft" />
      </form>
    </CollapsibleForm>
  );
}
