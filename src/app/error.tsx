"use client";
import { useEffect } from "react";
import { AlertTriangle } from "lucide-react";
import { BrandMark } from "@/components/layout/brand";
import { Button } from "@/components/ui/button";

/** Catches errors outside module pages, e.g. when access cannot be verified in the protected layout. */
export default function RootError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className="flex min-h-dvh items-center justify-center px-4 py-10">
      <div className="w-full max-w-md text-center">
        <BrandMark className="mb-8 justify-center" />
        <div role="alert" className="rounded-xl border border-danger/30 bg-card p-6">
          <AlertTriangle className="mx-auto size-6 text-danger" aria-hidden />
          <h1 className="mt-3 text-lg font-semibold">Service temporarily unavailable</h1>
          <p className="mt-2 text-sm text-muted">The platform could not reach its database. No data has been changed.</p>
          {error.digest ? <p className="mt-2 font-mono text-[11px] text-muted">Reference: {error.digest}</p> : null}
          <Button className="mt-6 w-full" variant="secondary" onClick={reset}>
            Try again
          </Button>
        </div>
      </div>
    </div>
  );
}
