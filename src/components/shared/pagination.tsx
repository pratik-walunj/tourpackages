import Link from "next/link";
import { withParams, type RawParams } from "@/features/catalogue/search";
import { cn } from "@/lib/utils";

export function Pagination({ path, raw, page, pages }: { path: string; raw: RawParams; page: number; pages: number }) {
  if (pages < 2) return null;
  const href = (n: number) => path + withParams(raw, { page: n > 1 ? String(n) : undefined });
  const shown = Array.from({ length: pages }, (_, i) => i + 1).filter((n) => n === 1 || n === pages || Math.abs(n - page) < 2);
  const cell = "grid min-w-11 h-11 place-items-center rounded-control border px-3 font-bold";
  return (
    <nav aria-label="Pages" className="mt-10"><ul className="flex flex-wrap items-center justify-center gap-2">
      {page > 1 && <li><Link href={href(page - 1)} rel="prev" className={cn(cell, "border-line bg-white text-navy hover:border-navy")}>Previous</Link></li>}
      {shown.map((n, i) => <li key={n} className="flex items-center gap-2">{i > 0 && n - shown[i - 1] > 1 && <span aria-hidden>…</span>}<Link href={href(n)} aria-label={`Page ${n}`} aria-current={n === page ? "page" : undefined} className={cn(cell, n === page ? "border-navy bg-navy text-white" : "border-line bg-white text-navy hover:border-navy")}>{n}</Link></li>)}
      {page < pages && <li><Link href={href(page + 1)} rel="next" className={cn(cell, "border-line bg-white text-navy hover:border-navy")}>Next</Link></li>}
    </ul></nav>
  );
}
