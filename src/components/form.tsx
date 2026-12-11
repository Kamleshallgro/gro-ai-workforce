"use client";
import { startTransition, useActionState, useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";
import { CheckCircle2, Loader2 } from "lucide-react";
import { Button, type ButtonProps } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { initialActionResult, type ActionResult } from "@/lib/action-result";
import { cn } from "@/lib/utils";

/**
 * Runs a server action from onSubmit inside a transition. Unlike <form action={fn}>,
 * this does NOT auto-reset the form, so user input survives validation errors.
 * Optionally resets the form after a successful submission.
 */
export function useActionForm(fn: (prev: ActionResult, formData: FormData) => Promise<ActionResult>, { resetOnSuccess = false } = {}) {
  const [state, dispatch, pending] = useActionState(fn, initialActionResult);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (resetOnSuccess && state.ok) ref.current?.reset();
  }, [state, resetOnSuccess]);
  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    startTransition(() => dispatch(formData));
  };
  return { state, pending, formProps: { ref, onSubmit, noValidate: true } };
}

export function SubmitButton({ children, pendingText = "Saving…", pending: pendingProp, ...props }: ButtonProps & { pendingText?: string; pending?: boolean }) {
  const status = useFormStatus();
  const pending = pendingProp ?? status.pending;
  return (
    <Button type="submit" disabled={pending || props.disabled} aria-busy={pending} {...props}>
      {pending ? <Loader2 className="animate-spin" aria-hidden /> : null}
      {pending ? pendingText : children}
    </Button>
  );
}

export function Field({ label, name, error, hint, required, children, className }: { label: string; name: string; error?: string[]; hint?: string; required?: boolean; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      <Label htmlFor={name}>
        {label}
        {required ? <span className="ml-0.5 text-gold">*</span> : null}
      </Label>
      {children}
      {hint && !error?.length ? <p className="text-[11px] text-muted">{hint}</p> : null}
      {error?.length ? (
        <p id={`${name}-error`} className="text-xs text-danger">
          {error[0]}
        </p>
      ) : null}
    </div>
  );
}

export function FormMessage({ state }: { state: ActionResult }) {
  if (!state.message) return null;
  return (
    <p role={state.ok ? "status" : "alert"} className={cn("flex items-center gap-2 rounded-md px-3 py-2 text-sm", state.ok ? "bg-emerald-soft text-emerald" : "bg-danger-soft text-danger")}>
      {state.ok ? <CheckCircle2 className="size-4 shrink-0" aria-hidden /> : null}
      {state.message}
    </p>
  );
}
