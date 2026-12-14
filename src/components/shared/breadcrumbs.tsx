import Link from "next/link";
import { JsonLd } from "@/components/seo/json-ld";
import { SITE_URL } from "@/config/site";
import { cn } from "@/lib/utils";

export type Crumb = { label: string; href: string };
/** The last crumb is the current page. Visible trail and structured data always match. */
export function Breadcrumbs({ items, dark }: { items: Crumb[]; dark?: boolean }) {
  const all = [{ label: "Home", href: "/" }, ...items];
  return (
    <nav aria-label="Breadcrumb" className={cn("text-sm", dark ? "text-white/85" : "text-muted")}>
      <ol className="flex flex-wrap items-center gap-x-2">
        {all.map((c, i) => (
          <li key={c.href} className="flex items-center gap-2">
            {i > 0 && <span aria-hidden>/</span>}
            {i === all.length - 1 ? <span aria-current="page" className={cn("py-1.5 font-semibold", dark ? "text-white" : "text-navy")}>{c.label}</span> : <Link href={c.href} className="py-1.5 hover:underline">{c.label}</Link>}
          </li>
        ))}
      </ol>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: all.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.label, item: SITE_URL + (c.href === "/" ? "" : c.href) })) }} />
    </nav>
  );
}
