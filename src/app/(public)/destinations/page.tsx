import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DestinationCard, PictureLink } from "@/components/destinations/destination-card";
import { IndiaMap } from "@/components/destinations/india-map";
import { mapData } from "@/components/destinations/map-data";
import { PackageGrid } from "@/components/packages/package-card";
import { Filters, type FilterField } from "@/components/search/filters";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { Pagination } from "@/components/shared/pagination";
import { Heading } from "@/components/shared/section";
import { INTERESTS } from "@/config/site";
import { getAllPlaces, getPackages, getRegions } from "@/features/catalogue/queries";
import { isFiltered, parseFilters, type RawParams } from "@/features/catalogue/search";
import { buildMetadata } from "@/lib/seo/metadata";
import { MONTHS } from "@/lib/utils";

type Props = { searchParams: Promise<RawParams> };
const PATH = "/destinations", PER = 18;

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const raw = await searchParams;
  const { page } = parseFilters(raw);
  const paged = page > 1 && !isFiltered(raw);
  return buildMetadata({ title: `Explore India: Destinations in Every State${paged ? `, page ${page}` : ""}`, description: "Find the right place to visit in India by region, state, interest and month. Covers all 28 states and 8 Union Territories.", path: PATH, canonical: paged ? `${PATH}?page=${page}` : PATH, noindex: isFiltered(raw) });
}

export default async function Destinations({ searchParams }: Props) {
  const raw = await searchParams;
  const f = parseFilters(raw);
  const values = Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, (Array.isArray(v) ? v[0] : v) ?? ""]));
  const interest = Object.hasOwn(INTERESTS, values.interest) ? values.interest : "";
  const [regions, places, popular] = await Promise.all([getRegions(), getAllPlaces(), getPackages({ bestseller: true }, 3)]);
  const region = regions.find((r) => r.slug === f.region);
  const states = regions.flatMap((r) => r.states);
  const q = f.q?.toLowerCase();
  const list = places.filter((p) => (!region || p.state.region.slug === region.slug) && (!f.state || p.state.slug === f.state) && (!interest || p.interests.includes(interest)) && (!f.month || p.bestMonths.includes(f.month)) && (!q || `${p.name} ${p.state.shortName}`.toLowerCase().includes(q)));
  const pages = Math.ceil(list.length / PER);
  if (f.page > 1 && f.page > pages) notFound();
  const filtered = isFiltered(raw);
  const map = mapData(places, regions);
  const fields: FilterField[] = [
    { name: "region", label: "Region", options: regions.map((r) => ({ value: r.slug, label: r.name })) },
    { name: "state", label: "State or Union Territory", options: states.map((s) => ({ value: s.slug, label: s.name })).sort((a, b) => a.label.localeCompare(b.label)) },
    { name: "interest", label: "Interest", options: Object.entries(INTERESTS).map(([value, label]) => ({ value, label })) },
    { name: "month", label: "Good to visit in", options: MONTHS.map((m, i) => ({ value: String(i + 1), label: m })) },
  ];
  return (
    <>
      <div className="wrap pt-5">
        <Breadcrumbs items={[{ label: "Destinations", href: PATH }]} />
        <h1 className="mt-3">Explore India</h1>
        <p className="lede mt-2">{places.length} places across all {states.length} states and Union Territories. Pick a region on the map, or filter by interest and month.</p>
      </div>
      {!filtered && f.page === 1 && <>
        <section className="wrap py-10"><h2 className="sr-only">Map of destinations</h2><IndiaMap {...map} initial={0} /></section>
        <section className="section border-y border-line bg-white"><div className="wrap"><Heading title="Popular states" /><div className="grid grid-cols-2 gap-x-4 gap-y-7 md:grid-cols-4">{states.filter((s) => s.featured).slice(0, 8).map((s) => <PictureLink key={s.slug} href={`/destinations/${s.slug}`} title={s.shortName} text={s.tagline} image={s.image} sizes="(min-width:768px) 290px, 45vw" />)}</div></div></section>
      </>}
      <section id="all" className="wrap py-12" aria-label="All destinations">
        <div className="grid gap-6 lg:grid-cols-[16.5rem_minmax(0,1fr)] lg:gap-8">
          <aside><Filters fields={fields} values={values} count={list.length} noun="places" /></aside>
          <div>
            <h2>{region ? region.name : f.state ? states.find((s) => s.slug === f.state)?.name ?? "Destinations" : "All destinations"}</h2>
            <p role="status" className="mb-5 mt-1 text-muted">{list.length} {list.length === 1 ? "place" : "places"}</p>
            {list.length ? <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{list.slice((f.page - 1) * PER, f.page * PER).map((d) => <DestinationCard key={d.id} d={d} />)}</div>
              : <div className="card p-8"><h3 className="text-xl">No places match these filters</h3><p className="mt-2 text-muted">Remove a filter to see more.</p><Link href={PATH} className="link mt-4 inline-flex min-h-11 items-center">Clear filters</Link></div>}
            <Pagination path={PATH} raw={raw} page={f.page} pages={pages} />
          </div>
        </div>
      </section>
      <section className="section border-t border-line bg-white"><div className="wrap"><Heading title="Popular tour packages" href="/tour-packages" linkLabel="All tour packages" /><PackageGrid items={popular} /></div></section>
    </>
  );
}
