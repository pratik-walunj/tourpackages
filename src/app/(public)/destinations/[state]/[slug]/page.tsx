import type { Metadata } from "next";
import Link from "next/link";
import { days, DestinationCard } from "@/components/destinations/destination-card";
import { CallButton, EnquireButton, WhatsAppButton } from "@/components/enquiry/buttons";
import { MobileBar } from "@/components/packages/mobile-bar";
import { PackageGrid } from "@/components/packages/package-card";
import { JsonLd } from "@/components/seo/json-ld";
import { Bullets, EnquiryBand, Facts, PageHero, Provenance } from "@/components/shared/blocks";
import { FaqList } from "@/components/shared/faq-list";
import { Heading } from "@/components/shared/section";
import { SeasonStrip } from "@/components/shared/season-strip";
import { getAllPlaces, getCategories, getDestination, getPackages } from "@/features/catalogue/queries";
import { INTERESTS } from "@/config/site";
import { buildMetadata, redirectOrNotFound } from "@/lib/seo/metadata";
import { destinationSchema, faqSchema } from "@/lib/seo/schema";
import { getSettings } from "@/lib/settings";
import { distanceKm, monthRanges } from "@/lib/utils";

export const revalidate = 3600;
export const generateStaticParams = () => [];
type Props = { params: Promise<{ state: string; slug: string }> };
const plain = (n: string) => n.replace(/ \(.*\)/, "");

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { state, slug } = await params;
  const d = await getDestination(state, slug);
  if (!d) return redirectOrNotFound(`/destinations/${state}/${slug}`);
  return buildMetadata({ title: `${d.name}, ${d.state.shortName}: Things to Do, Best Time and Tours`, description: d.summary, path: `/destinations/${state}/${slug}`, image: d.image, noindex: !d.indexable });
}

export default async function DestinationPage({ params }: Props) {
  const { state, slug } = await params;
  const d = await getDestination(state, slug);
  if (!d) return redirectOrNotFound(`/destinations/${state}/${slug}`);
  const [settings, places, packages, shrines, parks] = await Promise.all([
    getSettings(), getAllPlaces(), getPackages({ OR: [{ destinations: { some: { destinationId: d.id } } }, { stateId: d.stateId }] }, 12), getCategories("pilgrimage"), getCategories("wildlife"),
  ]);
  const path = `/destinations/${state}/${slug}`;
  const name = plain(d.name);
  const here = packages.filter((p) => p.destinations.some((x) => x.destination.slug === d.slug));
  const shown = (here.length ? here : packages).slice(0, 3);
  const others = places.filter((p) => p.id !== d.id).map((p) => ({ p, km: Math.round(distanceKm(d, p)) })).sort((a, b) => a.km - b.km);
  const nearby = others.slice(0, 5);
  const related = places.filter((p) => p.id !== d.id && !nearby.some((n) => n.p.id === p.id)).map((p) => ({ p, score: p.interests.filter((i) => d.interests.includes(i)).length + (p.state.region.slug === d.state.region.slug ? 1 : 0) })).sort((a, b) => b.score - a.score).slice(0, 4).map((x) => x.p);
  const plan = Array.isArray(d.itinerary) ? (d.itinerary as { title: string; text: string }[]) : [];
  const special = [...shrines, ...parks].filter((c) => c.image === d.image && d.image);
  const months = monthRanges(d.bestMonths);
  return (
    <>
      <PageHero crumbs={[{ label: "Destinations", href: "/destinations" }, { label: d.state.shortName, href: `/destinations/${d.state.slug}` }, { label: name, href: path }]} title={d.name} text={d.summary} image={d.image} alt={`${d.name}, ${d.state.shortName}`}>
        <Facts dark items={[["Best time", months], ["Time needed", days(d)], ["Nearest airport", d.airport], ["Nearest railway station", d.railhead]]} />
        <div className="mt-6 flex flex-wrap gap-3">
          <EnquireButton context={{ type: "QUOTE", destination: d.name, title: `Plan a trip to ${name}` }}>Plan my {name} trip</EnquireButton>
          <CallButton phone={settings.phone} variant="light" context={{ destination: d.name }} />
          <WhatsAppButton number={settings.whatsapp} variant="light" message={`Hello, I would like to visit ${d.name}.`} />
        </div>
      </PageHero>
      <div className="wrap section grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] lg:gap-16">
        <div className="space-y-12">
          {d.overview.length > 0 && <section><h2>About {name}</h2><div className="mt-3 max-w-prose space-y-3">{d.overview.map((t) => <p key={t}>{t}</p>)}</div></section>}
          {d.attractions.length > 0 && <section><h2>Top attractions in {name}</h2><ul className="mt-4 grid gap-x-8 sm:grid-cols-2">{d.attractions.map((a) => <li key={a.id} className="border-t border-line py-3"><span className="font-bold text-navy">{a.name}</span>{a.description && <span className="block text-muted">{a.description}</span>}</li>)}</ul></section>}
          <section><h2>Best time to visit {name}</h2><p className="mt-3 max-w-prose">{d.bestTime || `${months} ${d.bestMonths.length === 1 ? "is" : "are"} the recommended ${d.bestMonths.length === 1 ? "month" : "months"} for ${name}.`}</p><SeasonStrip months={d.bestMonths} className="mt-5 max-w-md" /></section>
          <section><h2>How to reach {name}</h2>{d.howToReach && <p className="mt-3 max-w-prose">{d.howToReach}</p>}<div className="table-scroll mt-4" tabIndex={0} role="region" aria-label={`Getting to ${name}`}><table><tbody><tr><th scope="row">By air</th><td>{d.airport || "No airport nearby"}</td></tr><tr><th scope="row">By train</th><td>{d.railhead || "No railway station nearby"}</td></tr></tbody></table></div></section>
          {plan.length > 0 && <section><h2>Suggested {name} itinerary</h2><ol className="mt-4 border-l-2 border-line">{plan.map((x) => <li key={x.title} className="relative pb-6 pl-6 last:pb-0 before:absolute before:-left-[7px] before:top-1.5 before:size-3 before:rounded-full before:bg-orange before:content-['']"><h3>{x.title}</h3><p className="mt-1 max-w-prose">{x.text}</p></li>)}</ol></section>}
          {d.thingsToDo.length > 0 && <section><h2>Things to do</h2><Bullets className="mt-4 max-w-prose" items={d.thingsToDo} /></section>}
          {d.localExperiences.length > 0 && <section><h2>Local experiences</h2><Bullets className="mt-4 max-w-prose" items={d.localExperiences} /></section>}
        </div>
        <aside className="space-y-6 lg:sticky lg:top-28 lg:self-start">
          {d.accessNotes && <div className="card border-l-4 border-l-orange p-5"><h2 className="text-lg">Permits and access</h2><p className="mt-2">{d.accessNotes}</p></div>}
          {d.tips.length > 0 && <div className="card p-5"><h2 className="text-lg">Travel tips</h2><Bullets className="mt-3" items={d.tips} /></div>}
          {special.length > 0 && <div className="card p-5"><h2 className="text-lg">Planning guidance</h2><ul className="mt-2">{special.map((c) => <li key={c.slug}><Link href={c.path} className="link inline-block py-1.5">{c.name}</Link></li>)}</ul></div>}
          <div className="card p-5"><h2 className="text-lg">Nearby places</h2><ul className="mt-2 divide-y divide-line">{nearby.map(({ p, km }) => <li key={p.id}><Link href={`/destinations/${p.state.slug}/${p.slug}`} className="flex min-h-11 items-center justify-between gap-3 py-2 font-semibold hover:text-teal-dark">{plain(p.name)}<span className="shrink-0 text-sm font-normal text-muted">{km < 5 ? "under 5 km" : `${km} km`}</span></Link></li>)}</ul><p className="mt-2 text-xs text-muted">Straight-line distances. Road distances are longer.</p></div>
          {d.posts.length > 0 && <div className="card p-5"><h2 className="text-lg">Travel guides</h2><ul className="mt-2">{d.posts.map((p) => <li key={p.slug}><Link className="link inline-block py-1.5" href={`/travel-guides/${p.slug}`}>{p.title}</Link></li>)}</ul></div>}
          <p className="text-sm text-muted">Good for: {d.interests.map((i) => INTERESTS[i]?.toLowerCase()).filter(Boolean).join(", ")}</p>
        </aside>
      </div>
      {shown.length > 0 && <section className="section border-y border-line bg-white"><div className="wrap"><Heading title={here.length ? `Tours that include ${name}` : `Tours in ${d.state.shortName}`} href={`/tour-packages/${d.state.slug}`} linkLabel={`All ${d.state.shortName} packages`} /><PackageGrid items={shown} /></div></section>}
      {d.faqs.length > 0 && <section className="section wrap grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]"><h2>Questions about {name}</h2><FaqList items={d.faqs} /></section>}
      <section className="section wrap"><Heading title="You may also like" href="/destinations" linkLabel="Explore India" /><div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{related.map((x) => <DestinationCard key={x.id} d={x} />)}</div></section>
      <div className="wrap pb-8"><Provenance references={d.references} reviewedBy={d.reviewedBy} reviewedAt={d.reviewedAt} updated={d.updatedAt} /></div>
      <EnquiryBand title={`Plan your trip to ${name}`} destination={d.name} />
      <MobileBar phone={settings.phone} whatsapp={settings.whatsapp} message={`Hello, I would like to visit ${d.name}.`} context={{ type: "QUICK", destination: d.name }} />
      <JsonLd data={[destinationSchema({ path, name: d.name, description: d.summary, image: d.image, lat: d.lat, lng: d.lng, within: d.state.name, attractions: d.attractions.map((a) => a.name) }), ...(d.faqs.length ? [faqSchema(d.faqs)] : [])]} />
    </>
  );
}
