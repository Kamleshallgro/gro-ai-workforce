import type { Metadata } from "next";
import { Database, KeyRound, Terminal } from "lucide-react";
import { BrandMark } from "@/components/layout/brand";
import { getPublicEnv } from "@/lib/env";

export const metadata: Metadata = { title: "Setup required" };
export const dynamic = "force-dynamic";

export default function SetupRequiredPage() {
  const result = getPublicEnv();
  const issues = result.ok ? [] : result.issues;
  return (
    <div className="flex min-h-dvh items-center justify-center px-4 py-10">
      <div className="w-full max-w-lg">
        <BrandMark className="mb-8 justify-center" />
        <div className="rounded-xl border border-warning/30 bg-card p-6 sm:p-7">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-warning">Setup required</p>
          <h1 className="mt-2 text-lg font-semibold tracking-tight">Supabase is not connected</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            The platform needs a Supabase project for authentication and data. Authentication is never bypassed, so no screens are available until setup is complete.
          </p>
          {issues.length ? (
            <ul className="mt-4 space-y-1.5 rounded-lg border border-border bg-background p-3 text-xs text-foreground/80" aria-label="Configuration issues">
              {issues.map((i) => (
                <li key={i} className="flex gap-2">
                  <span className="text-warning">•</span>
                  {i}
                </li>
              ))}
            </ul>
          ) : null}
          <ol className="mt-6 space-y-4 text-sm">
            <li className="flex gap-3">
              <Database className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden />
              <span>Create a Supabase project and apply the SQL files in <code className="text-gold">supabase/migrations</code> in order.</span>
            </li>
            <li className="flex gap-3">
              <KeyRound className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden />
              <span>
                Copy <code className="text-gold">.env.example</code> to <code className="text-gold">.env.local</code> and set <code>NEXT_PUBLIC_SUPABASE_URL</code> and <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code>.
              </span>
            </li>
            <li className="flex gap-3">
              <Terminal className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden />
              <span>Restart the server. Full steps are in <code className="text-gold">SETUP_GUIDE.md</code>.</span>
            </li>
          </ol>
        </div>
      </div>
    </div>
  );
}
