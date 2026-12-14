/** Serialisable field definitions shared by the admin form (client) and the save action (server). */
export type Kind = "text" | "slug" | "textarea" | "markdown" | "number" | "bool" | "select" | "date" | "lines" | "months" | "tags" | "image" | "images" | "path" | "rel" | "rels" | "object" | "rows";
export type RelName = "region" | "state" | "destination" | "package" | "category" | "city" | "hotel" | "vehicle" | "addOn" | "scope";
export type Field = {
  name: string; label: string; kind: Kind; hint?: string; required?: boolean; options?: Record<string, string>; rel?: RelName;
  min?: number; max?: number; float?: boolean; fields?: Field[]; addLabel?: string; permission?: string; initial?: unknown; group?: string;
  /** Rows kept in a child table. Without this, rows and objects are stored as JSON. */
  child?: { model: string; fk: string; order?: string; slugFrom?: string };
};
export type Option = { value: string; label: string };
export type Options = Partial<Record<RelName, Option[]>>;

export const slugify = (s: string) => s.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const LIMIT: Partial<Record<Kind, number>> = { textarea: 6000, markdown: 80_000, text: 300, slug: 100, path: 300, image: 500 };
class Bad extends Error {}
function bad(m: string): never { throw new Bad(m); }

const IMAGE = /^(\/(images|media)\/[\w\-./]+|https:\/\/[^\s"'<>]+)$/;
export const SITE_PATH = /^\/(?![/\\])[\w\-./]*$/;
const lines = (s: string) => s.split("\n").map((x) => x.trim()).filter(Boolean).slice(0, 100);
const list = (raw: unknown) => (Array.isArray(raw) ? raw.map(String) : []);
const NEEDS_TEXT: Kind[] = ["text", "slug", "textarea", "markdown", "select", "date", "rel", "path", "number", "image"];

function value(f: Field, raw: unknown): unknown {
  const s = typeof raw === "string" ? raw.replace(/\r\n/g, "\n").trim() : typeof raw === "number" ? String(raw) : "";
  if (f.required && NEEDS_TEXT.includes(f.kind) && !s) bad(`${f.label} is required`);
  const max = LIMIT[f.kind];
  if (max && s.length > max) bad(`Use ${max} characters or fewer`);
  switch (f.kind) {
    case "slug": return !s ? null : /^[a-z0-9]+(-[a-z0-9]+)*$/.test(s) ? s : bad("Use lowercase letters, numbers and single hyphens");
    case "path": return !s ? null : SITE_PATH.test(s) ? s : bad("Start with / and use a path on this site");
    case "image": return !s ? null : IMAGE.test(s) ? s : bad("Use a path such as /images/… or /media/…");
    case "images": return lines(s).map((x) => (IMAGE.test(x) ? x : bad(`${x} is not a valid image path`)));
    case "number": {
      if (!s) return null;
      const n = Number(s), lo = f.min ?? 0, hi = f.max ?? 100_000_000;
      if (!Number.isFinite(n) || (!f.float && !Number.isInteger(n))) bad(f.float ? "Enter a number" : "Enter a whole number");
      if (n < lo) bad(`Enter ${lo} or more`);
      if (n > hi) bad(`Enter ${hi} or less`);
      return n;
    }
    case "bool": return raw === true || raw === "on" || raw === "true";
    case "select": return !s ? null : f.options && Object.hasOwn(f.options, s) ? s : bad("Choose one of the options");
    case "date": return !s ? null : /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)) ? new Date(`${s}T00:00:00Z`) : bad("Enter a valid date");
    case "lines": return lines(s);
    case "rel": return s || null;
    case "months": return list(raw).map(Number).filter((n) => n >= 1 && n <= 12).sort((a, b) => a - b);
    case "tags": return list(raw).filter((x) => f.options && Object.hasOwn(f.options, x));
    case "rels": return list(raw).slice(0, 400);
    default: return s;
  }
}

/** Reads typed values out of a submitted form. Errors are keyed by field name. */
export function readForm(fields: Field[], form: FormData) {
  const data: Record<string, unknown> = {}, errors: Record<string, string> = {};
  const attempt = (key: string, fn: () => unknown) => {
    try { data[key] = fn(); } catch (e) { if (!(e instanceof Bad)) throw e; errors[key] = e.message; }
  };
  const row = (f: Field, r: Record<string, unknown>, i: number) =>
    Object.fromEntries(f.fields!.map((c) => {
      try { return [c.name, value(c, r?.[c.name])]; } catch (e) { throw e instanceof Bad ? new Bad(`Row ${i + 1}, ${c.label}: ${e.message}`) : e; }
    }));
  for (const f of fields) {
    if (f.kind === "months" || f.kind === "tags" || f.kind === "rels") attempt(f.name, () => value(f, form.getAll(f.name)));
    else if (f.kind === "object") for (const c of f.fields!) {
      const key = `${f.name}.${c.name}`, target: Record<string, unknown> = (data[f.name] ??= {}) as Record<string, unknown>;
      try { target[c.name] = value(c, form.get(key)); } catch (e) { if (!(e instanceof Bad)) throw e; errors[key] = e.message; }
    }
    else if (f.kind === "rows") attempt(f.name, () => {
      let rows: unknown;
      try { rows = JSON.parse(String(form.get(f.name) || "[]")); } catch { bad("These rows could not be read"); }
      if (!Array.isArray(rows) || rows.length > 100) return bad("Use 100 rows or fewer");
      return rows.map((r, i) => row(f, r, i));
    });
    else attempt(f.name, () => value(f, form.get(f.name)));
  }
  return { data, errors };
}
