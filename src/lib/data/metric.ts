export type Metric<T = number> =
  | { status: "ok"; value: T }
  | { status: "unavailable"; reason: string };

export const ok = <T>(value: T): Metric<T> => ({ status: "ok", value });
export const unavailable = <T = number>(reason: string): Metric<T> => ({ status: "unavailable", reason });

/** Convert a Supabase count response into a Metric without ever inventing a value. */
export function fromCount(res: { count: number | null; error: { message: string } | null }): Metric {
  if (res.error) return unavailable(res.error.message);
  if (res.count === null) return unavailable("Count not returned");
  return ok(res.count);
}
