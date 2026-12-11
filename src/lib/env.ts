import { z } from "zod";

/**
 * Public environment (safe for the browser; Supabase anon key is protected by RLS).
 * Server-only secrets must never be added here or prefixed with NEXT_PUBLIC_.
 */
const placeholder = /your-|placeholder|example\.supabase|changeme/i;

export const publicEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z
    .string({ error: "NEXT_PUBLIC_SUPABASE_URL is not set" })
    .trim()
    .url("NEXT_PUBLIC_SUPABASE_URL must be a valid URL")
    .refine((v) => /^https?:\/\//.test(v), "NEXT_PUBLIC_SUPABASE_URL must use http(s)")
    .refine((v) => !placeholder.test(v), "NEXT_PUBLIC_SUPABASE_URL still contains a placeholder value"),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z
    .string({ error: "NEXT_PUBLIC_SUPABASE_ANON_KEY is not set" })
    .trim()
    .min(20, "NEXT_PUBLIC_SUPABASE_ANON_KEY looks too short")
    .refine((v) => !placeholder.test(v), "NEXT_PUBLIC_SUPABASE_ANON_KEY still contains a placeholder value"),
});

export type PublicEnv = z.infer<typeof publicEnvSchema>;

export type EnvResult = { ok: true; env: PublicEnv } | { ok: false; issues: string[] };

export function parsePublicEnv(source: Record<string, string | undefined>): EnvResult {
  const result = publicEnvSchema.safeParse({
    NEXT_PUBLIC_SUPABASE_URL: source.NEXT_PUBLIC_SUPABASE_URL || undefined,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: source.NEXT_PUBLIC_SUPABASE_ANON_KEY || undefined,
  });
  if (result.success) return { ok: true, env: result.data };
  return { ok: false, issues: result.error.issues.map((i) => i.message) };
}

/**
 * Reads process.env with literal property access so Next.js can inline the
 * NEXT_PUBLIC_ values into client bundles.
 */
export function getPublicEnv(): EnvResult {
  return parsePublicEnv({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  });
}

export function isSupabaseConfigured(): boolean {
  return getPublicEnv().ok;
}
