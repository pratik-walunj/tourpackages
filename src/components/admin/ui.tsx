import Link from "next/link";
import { cn } from "@/lib/utils";

export function Heading({ title, text, back, children }: { title: string; text?: string; back?: [string, string]; children?: React.ReactNode }) {
  return (
    <div className="mb-6">
      {back && <Link href={back[1]} className="link text-sm">{back[0]}</Link>}
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-2xl sm:text-3xl">{title}</h1>{children}</div>
      {text && <p className="mt-1 max-w-prose text-muted">{text}</p>}
    </div>
  );
}

export function Table({ head, rows, label, empty = "Nothing to show yet." }: { head: string[]; rows: { key: string; cells: React.ReactNode[] }[]; label: string; empty?: string }) {
  if (!rows.length) return <p className="card p-6 text-muted">{empty}</p>;
  return (
    <div className="table-scroll" tabIndex={0} role="region" aria-label={label}>
      <table><thead><tr>{head.map((h) => <th key={h} scope="col" className="whitespace-nowrap">{h}</th>)}</tr></thead>
        <tbody>{rows.map((r) => <tr key={r.key}>{r.cells.map((c, i) => <td key={i}>{c}</td>)}</tr>)}</tbody></table>
    </div>
  );
}

export function Details({ items }: { items: [string, React.ReactNode][] }) {
  return <dl className="grid gap-x-8 gap-y-3 sm:grid-cols-2">{items.filter(([, v]) => v !== null && v !== undefined && v !== "").map(([k, v]) => <div key={k} className="min-w-0"><dt className="text-sm text-muted">{k}</dt><dd className="break-words font-semibold">{v}</dd></div>)}</dl>;
}
export const Panel = ({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) => <section className={cn("card p-5 sm:p-6", className)}><h2 className="mb-4 text-xl">{title}</h2>{children}</section>;

export function Toolbar({ q, status, statuses, placeholder }: { q: string; status?: string; statuses?: Record<string, string>; placeholder: string }) {
  return (
    <form method="get" className="mb-5 flex flex-wrap gap-2">
      <input type="search" name="q" defaultValue={q} placeholder={placeholder} aria-label={placeholder} className="field max-w-xs" />
      {statuses && <select name="status" defaultValue={status} aria-label="Status" className="field max-w-48"><option value="">Any status</option>{Object.entries(statuses).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>}
      <button type="submit" className="min-h-11 rounded-control border border-navy/30 bg-white px-5 font-bold text-navy hover:border-navy">Search</button>
    </form>
  );
}
/** Reads ?q, ?status and ?page safely. */
export function listParams(raw: Record<string, string | string[] | undefined>, statuses: Record<string, string> = {}) {
  const one = (k: string) => (typeof raw[k] === "string" ? (raw[k] as string) : "");
  const status = one("status");
  return { q: one("q").trim().slice(0, 80), status: Object.hasOwn(statuses, status) ? status : "", page: Math.min(Math.max(1, Math.trunc(Number(one("page"))) || 1), 10_000) };
}
export type ListProps = { searchParams: Promise<Record<string, string | string[] | undefined>> };
export type IdProps = { params: Promise<{ id: string }> };
