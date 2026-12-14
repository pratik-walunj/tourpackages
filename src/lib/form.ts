import type { z } from "zod";

export type FormResult = { ok: boolean; message?: string; fields?: Record<string, string>; redirect?: string };
export const formError = (message: string, fields?: Record<string, string>): FormResult => ({ ok: false, message, fields });
export const fieldErrors = (e: z.ZodError) => Object.fromEntries([...e.issues].reverse().map((i) => [i.path.join("."), i.message]));
export const invalid = (e: z.ZodError) => formError("Please check the highlighted fields.", fieldErrors(e));
/** Only same-site paths are accepted as a place to go after signing in. */
export const safeNext = (v: unknown, fallback: string) => (typeof v === "string" && /^\/(?![/\\])[\w\-./?=&%]*$/.test(v) ? v : fallback);
