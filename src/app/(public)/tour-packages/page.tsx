import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EnquireButton } from "@/components/enquiry/buttons";
import { PackageGrid } from "@/components/packages/package-card";
import { Filters, SortSelect, type FilterField } from "@/components/search/filters";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { Pagination } from "@/components/shared/pagination";
import { BUDGETS, HOTEL_CATEGORIES } from "@/config/site";
import { cardSelect, getAllPlaces, getCategories, getDepartureCities, getRegions } from "@/features/catalogue/queries";
import { DURATIONS, filterWhere, isFiltered, ORDER, parseFilters, PER_PAGE, SORTS, TRANSPORTS, type RawParams } from "@/features/catalogue/search";
import { db } from "@/lib/db";
import { buildMetadata } from "@/lib/seo/metadata";
import { MONTHS } from "@/lib/utils";

type Props = { searchParams: Promise<RawParams> };
const PATH = "/tour-packages";

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const raw = await searchParams;
  const { page } = parseFilters(raw);
  const paged = page > 1 && !isFiltered(raw);
  return buildMetadata({ title: `India Tour Packages${paged ? `, page ${page}` : ""}`, description: "Compare India tour packages by destination, budget, duration, month and travel style. See routes, meals, transport and hotel category at a glance.", path: PATH, canonical: paged ? `${PATH}?page=${page}` : PATH, noindex: isFiltered(raw) });
}

export default async function Packages({ searchParams }: Props) {
  const raw = await searchParams;
  const f = parseFilters(raw);
  const where = filterWhere(f);
  const [count, items, regions, styles, cities, places] = await Promise.all([
    db.tourPackage.count({ where }), db.tourPackage.findMany({ where, orderBy: ORDER[f.sort], skip: (f.page - 1) * PER_PAGE, take: PER_PAGE, select: cardSelect }), getRegions(), getCategories("style"), getDepartureCities(), getAllPlaces(),
  ]);
  const pages = Math.ceil(count / PER_PAGE);
  if (f.page > 1 && f.page > pages) notFound();
  const named = (x: { slug: string; name: string }) => ({ value: x.slug, label: x.name });
  const fields: FilterField[] = [
    { name: "region", label: "Region", options: regions.map(named) },
    { name: "state", label: "State or Union Territory", options: regions.flatMap((r) => r.states).map(named).sort((a, b) => a.label.localeCompare(b.label)) },
    { name: "place", label: "Destination", options: places.filter((p) => p._count.packages).map(named).sort((a, b) => a.label.localeCompare(b.label)) },
    { name: "budget", label: "Budget per person", options: BUDGETS },
    { name: "nights", label: "Duration", options: DURATIONS },
    { name: "month", label: "Travel month", options: MONTHS.map((m, i) => ({ value: String(i + 1), label: m })) },
    { name: "category", label: "Travel style", options: styles.map(named) },
    { name: "hotel", label: "Hotel category", options: Object.entries(HOTEL_CATEGORIES).map(([value, label]) => ({ value, label })) },
    { name: "from", label: "Departure city", options: cities.map(named) },
    { name: "travellers", label: "Travellers", options: [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20].map((n) => ({ value: String(n), label: String(n) })) },
    { name: "style", label: "Private or group", options: [{ value: "PRIVATE", label: "Private tour" }, { value: "GROUP", label: "Group tour" }] },
    { name: "transport", label: "Transport", options: TRANSPORTS },
    { name: "fixed", label: "Departures", options: [{ value: "1", label: "Fixed departures only" }] },
  ];
  const values = Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, (Array.isArray(v) ? v[0] : v) ?? ""]));
  return (
    <div className="wrap pb-16 pt-5">
      <Breadcrumbs items={[{ label: "Tour packages", href: PATH }]} />
      <h1 className="mt-3">India tour packages</h1>
      <p className="lede mt-2">Compare routes, hotels, meals and transport. Every private tour can be changed to suit you.</p>
      <div className="mt-8 grid gap-6 lg:grid-cols-[16.5rem_minmax(0,1fr)] lg:gap-8">
        <aside><Filters fields={fields} values={values} count={count} /></aside>
        <section aria-label="Results">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <p role="status" className="font-bold text-navy">{count} {count === 1 ? "tour" : "tours"}{f.q && <> for “{f.q}”</>}</p>
            <SortSelect value={f.sort} options={Object.entries(SORTS).map(([value, label]) => ({ value, label }))} />
          </div>
          {items.length ? <PackageGrid items={items} heading="h2" /> : (
            <div className="card p-8"><h2 className="text-xl">No tours match these filters</h2><p className="mt-2 text-muted">Try removing a filter, or tell us what you want and we will plan it for you.</p>
              <div className="mt-5 flex flex-wrap gap-3"><EnquireButton context={{ type: "QUOTE", destination: f.q }}>Ask for a custom plan</EnquireButton><Link href={PATH} className="link inline-flex min-h-11 items-center">Clear filters</Link></div></div>
          )}
          <Pagination path={PATH} raw={raw} page={f.page} pages={pages} />
        </section>
      </div>
    </div>
  );
}
