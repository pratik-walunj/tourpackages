import type { Metadata } from "next";
import Link from "next/link";
import { DestinationCard, PictureLink } from "@/components/destinations/destination-card";
import { EnquireButton } from "@/components/enquiry/buttons";
import { PackageGrid } from "@/components/packages/package-card";
import { JsonLd } from "@/components/seo/json-ld";
import { Bullets, EnquiryBand, Facts, PageHero, Provenance } from "@/components/shared/blocks";
import { FaqList } from "@/components/shared/faq-list";
import { Heading } from "@/components/shared/section";
import { SeasonStrip } from "@/components/shared/season-strip";
import { getPackages, getPosts, getRegions, getState } from "@/features/catalogue/queries";
import { buildMetadata, redirectOrNotFound } from "@/lib/seo/metadata";
import { destinationSchema, faqSchema } from "@/lib/seo/schema";
import { inr, monthRanges } from "@/lib/utils";

export const revalidate = 3600;
export const generateStaticParams = () => [];
type Props = { params: Promise<{ state: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { state } = await params;
  const s = await getState(state);
  if (!s) return redirectOrNotFound(`/destinations/${state}`);
  return buildMetadata({ title: `${s.shortName} Travel Guide: Places to Visit and Best Time`, description: s.summary, path: `/destinations/${s.slug}`, image: s.image, noindex: !s.indexable });
}

export default async function StatePage({ params }: Props) {
  const { state } = await params;
  const s = await getState(state);
  if (!s) return redirectOrNotFound(`/destinations/${state}`);
  const [packages, posts, regions] = await Promise.all([
    getPackages({ OR: [{ stateId: s.id }, { destinations: { some: { destination: { stateId: s.id } } } }] }, 6), getPosts({ stateSlugs: { has: s.slug } }, 4), getRegions(),
  ]);
  const path = `/destinations/${s.slug}`;
  const near = regions.find((r) => r.slug === s.region.slug)?.states.filter((x) => x.slug !== s.slug).slice(0, 4) ?? [];
  const verified = packages.filter((p) => p.priceVerified && p.fromPriceInr).map((p) => p.fromPriceInr!);
  const months = monthRanges(s.bestMonths);
  return (
    <>
      <PageHero crumbs={[{ label: "Destinations", href: "/destinations" }, { label: s.shortName, href: path }]} title={`${s.shortName} travel guide`} text={s.summary} image={s.image} alt={`Scenery in ${s.shortName}`}>
        <Facts dark items={[["Best time", months], ["Suggested trip", s.suggestedDays], ["Region", s.region.name], ["Tours from", verified.length ? inr(Math.min(...verified)) : null]]} />
        <div className="mt-6 flex flex-wrap gap-3"><EnquireButton size="lg" context={{ type: "QUOTE", destination: s.shortName, title: `Plan a ${s.shortName} trip` }}>Plan my {s.shortName} trip</EnquireButton></div>
      </PageHero>
      <section className="section wrap"><Heading title={`Places to visit in ${s.shortName}`} subtitle={s.tagline} /><div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{s.destinations.map((d) => <DestinationCard key={d.id} d={d} />)}</div></section>
      {packages.length > 0 && <section className="section border-y border-line bg-white"><div className="wrap"><Heading title={`${s.shortName} tour packages`} href={`/tour-packages/${s.slug}`} linkLabel={`All ${s.shortName} packages`} /><PackageGrid items={packages.slice(0, 3)} /></div></section>}
      <section className="section wrap grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] lg:gap-16">
        <div className="prose-site">
          {s.overview.length > 0 && <><h2 className="!mt-0">About {s.name}</h2>{s.overview.map((t) => <p key={t}>{t}</p>)}</>}
          <h2>Best time to visit {s.shortName}</h2><p><strong>{months}</strong> {s.bestMonths.length === 1 ? "is" : "are"} the recommended months.</p>{s.bestTime && <p>{s.bestTime}</p>}<SeasonStrip months={s.bestMonths} className="max-w-md" />
          {s.howToReach && <><h2>How to reach {s.shortName}</h2><p>{s.howToReach}</p></>}
          {s.suggestedDays && <><h2>How many days do you need?</h2><p>Plan for {s.suggestedDays}.</p></>}
          {s.localFood && <><h2>Food to try</h2><p>{s.localFood}</p></>}
        </div>
        <aside className="space-y-6 lg:sticky lg:top-28 lg:self-start">
          {s.permitNotes && <div className="card border-l-4 border-l-orange p-5"><h2 className="text-lg">Permits and access</h2><p className="mt-2">{s.permitNotes}</p></div>}
          {s.tips.length > 0 && <div className="card p-5"><h2 className="text-lg">Before you go</h2><Bullets className="mt-3" items={s.tips} /></div>}
          {posts.length > 0 && <div className="card p-5"><h2 className="text-lg">Travel guides</h2><ul className="mt-2">{posts.map((p) => <li key={p.slug}><Link className="link inline-block py-1.5" href={`/travel-guides/${p.slug}`}>{p.title}</Link></li>)}</ul></div>}
        </aside>
      </section>
      {s.faqs.length > 0 && <section className="section bg-white"><div className="wrap grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]"><h2>Questions about {s.shortName}</h2><FaqList items={s.faqs} /></div></section>}
      {near.length > 0 && <section className="section wrap"><Heading title={`More in ${s.region.name}`} /><div className="grid grid-cols-2 gap-x-4 gap-y-7 md:grid-cols-4">{near.map((x) => <PictureLink key={x.slug} href={`/destinations/${x.slug}`} title={x.shortName} text={x.tagline} image={x.image} sizes="(min-width:768px) 290px, 45vw" />)}</div></section>}
      <div className="wrap pb-8"><Provenance references={s.references} reviewedBy={s.reviewedBy} reviewedAt={s.reviewedAt} updated={s.updatedAt} /></div>
      <EnquiryBand title={`Plan your ${s.shortName} holiday`} destination={s.shortName} />
      <JsonLd data={[destinationSchema({ path, name: s.name, description: s.summary, image: s.image, attractions: s.destinations.map((d) => d.name) }), ...(s.faqs.length ? [faqSchema(s.faqs)] : [])]} />
    </>
  );
}
