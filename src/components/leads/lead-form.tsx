"use client";
import { useState } from "react";
import { Plus, X } from "lucide-react";
import { createLead } from "@/app/(app)/lead-actions";
import { Field, FormMessage, SubmitButton, useActionForm } from "@/components/form";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Select, Textarea } from "@/components/ui/input";
import { DATA_BASES, DATA_BASIS_LABELS, type LeadType } from "@/lib/validation";

const TYPE_COPY: Record<LeadType, { org: string; contact: string; spec: string }> = {
  doctor: { org: "Practice / hospital name", contact: "Doctor name", spec: "Specialization (e.g. Panchakarma)" },
  clinic: { org: "Clinic name", contact: "Professional contact name", spec: "Services offered" },
  distributor: { org: "Company name", contact: "Business contact name", spec: "Distribution categories" },
};

export function LeadForm({ leadType, allowTypeChoice = false }: { leadType: LeadType; allowTypeChoice?: boolean }) {
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<LeadType>(leadType);
  const { state, pending, formProps } = useActionForm(createLead, { resetOnSuccess: true });
  const copy = TYPE_COPY[type];
  const err = state.fieldErrors ?? {};

  if (!open) {
    return (
      <Button onClick={() => setOpen(true)}>
        <Plus aria-hidden /> Add lead manually
      </Button>
    );
  }

  return (
    <Card className="w-full">
      <CardHeader className="flex-row items-start justify-between gap-3">
        <div>
          <CardTitle>Add lead manually</CardTitle>
          <CardDescription>Professional and business information only. Do not enter patient data, personal mobile numbers or personal email addresses.</CardDescription>
        </div>
        <Button variant="ghost" size="icon" onClick={() => setOpen(false)} aria-label="Close form">
          <X />
        </Button>
      </CardHeader>
      <CardContent>
        <form {...formProps} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {allowTypeChoice ? (
            <Field label="Lead type" name="lead_type" required>
              <Select id="lead_type" name="lead_type" value={type} onChange={(e) => setType(e.target.value as LeadType)}>
                <option value="doctor">Doctor</option>
                <option value="clinic">Clinic</option>
                <option value="distributor">Distributor</option>
              </Select>
            </Field>
          ) : (
            <input type="hidden" name="lead_type" value={type} />
          )}
          <Field label={copy.org} name="organization_name" error={err.organization_name}>
            <Input id="organization_name" name="organization_name" maxLength={200} aria-invalid={Boolean(err.organization_name)} />
          </Field>
          <Field label={copy.contact} name="contact_name" error={err.contact_name}>
            <Input id="contact_name" name="contact_name" maxLength={160} />
          </Field>
          <Field label="Designation" name="designation" error={err.designation}>
            <Input id="designation" name="designation" maxLength={120} />
          </Field>
          <Field label={copy.spec} name="specialization" error={err.specialization}>
            <Input id="specialization" name="specialization" maxLength={160} />
          </Field>
          {type === "doctor" ? (
            <Field label="Public professional registration no." name="professional_registration" error={err.professional_registration} hint="Only if publicly listed by a council or directory">
              <Input id="professional_registration" name="professional_registration" maxLength={64} />
            </Field>
          ) : null}
          <Field label="Business email" name="business_email" error={err.business_email}>
            <Input id="business_email" name="business_email" type="email" inputMode="email" aria-invalid={Boolean(err.business_email)} />
          </Field>
          <Field label="Business phone" name="business_phone" error={err.business_phone}>
            <Input id="business_phone" name="business_phone" type="tel" inputMode="tel" aria-invalid={Boolean(err.business_phone)} />
          </Field>
          <Field label="Website" name="website" error={err.website}>
            <Input id="website" name="website" type="url" inputMode="url" placeholder="https://" aria-invalid={Boolean(err.website)} />
          </Field>
          <Field label="City" name="city" error={err.city}>
            <Input id="city" name="city" maxLength={100} />
          </Field>
          <Field label="State" name="state" error={err.state}>
            <Input id="state" name="state" maxLength={100} />
          </Field>
          <Field label="Postal code" name="postal_code" error={err.postal_code}>
            <Input id="postal_code" name="postal_code" inputMode="numeric" maxLength={10} />
          </Field>
          <Field label="Business address" name="address_line" error={err.address_line} className="sm:col-span-2">
            <Input id="address_line" name="address_line" maxLength={300} />
          </Field>
          <Field label="Information basis" name="data_basis" error={err.data_basis} required>
            <Select id="data_basis" name="data_basis" defaultValue="" aria-invalid={Boolean(err.data_basis)}>
              <option value="" disabled>
                Select…
              </option>
              {DATA_BASES.map((b) => (
                <option key={b} value={b}>
                  {DATA_BASIS_LABELS[b]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Notes" name="notes" error={err.notes} className="sm:col-span-2">
            <Textarea id="notes" name="notes" maxLength={4000} rows={3} />
          </Field>
          <div className="sm:col-span-2">
            <label className="flex items-start gap-3 text-sm text-foreground/90">
              <input type="checkbox" name="confirm_business_only" className="mt-0.5 size-5 shrink-0 accent-[#D4AF37]" />
              <span>I confirm this record contains professional business information only, obtained from the basis selected above.</span>
            </label>
            {err.confirm_business_only ? <p className="mt-1 text-xs text-danger">{err.confirm_business_only[0]}</p> : null}
          </div>
          <div className="flex flex-col gap-3 sm:col-span-2 sm:flex-row sm:items-center">
            <SubmitButton pending={pending}>Save lead</SubmitButton>
            <FormMessage state={state} />
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
