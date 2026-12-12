"use client";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2 } from "lucide-react";
import { Button, type ButtonProps } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { initialActionResult, type ActionResult } from "@/lib/action-result";
import { cn } from "@/lib/utils";

/**
 * Runs a server action from onSubmit inside a transition, keeping the result in
 * local state. Unlike <form action={fn}>, this does NOT auto-reset the form, so
 * user input survives validation errors. Optionally resets after success.
 *
 * After success the current route is soft-refreshed (router.refresh) so lists
 * and counts reflect the database. Note: there must be no Suspense boundary
 * (including a route-level loading.tsx) above the page segments of the (app)
 * group: in production builds that made the refresh transition never commit
 * and left forms stuck on "Saving…" (see PROJECT_STATUS.md, Known limitations).
 */
export function useActionForm(fn: (prev: ActionResult, formData: FormData) => Promise<ActionResult>, { resetOnSuccess = false } = {}) {
  const [state, setState] = useState<ActionResult>(initialActionResult);
  const [pending, startPending] = useTransition();
  const router = useRouter();
  const ref = useRef<HTMLFormElement>(null);
  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);
    startPending(async () => {
      let result: ActionResult;
      try {
        // An action that ends in redirect() resolves without a result.
        result = (await fn(state, formData)) ?? initialActionResult;
      } catch (error) {
        // Let Next.js handle redirect() thrown by an action (e.g. sign-in).
        if (isRedirectError(error)) throw error;
        result = { ok: false, message: "The request failed. Please try again." };
      }
      startPending(() => {
        setState(result);
        if (result.ok) {
          if (resetOnSuccess) form.reset();
          router.refresh();
        }
      });
    });
  };
  return { state, pending, formProps: { ref, onSubmit, noValidate: true } };
}

export function SubmitButton({ children, pendingText = "Saving…", pending = false, ...props }: ButtonProps & { pendingText?: string; pending?: boolean }) {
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

/**
 * Small form for void server actions (status changes, approvals, sign-out).
 * Submits from onSubmit inside a transition, disables its controls while
 * pending, shows a failure message, and refreshes the route after success.
 */
function isRedirectError(error: unknown): boolean {
  return typeof error === "object" && error !== null && "digest" in error && String((error as { digest: unknown }).digest).startsWith("NEXT_REDIRECT");
}

export function ActionForm({ action, className, children, "aria-label": ariaLabel }: { action: (formData: FormData) => Promise<void>; className?: string; children: React.ReactNode; "aria-label"?: string }) {
  const [pending, startPending] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  return (
    <form
      className={className}
      aria-label={ariaLabel}
      aria-busy={pending || undefined}
      onSubmit={(e) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        setError(null);
        startPending(async () => {
          try {
            await action(formData);
            startPending(() => router.refresh());
          } catch (err) {
            if (isRedirectError(err)) throw err;
            setError("Action failed. Please try again.");
          }
        });
      }}
    >
      <fieldset disabled={pending} className="contents">
        {children}
      </fieldset>
      {error ? (
        <span role="alert" className="text-xs text-danger">
          {error}
        </span>
      ) : null}
    </form>
  );
}
