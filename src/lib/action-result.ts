import type { FieldErrors } from "@/lib/validation";

export type ActionResult = {
  ok: boolean;
  message?: string;
  fieldErrors?: FieldErrors;
};

export const initialActionResult: ActionResult = { ok: false };
