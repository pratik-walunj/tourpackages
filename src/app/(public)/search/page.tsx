import type { Metadata } from "next";
import Link from "next/link";
import { EnquireButton } from "@/components/enquiry/buttons";
import { PackageGrid } from "@/components/packages/package-card";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { Button } from "@/components/ui/button";
import { cardSelect, getAllPlaces, getCategories, getPosts, getRegions } from "@/features/catalogue/queries";
import { filterWhere, ORDER, parseFilters, type RawParams } from "@/features/catalogue/search";
import { db } from "@/lib/db";
import { buildMetadata } from "@/lib/seo/metadata";

type Props = { searchParams: Promise<RawParams> };
export const generateMetadata = (): Promise<Metadata> => buildMetadata({ title: "Search", description: "Search destinations, tours and travel guides.", path: "/search", noindex: true });

export default async function Search({ searchParams }: Props) {
  const f = parseFilters(await searchParams);
  const q = f.q ?? "";
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const hit = (...t: string[]) => words.length > 0 && words.every((w) => t.join(" ").toLowerCase().includes(w));
  const [regions, places, styles, shrines, parks, posts, packages] = await Promise.all([
    getRegions(), getAllPlaces(), getCategories("style"), getCategories("pilgrimage"), getCategories("wildlife"), getPosts(),
    q ? db.tourPackage.findMany({ where: filterWhere({ q, sort: "recommended", page: 1 }), orderBy: ORDER.recommended, take: 6, select: cardSelect }) : [],
  ]);
  const groups: [string, { label: string; href: string; note?: string }[]][] = [
    ["States and Union Territories", regions.flatMap((r) => r.states).filter((s) => hit(s.name, s.shortName)).map((s) => ({ label: s.name, href: `/destinations/${s.slug}`, note: s.tagline }))],
    ["Destinations", places.filter((p) => hit(p.name, p.state.shortName, p.interests.join(" "))).slice(0, 12).map((p) => ({ label: p.name, href: `/destinations/${p.state.slug}/${p.slug}`, note: p.state.shortName }))],
    ["Themes, yatras and parks", [...styles, ...shrines, ...parks].filter((c) => hit(c.name, c.tagline)).slice(0, 10).map((c) => ({ label: c.name, href: c.path, note: c.tagline }))],
    ["Travel guides", posts.filter((p) => hit(p.title, p.excerpt)).map((p) => ({ label: p.title, href: `/travel-guides/${p.slug}` }))],
  ];
  const found = packages.length + groups.reduce((n, [, l]) => n + l.length, 0);
  return (
    <div className="wrap pb-16 pt-5">
      <Breadcrumbs items={[{ label: "Search", href: "/search" }]} />
      <h1 className="mt-3">Search</h1>
      <form action="/search" role="search" className="mt-5 flex max-w-2xl gap-2"><label htmlFor="site-q" className="sr-only">Search destinations, tours and guides</label><input id="site-q" name="q" type="search" defaultValue={q} placeholder="Try Munnar, honeymoon or Jyotirlinga" className="field" /><Button type="submit">Search</Button></form>
      {!q && <div className="mt-10"><h2 className="text-xl">Popular places</h2><ul className="mt-3 flex flex-wrap gap-2">{places.slice(0, 14).map((p) => <li key={p.id}><Link href={`/destinations/${p.state.slug}/${p.slug}`} className="inline-flex min-h-11 items-center rounded-full border border-line bg-white px-4 font-semibold text-navy hover:border-navy">{p.name}</Link></li>)}</ul></div>}
      {q && <p role="status" className="mt-6 font-bold text-navy">{found ? `Results for “${q}”` : `Nothing found for “${q}”`}</p>}
      {q && !found && <div className="card mt-4 p-8"><p>Check the spelling, try a shorter word, or ask us directly.</p><EnquireButton className="mt-4" context={{ destination: q }}>Ask a planner</EnquireButton></div>}
      {packages.length > 0 && <section className="mt-8"><div className="mb-4 flex flex-wrap items-baseline justify-between gap-3"><h2 className="text-2xl">Tours</h2><Link href={`/tour-packages?q=${encodeURIComponent(q)}`} className="link">See all matching tours</Link></div><PackageGrid items={packages} /></section>}
      <div className="mt-10 grid gap-10 md:grid-cols-2">{groups.filter(([, l]) => l.length).map(([title, list]) => <section key={title}><h2 className="text-2xl">{title}</h2><ul className="mt-3 divide-y divide-line border-y border-line">{list.map((x) => <li key={x.href}><Link href={x.href} className="block py-3 hover:text-teal-dark"><span className="font-bold">{x.label}</span>{x.note && <span className="block text-sm text-muted">{x.note}</span>}</Link></li>)}</ul></section>)}</div>
    </div>
  );
}
