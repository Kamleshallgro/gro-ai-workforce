"use client";
import { Field, FormMessage, SubmitButton, useActionForm } from "@/components/form";
import { Input, Select, Textarea } from "@/components/ui/input";
import { humanize } from "@/lib/utils";
import { LEAD_TYPES } from "@/lib/validation";
import { saveBudget, setEmergencyPause, updateCompanyProfile, updateResearchPreferences, updateUserProfile } from "./actions";

export function UserProfileForm({ fullName, email }: { fullName: string | null; email: string }) {
  const { state, pending, formProps } = useActionForm(updateUserProfile);
  return (
    <form {...formProps} className="grid gap-4 sm:grid-cols-2">
      <Field label="Full name" name="full_name" error={state.fieldErrors?.full_name} required>
        <Input id="full_name" name="full_name" defaultValue={fullName ?? ""} maxLength={120} />
      </Field>
      <Field label="Email" name="email" hint="Managed by authentication">
        <Input id="email" value={email} disabled readOnly />
      </Field>
      <div className="flex flex-col gap-3 sm:col-span-2 sm:flex-row sm:items-center">
        <SubmitButton pending={pending}>Save profile</SubmitButton>
        <FormMessage state={state} />
      </div>
    </form>
  );
}

export type CompanyProfile = { company_name: string; website: string; industry: string; country: string; support_email: string | null; address: string | null };

export function CompanyProfileForm({ value, editable }: { value: CompanyProfile; editable: boolean }) {
  const { state, pending, formProps } = useActionForm(updateCompanyProfile);
  const e = state.fieldErrors ?? {};
  return (
    <form {...formProps} className="grid gap-4 sm:grid-cols-2">
      <fieldset disabled={!editable} className="contents">
        <Field label="Company name" name="company_name" error={e.company_name} required>
          <Input id="company_name" name="company_name" defaultValue={value.company_name} />
        </Field>
        <Field label="Website" name="website" error={e.website} required>
          <Input id="website" name="website" type="url" defaultValue={value.website} />
        </Field>
        <Field label="Industry" name="industry" error={e.industry} required>
          <Input id="industry" name="industry" defaultValue={value.industry} />
        </Field>
        <Field label="Country" name="country" error={e.country} required>
          <Input id="country" name="country" defaultValue={value.country} />
        </Field>
        <Field label="Business support email" name="support_email" error={e.support_email}>
          <Input id="support_email" name="support_email" type="email" defaultValue={value.support_email ?? ""} />
        </Field>
        <Field label="Business address" name="address" error={e.address}>
          <Textarea id="address" name="address" rows={2} defaultValue={value.address ?? ""} />
        </Field>
        {editable ? (
          <div className="flex flex-col gap-3 sm:col-span-2 sm:flex-row sm:items-center">
            <SubmitButton pending={pending}>Save company profile</SubmitButton>
            <FormMessage state={state} />
          </div>
        ) : (
          <p className="text-xs text-muted sm:col-span-2">Only a Super Admin can edit the company profile.</p>
        )}
      </fieldset>
    </form>
  );
}

export type ResearchPreferences = { target_lead_types: string[]; target_regions: string[]; require_manual_verification: boolean; min_qualification_score: number; daily_research_limit: number };

export function ResearchPreferencesForm({ value, editable }: { value: ResearchPreferences; editable: boolean }) {
  const { state, pending, formProps } = useActionForm(updateResearchPreferences);
  const e = state.fieldErrors ?? {};
  return (
    <form {...formProps} className="grid gap-4 sm:grid-cols-2">
      <fieldset disabled={!editable} className="contents">
        <div className="flex flex-col gap-2">
          <span className="text-xs font-medium text-muted">Target lead types</span>
          <div className="flex flex-wrap gap-4">
            {LEAD_TYPES.map((t) => (
              <label key={t} className="flex min-h-10 items-center gap-2 text-sm">
                <input type="checkbox" name="target_lead_types" value={t} defaultChecked={value.target_lead_types.includes(t)} className="size-5 accent-[#D4AF37]" />
                {humanize(t)}
              </label>
            ))}
          </div>
          {e.target_lead_types ? <p className="text-xs text-danger">{e.target_lead_types[0]}</p> : null}
        </div>
        <Field label="Target regions" name="target_regions" error={e.target_regions} hint="Comma separated">
          <Input id="target_regions" name="target_regions" defaultValue={value.target_regions.join(", ")} />
        </Field>
        <Field label="Minimum qualification score (0–100)" name="min_qualification_score" error={e.min_qualification_score}>
          <Input id="min_qualification_score" name="min_qualification_score" type="number" min={0} max={100} inputMode="numeric" defaultValue={value.min_qualification_score} />
        </Field>
        <Field label="Daily research limit" name="daily_research_limit" error={e.daily_research_limit} hint="Applies once automated research exists. 0 = none.">
          <Input id="daily_research_limit" name="daily_research_limit" type="number" min={0} inputMode="numeric" defaultValue={value.daily_research_limit} />
        </Field>
        <label className="flex min-h-10 items-center gap-2 text-sm sm:col-span-2">
          <input type="checkbox" name="require_manual_verification" defaultChecked={value.require_manual_verification} className="size-5 accent-[#D4AF37]" />
          Require manual verification before qualification
        </label>
        {editable ? (
          <div className="flex flex-col gap-3 sm:col-span-2 sm:flex-row sm:items-center">
            <SubmitButton pending={pending}>Save preferences</SubmitButton>
            <FormMessage state={state} />
          </div>
        ) : (
          <p className="text-xs text-muted sm:col-span-2">Admins and Super Admins can edit research preferences.</p>
        )}
      </fieldset>
    </form>
  );
}

export function BudgetForm({ period, limit, threshold }: { period: "daily" | "monthly"; limit: number | null; threshold: number }) {
  const { state, pending, formProps } = useActionForm(saveBudget);
  const e = state.fieldErrors ?? {};
  return (
    <form {...formProps} className="grid gap-3 rounded-lg border border-border p-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
      <input type="hidden" name="period" value={period} />
      <Field label={`Global ${period} limit (INR)`} name={`limit_amount_${period}`} error={e.limit_amount}>
        <Input id={`limit_amount_${period}`} name="limit_amount" type="number" min={0} step="0.01" inputMode="decimal" defaultValue={limit ?? ""} placeholder="Not set" />
      </Field>
      <Field label="Alert at (%)" name={`alert_${period}`} error={e.alert_threshold_pct}>
        <Input id={`alert_${period}`} name="alert_threshold_pct" type="number" min={1} max={100} inputMode="numeric" defaultValue={threshold} />
      </Field>
      <SubmitButton pending={pending} variant="secondary">Save</SubmitButton>
      <div className="sm:col-span-3">
        <FormMessage state={state} />
      </div>
    </form>
  );
}

export function EmergencyPauseForm({ requested, reason }: { requested: boolean; reason: string | null }) {
  const { state, pending, formProps } = useActionForm(setEmergencyPause);
  return (
    <form {...formProps} className="flex flex-col gap-3">
      <input type="hidden" name="requested" value={requested ? "false" : "true"} />
      {!requested ? (
        <Field label="Reason (optional)" name="reason" error={state.fieldErrors?.reason}>
          <Input id="reason" name="reason" maxLength={500} />
        </Field>
      ) : reason ? (
        <p className="text-xs text-muted">Reason: {reason}</p>
      ) : null}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <SubmitButton pending={pending} variant={requested ? "secondary" : "danger"}>{requested ? "Clear pause request" : "Request emergency pause"}</SubmitButton>
        <FormMessage state={state} />
      </div>
    </form>
  );
}

export function RoleSelect({ defaultValue }: { defaultValue: string }) {
  return (
    <Select name="role" defaultValue={defaultValue} className="h-9 w-36 md:h-8" aria-label="Role">
      <option value="viewer">Viewer</option>
      <option value="admin">Admin</option>
      <option value="super_admin">Super Admin</option>
    </Select>
  );
}
