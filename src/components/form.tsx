"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { Button, type ButtonProps } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { initialActionResult, type ActionResult } from "@/lib/action-result";
import { cn } from "@/lib/utils";

const FLASH_KEY = "gro-flash-message";

/**
 * Reloads the page after a successful mutation so every server-rendered value
 * reflects the database.
 *
 * Known limitation: in production builds, a soft re-render of the current route
 * (revalidatePath / router.refresh) after a server action can stay suspended
 * and leave the form stuck on "Saving…". A full reload always shows fresh data.
 * The success message is carried across the reload in sessionStorage
 * (UI text only, no business data) and shown by <FlashMessage />.
 */
function reloadWithMessage(message?: string) {
  try {
    if (message) window.sessionStorage.setItem(FLASH_KEY, message);
  } catch {
    // Storage unavailable: the reload still shows the saved data.
  }
  window.location.reload();
}

/** Shows the success message stored before a post-mutation reload, once. */
export function FlashMessage() {
  const [message, setMessage] = useState<string | null>(null);
  useEffect(() => {
    try {
      const stored = window.sessionStorage.getItem(FLASH_KEY);
      if (stored) {
        window.sessionStorage.removeItem(FLASH_KEY);
        setMessage(stored);
      }
    } catch {
      // Ignore storage errors.
    }
  }, []);
  if (!message) return null;
  return (
    <div className="mb-4 flex items-start justify-between gap-3 rounded-md bg-emerald-soft px-3 py-2 text-sm text-emerald">
      <p role="status" className="flex items-center gap-2">
        <CheckCircle2 className="size-4 shrink-0" aria-hidden />
        {message}
      </p>
      <button type="button" className="text-xs underline" onClick={() => setMessage(null)}>
        Dismiss
      </button>
    </div>
  );
}

/**
 * Runs a server action from onSubmit inside a transition, keeping the result in
 * local state. Unlike <form action={fn}>, this does NOT auto-reset the form, so
 * user input survives validation errors. Optionally resets after success.
 */
export function useActionForm(fn: (prev: ActionResult, formData: FormData) => Promise<ActionResult>, { resetOnSuccess = false } = {}) {
  const [state, setState] = useState<ActionResult>(initialActionResult);
  const [pending, startPending] = useTransition();
  const [reloading, setReloading] = useState(false);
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
      if (result.ok) {
        // Keep the button in its pending state until the page reloads.
        setReloading(true);
        if (resetOnSuccess) form.reset();
        reloadWithMessage(result.message);
        return;
      }
      startPending(() => setState(result));
    });
  };
  return { state, pending: pending || reloading, formProps: { ref, onSubmit, noValidate: true } };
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
 * pending, shows a failure message, and reloads the page after success.
 */
function isRedirectError(error: unknown): boolean {
  return typeof error === "object" && error !== null && "digest" in error && String((error as { digest: unknown }).digest).startsWith("NEXT_REDIRECT");
}

export function ActionForm({ action, className, children, "aria-label": ariaLabel }: { action: (formData: FormData) => Promise<void>; className?: string; children: React.ReactNode; "aria-label"?: string }) {
  const [pending, startPending] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [reloading, setReloading] = useState(false);
  const busy = pending || reloading;
  return (
    <form
      className={className}
      aria-label={ariaLabel}
      aria-busy={busy || undefined}
      onSubmit={(e) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        setError(null);
        startPending(async () => {
          try {
            await action(formData);
            setReloading(true);
            reloadWithMessage();
          } catch (err) {
            if (isRedirectError(err)) throw err;
            setError("Action failed. Please try again.");
          }
        });
      }}
    >
      <fieldset disabled={busy} className="contents">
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
