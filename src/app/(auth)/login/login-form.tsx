"use client";
import { Field, FormMessage, SubmitButton, useActionForm } from "@/components/form";
import { Input } from "@/components/ui/input";
import { signIn } from "./actions";

export function LoginForm({ next }: { next?: string }) {
  const { state, pending, formProps } = useActionForm(signIn);
  return (
    <form {...formProps} className="flex flex-col gap-4">
      <input type="hidden" name="next" value={next ?? "/dashboard"} />
      <Field label="Work email" name="email" error={state.fieldErrors?.email}>
        <Input id="email" name="email" type="email" autoComplete="email" inputMode="email" required aria-invalid={Boolean(state.fieldErrors?.email)} />
      </Field>
      <Field label="Password" name="password" error={state.fieldErrors?.password}>
        <Input id="password" name="password" type="password" autoComplete="current-password" required aria-invalid={Boolean(state.fieldErrors?.password)} />
      </Field>
      <FormMessage state={state} />
      <SubmitButton pending={pending} className="w-full" size="lg" pendingText="Signing in…">
        Sign in
      </SubmitButton>
    </form>
  );
}
